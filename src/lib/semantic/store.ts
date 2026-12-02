// semantic_embeddings tablosu üzerinde okuma/yazma ve vektör araması.
// İki mod: veritabanında pgvector eklentisi kullanılabiliyorsa arama SQL'de `::vector` ile yapılır
// (pgvector modu); değilse vektörler bellek içi önbelleğe alınıp uygulamada kosinüsle sıralanır
// (dizi modu). Vektörler her iki modda da `real[]` kolonunda saklanır, bu yüzden Prisma'nın
// açılıştaki `db push` adımı tabloyu hiçbir zaman değiştirmek istemez.
import { prisma } from "@/lib/db";
import { embeddingConfig, toPgVector } from "@/lib/semantic/embeddings";
import { ENTITY_TABLES, ENTITY_TYPES, type EmbedModality, type EntityType } from "@/lib/semantic/sources";

export type StorageMode = "pgvector" | "array";

export type VectorHit = { entityType: EntityType; entityId: string; modality: EmbedModality; score: number };

let modePromise: Promise<StorageMode> | null = null;

/** Açılışta bir kez denenir: CREATE EXTENSION başarısızsa sessizce dizi moduna düşer. */
export function storageMode(): Promise<StorageMode> {
  if (!modePromise) {
    modePromise = (async () => {
      if ((process.env.EMBEDDING_STORAGE_MODE || "").toLowerCase() === "array") return "array" as const;
      try {
        await prisma.$executeRawUnsafe("CREATE EXTENSION IF NOT EXISTS vector");
        await prisma.$queryRawUnsafe("SELECT ARRAY[1,0]::real[]::vector <=> ARRAY[0,1]::real[]::vector AS d");
        return "pgvector" as const;
      } catch (error) {
        console.log(`[semantic] pgvector kullanılamıyor, dizi moduna geçildi: ${String((error as Error)?.message || error).slice(0, 160)}`);
        return "array" as const;
      }
    })();
  }
  return modePromise;
}

/** Testler için. */
export function resetStorageModeForTests() {
  modePromise = null;
  arrayCache = null;
}

export async function existingHashes(type: EntityType, ids: string[]) {
  const { model } = embeddingConfig();
  const map = new Map<string, string>();
  if (!ids.length) return map;
  const rows = await prisma.semanticEmbedding.findMany({
    where: { entityType: type, entityId: { in: ids }, model, chunkNo: 0 },
    select: { entityId: true, modality: true, contentHash: true }
  });
  for (const row of rows) map.set(`${row.entityId}|${row.modality}`, row.contentHash);
  return map;
}

export type EmbeddingWrite = {
  entityType: EntityType;
  entityId: string;
  modality: EmbedModality;
  contentHash: string;
  contentPreview: string;
  embedding: number[];
};

export async function saveEmbeddings(rows: EmbeddingWrite[]) {
  const { model, dim } = embeddingConfig();
  for (const row of rows) {
    const data = {
      contentHash: row.contentHash,
      contentPreview: row.contentPreview,
      model,
      dim,
      embedding: row.embedding,
      createdAt: new Date()
    };
    await prisma.semanticEmbedding.upsert({
      where: { entityType_entityId_chunkNo_modality_model: { entityType: row.entityType, entityId: row.entityId, chunkNo: 0, modality: row.modality, model } },
      create: { entityType: row.entityType, entityId: row.entityId, chunkNo: 0, modality: row.modality, ...data },
      update: data
    });
  }
  if (rows.length && arrayCache) arrayCache.dirty = true;
}

/** Silinmiş kayıtlara ait sahipsiz vektörleri temizler. */
export async function deleteOrphans() {
  let removed = 0;
  for (const type of ENTITY_TYPES) {
    removed += await prisma.$executeRawUnsafe(
      `DELETE FROM semantic_embeddings se WHERE se.entity_type = $1 AND NOT EXISTS (SELECT 1 FROM ${ENTITY_TABLES[type]} t WHERE t.id = se.entity_id)`,
      type
    );
  }
  if (removed && arrayCache) arrayCache.dirty = true;
  return removed;
}

export async function embeddedEntityCounts() {
  const { model } = embeddingConfig();
  const rows = await prisma.$queryRawUnsafe<Array<{ entity_type: string; entities: bigint; vectors: bigint }>>(
    "SELECT entity_type, COUNT(DISTINCT entity_id)::bigint AS entities, COUNT(*)::bigint AS vectors FROM semantic_embeddings WHERE model = $1 GROUP BY entity_type",
    model
  );
  const out: Record<string, { entities: number; vectors: number }> = {};
  for (const row of rows) out[row.entity_type] = { entities: Number(row.entities), vectors: Number(row.vectors) };
  return out;
}

export async function vectorsFor(type: EntityType, ids: string[]) {
  const { model, dim } = embeddingConfig();
  if (!ids.length) return [];
  const rows = await prisma.semanticEmbedding.findMany({
    where: { entityType: type, entityId: { in: ids }, model, dim, chunkNo: 0 },
    select: { entityId: true, modality: true, embedding: true }
  });
  return rows.map((row) => ({ entityId: row.entityId, modality: row.modality as EmbedModality, embedding: row.embedding }));
}

