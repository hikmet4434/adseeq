// Arka plan embedding işçisi: açılıştan ~30 sn sonra başlar, saatte bir tekrar tarar,
// embedding'i olmayan veya içeriği değişmiş kayıtları 16'lık partilerle işler.
// Yeni içe aktarılan kayıtlar `scheduleSemanticIndex` ile bekletilmeden (fire-and-forget) işlenir.
// Anahtar yoksa hiçbir şey yapmaz; hata verirse loglar ve devam eder.
import { embed, isSemanticEnabled } from "@/lib/semantic/embeddings";
import { imageUrlToDataUri } from "@/lib/semantic/image";
import {
  ENTITY_TYPES,
  countEntities,
  isJobFetchable,
  loadJobsByIds,
  loadJobsPage,
  type EmbedJob,
  type EntityType
} from "@/lib/semantic/sources";
import { deleteOrphans, embeddedEntityCounts, existingHashes, saveEmbeddings, storageMode, type EmbeddingWrite } from "@/lib/semantic/store";

type WorkerState = {
  running: boolean;
  started: boolean;
  lastRunAt: string | null;
  lastFinishedAt: string | null;
  lastError: string | null;
  lastRunEmbedded: number;
  lastRunFailed: number;
};

const globalState = globalThis as unknown as { __adseeqSemanticWorker?: WorkerState; __adseeqSemanticFailures?: Map<string, number> };
const state: WorkerState = (globalState.__adseeqSemanticWorker ??= {
  running: false,
  started: false,
  lastRunAt: null,
  lastFinishedAt: null,
  lastError: null,
  lastRunEmbedded: 0,
  lastRunFailed: 0
});
// İndirilemeyen görseller (süresi dolmuş Meta bağlantısı vb.) aynı süreçte tekrar tekrar denenmez.
const failures: Map<string, number> = (globalState.__adseeqSemanticFailures ??= new Map());

const BATCH = 16;
const backfillLimit = () => Math.max(0, Number(process.env.EMBEDDING_BACKFILL_LIMIT || 5000));

function failureKey(job: EmbedJob) {
  return `${job.entityType}|${job.entityId}|${job.modality}|${job.hash}`;
}

/** Bekleyen işleri (hash'i eşleşmeyen) filtreler. */
async function pendingJobs(type: EntityType, jobs: EmbedJob[]) {
  const ids = [...new Set(jobs.map((job) => job.entityId))];
  const hashes = await existingHashes(type, ids);
  return jobs.filter((job) => hashes.get(`${job.entityId}|${job.modality}`) !== job.hash && !failures.has(failureKey(job)) && isJobFetchable(job));
}

/** Bir parti işi embedding'e çevirip kaydeder. Görseli inmeyen işler atlanır. */
export async function processJobs(jobs: EmbedJob[]) {
  let embedded = 0;
  let failed = 0;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const slice = jobs.slice(i, i + BATCH);
    const prepared: Array<{ job: EmbedJob; input: string }> = [];
    for (const job of slice) {
      if (job.modality === "text" && job.text) {
        prepared.push({ job, input: job.text });
        continue;
      }
      try {
        prepared.push({ job, input: await imageUrlToDataUri(job.imageUrl!) });
      } catch {
        failures.set(failureKey(job), Date.now());
        failed += 1;
      }
    }
    if (!prepared.length) continue;
    const vectors = await embed(prepared.map((item) => item.input));
    const writes: EmbeddingWrite[] = prepared.map(({ job }, index) => ({
      entityType: job.entityType,
      entityId: job.entityId,
      modality: job.modality,
      contentHash: job.hash,
      contentPreview: job.preview,
      embedding: vectors[index]
    }));
    await saveEmbeddings(writes);
    embedded += writes.length;
  }
  if (failures.size > 50_000) failures.clear();
  return { embedded, failed };
}