/** SQL'e sayı olarak gömülen boyut her zaman doğrulanmış bir tamsayıdır. */
export function safeDim() {
  const dim = embeddingConfig().dim;
  return Number.isInteger(dim) && dim > 0 && dim <= 4096 ? dim : 768;
}

// ─── Dizi modu: bellek içi önbellek ───────────────────────────────────────────

type CacheRow = { entityType: EntityType; entityId: string; modality: EmbedModality; vec: Float32Array };
type ArrayCache = { rows: CacheRow[]; loadedAt: number; signature: string; dirty: boolean };
let arrayCache: ArrayCache | null = null;
let cacheLoading: Promise<ArrayCache> | null = null;

const memoryMaxRows = () => Math.max(1000, Number(process.env.EMBEDDING_MEMORY_MAX_ROWS || 60000));

async function cacheSignature() {
  const { model } = embeddingConfig();
  const rows = await prisma.$queryRawUnsafe<Array<{ n: bigint; t: Date | null }>>(
    "SELECT COUNT(*)::bigint AS n, MAX(created_at) AS t FROM semantic_embeddings WHERE model = $1",
    model
  );
  return `${rows[0]?.n ?? 0}|${rows[0]?.t ? new Date(rows[0].t).getTime() : 0}`;
}

async function loadArrayCache(): Promise<ArrayCache> {
  const now = Date.now();
  if (arrayCache && !arrayCache.dirty && now - arrayCache.loadedAt < 60_000) return arrayCache;
  if (cacheLoading) return cacheLoading;
  cacheLoading = (async () => {
    const signature = await cacheSignature();
    if (arrayCache && arrayCache.signature === signature) {
      arrayCache = { ...arrayCache, loadedAt: Date.now(), dirty: false };
      return arrayCache;
    }
    const { model, dim } = embeddingConfig();
    const rows: CacheRow[] = [];
    const max = memoryMaxRows();
    let cursor: bigint | undefined;
    while (rows.length < max) {
      const page = await prisma.semanticEmbedding.findMany({
        where: { model, dim, chunkNo: 0 },
        orderBy: { id: "desc" },
        take: Math.min(2000, max - rows.length),
        ...(cursor !== undefined ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: { id: true, entityType: true, entityId: true, modality: true, embedding: true }
      });
      if (!page.length) break;
      for (const row of page) {
        if (row.embedding.length !== dim) continue;
        rows.push({ entityType: row.entityType as EntityType, entityId: row.entityId, modality: row.modality as EmbedModality, vec: Float32Array.from(row.embedding) });
      }
      cursor = page[page.length - 1].id;
    }
    arrayCache = { rows, loadedAt: Date.now(), signature, dirty: false };
    return arrayCache;
  })().finally(() => {
    cacheLoading = null;
  });
  return cacheLoading;
}

function dot(a: ArrayLike<number>, b: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
}

/** Saf fonksiyon: satırları sorgu vektörüne göre sıralar (vektörler L2 normalize kabul edilir). */
export function rankRows(query: ArrayLike<number>, rows: CacheRow[], options: { types: EntityType[]; modalities: EmbedModality[]; limit: number; exclude?: { entityType: EntityType; entityId: string } }): VectorHit[] {
  const types = new Set(options.types);
  const modalities = new Set(options.modalities);
  const hits: VectorHit[] = [];
  for (const row of rows) {
    if (!types.has(row.entityType) || !modalities.has(row.modality)) continue;
    if (options.exclude && row.entityType === options.exclude.entityType && row.entityId === options.exclude.entityId) continue;
    hits.push({ entityType: row.entityType, entityId: row.entityId, modality: row.modality, score: dot(query, row.vec) });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, options.limit);
}

/** Sorgu vektörüne en yakın kayıtları döndürür (her iki modda aynı sözleşme). */
export async function nearest(query: number[], options: { types: EntityType[]; modalities: EmbedModality[]; limit: number; exclude?: { entityType: EntityType; entityId: string } }): Promise<VectorHit[]> {
  if (!options.types.length || !options.modalities.length) return [];
  const mode = await storageMode();
  const { model } = embeddingConfig();
  const dim = safeDim();
  if (mode === "pgvector") {
    const params: unknown[] = [toPgVector(query), options.types, options.modalities, model, dim, options.limit];
    let excludeSql = "";
    if (options.exclude) {
      params.push(options.exclude.entityType, options.exclude.entityId);
      excludeSql = " AND NOT (entity_type = $7 AND entity_id = $8)";
    }
    const rows = await prisma.$queryRawUnsafe<Array<{ entity_type: string; entity_id: string; modality: string; score: number }>>(
      `SELECT entity_type, entity_id, modality, (1 - (embedding::vector(${dim}) <=> $1::vector(${dim})))::float8 AS score
         FROM semantic_embeddings
        WHERE entity_type = ANY($2::text[]) AND modality = ANY($3::text[]) AND model = $4 AND dim = $5 AND chunk_no = 0
              AND cardinality(embedding) = $5${excludeSql}
        ORDER BY embedding::vector(${dim}) <=> $1::vector(${dim})
        LIMIT $6`,
      ...params
    );
    return rows.map((row) => ({ entityType: row.entity_type as EntityType, entityId: row.entity_id, modality: row.modality as EmbedModality, score: Number(row.score) }));
  }
  const cache = await loadArrayCache();
  return rankRows(query, cache.rows, options);
}