/** Tüm varlık türlerini tarar; tur başına en fazla EMBEDDING_BACKFILL_LIMIT girdi işler. */
export async function runBackfill() {
  if (!isSemanticEnabled() || state.running) return { skipped: true as const };
  state.running = true;
  state.lastRunAt = new Date().toISOString();
  state.lastError = null;
  let budget = backfillLimit();
  let embedded = 0;
  let failed = 0;
  try {
    await storageMode();
    await deleteOrphans().catch((error) => console.warn("[semantic] sahipsiz vektör temizliği başarısız:", String(error?.message || error).slice(0, 200)));
    for (const type of ENTITY_TYPES) {
      const pageSize = 500;
      for (let skip = 0; budget > 0; skip += pageSize) {
        const page = await loadJobsPage(type, skip, pageSize);
        if (!page.count) break;
        const pending = (await pendingJobs(type, page.jobs)).slice(0, budget);
        if (pending.length) {
          const result = await processJobs(pending);
          embedded += result.embedded;
          failed += result.failed;
          budget -= pending.length;
        }
        if (page.count < pageSize) break;
      }
    }
    if (embedded || failed) console.log(`[semantic] arka plan turu bitti: ${embedded} vektör üretildi, ${failed} görsel atlandı`);
  } catch (error) {
    state.lastError = String((error as Error)?.message || error).slice(0, 300);
    console.warn("[semantic] arka plan turu hata verdi:", state.lastError);
  } finally {
    state.running = false;
    state.lastFinishedAt = new Date().toISOString();
    state.lastRunEmbedded = embedded;
    state.lastRunFailed = failed;
  }
  return { skipped: false as const, embedded, failed };
}

/** Yeni/güncellenen kayıtları bekletmeden indeksler. Hata uygulamayı etkilemez. */
export function scheduleSemanticIndex(type: EntityType, ids: string[]) {
  if (!isSemanticEnabled() || !ids.length) return;
  const unique = [...new Set(ids)].slice(0, 500);
  setTimeout(() => {
    void (async () => {
      try {
        const jobs = await pendingJobs(type, await loadJobsByIds(type, unique));
        if (jobs.length) await processJobs(jobs);
      } catch (error) {
        console.warn("[semantic] yeni kayıt indekslenemedi:", String((error as Error)?.message || error).slice(0, 200));
      }
    })();
  }, 250);
}

/** instrumentation.ts tarafından açılışta bir kez çağrılır. Açılışı asla bekletmez. */
export function startSemanticWorker() {
  if (state.started) return;
  state.started = true;
  if (!isSemanticEnabled()) {
    console.log("[semantic] EMBEDDING_API_KEY tanımlı değil; akıllı arama kapalı (uygulama eskisi gibi çalışır)");
    return;
  }
  const delay = Math.max(0, Number(process.env.EMBEDDING_BACKFILL_DELAY_MS || 30_000));
  const first = setTimeout(() => {
    void storageMode().then((mode) => console.log(`[semantic] akıllı arama etkin, depolama modu: ${mode}`));
    void runBackfill();
  }, delay);
  first.unref?.();
  const hourly = setInterval(() => void runBackfill(), 60 * 60 * 1000);
  hourly.unref?.();
}

export async function semanticStatus() {
  const enabled = isSemanticEnabled();
  if (!enabled) {
    return { enabled: false, mode: null, total: 0, embedded: 0, pending: 0, byType: {}, lastRunAt: null, lastError: null, running: false };
  }
  const [mode, counts, totals] = await Promise.all([
    storageMode(),
    embeddedEntityCounts(),
    Promise.all(ENTITY_TYPES.map(async (type) => [type, await countEntities(type)] as const))
  ]);
  const byType: Record<string, { total: number; embedded: number; vectors: number }> = {};
  let total = 0;
  let embedded = 0;
  for (const [type, count] of totals) {
    const done = Math.min(count, counts[type]?.entities ?? 0);
    byType[type] = { total: count, embedded: done, vectors: counts[type]?.vectors ?? 0 };
    total += count;
    embedded += done;
  }
  return {
    enabled: true,
    mode,
    total,
    embedded,
    pending: Math.max(0, total - embedded),
    byType,
    running: state.running,
    lastRunAt: state.lastRunAt,
    lastFinishedAt: state.lastFinishedAt,
    lastRunEmbedded: state.lastRunEmbedded,
    lastRunFailedImages: state.lastRunFailed,
    lastError: state.lastError
  };
}
