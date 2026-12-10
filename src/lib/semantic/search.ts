// Anlamsal arama: metinle tarif ederek arama, fotoğrafla arama, "buna benzeyenler" ve
// kreatifleri tarza göre gruplama. Kesin filtreler (ülke, aktiflik, süre, fiyat, kazanan)
// vektör adayları çekildikten sonra veritabanı kayıtları üzerinde uygulanır.
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { adSearchDatabaseTerms, normalizeAdSearchText } from "@/lib/ad-search";
import { resolveMetaAdLibraryUrl } from "@/lib/apify";
import { rankWinners, scoreWinner, type WinnerTier } from "@/lib/winner-score";
import { tiktokOpportunityScore } from "@/lib/tiktok-score";
import { embedOne } from "@/lib/semantic/embeddings";
import { adImageUrl, type EmbedModality, type EntityType } from "@/lib/semantic/sources";
import { nearest, vectorsFor, type VectorHit } from "@/lib/semantic/store";

export type SemanticFilters = {
  country?: string;
  activeOnly?: boolean;
  winnersOnly?: boolean;
  minDays?: number;
  priceMin?: number;
  priceMax?: number;
};

export type SemanticSort = "similarity" | "performance";

export type SemanticResult = {
  type: EntityType;
  id: string;
  score: number | null;
  matched: EmbedModality | null;
  title: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string | null;
  creative: { id: string; type: string; url: string; thumbnailUrl: string | null } | null;
  externalUrl: string | null;
  adLibraryUrl: string | null;
  detailHref: string | null;
  countries: string[];
  performance: number;
  metrics: {
    winnerScore?: number;
    tier?: WinnerTier;
    daysRunning?: number | null;
    status?: string;
    mediaType?: string;
    variantCount?: number;
    reasons?: string[];
    price?: number | null;
    currency?: string | null;
    soldCount?: number | null;
    rating?: number | null;
    reviewCount?: number | null;
    isBestSeller?: boolean;
    storeName?: string | null;
    storeRevenue30dMax?: number | null;
    storeMonthlyVisits?: number | null;
  };
  locked?: boolean;
};

export type Candidate = { entityType: EntityType; entityId: string; score: number; matched: EmbedModality };

/**
 * Birden çok sorgu parçasının (ör. görsel-görsel ve metin-metin) sonuçlarını birleştirir.
 * "max": her kayıt için en iyi eşleşme. "weighted": ağırlıklı ortalama (yalnız eşleşen parçalar).
 */
export function combineHits(parts: Array<{ hits: VectorHit[]; weight: number }>, strategy: "max" | "weighted"): Candidate[] {
  const acc = new Map<string, { entityType: EntityType; entityId: string; best: number; matched: EmbedModality; sum: number; weights: number }>();
  for (const part of parts) {
    const perEntity = new Map<string, VectorHit>();
    for (const hit of part.hits) {
      const key = `${hit.entityType}|${hit.entityId}`;
      const current = perEntity.get(key);
      if (!current || hit.score > current.score) perEntity.set(key, hit);
    }
    for (const [key, hit] of perEntity) {
      const item = acc.get(key) || { entityType: hit.entityType, entityId: hit.entityId, best: -Infinity, matched: hit.modality, sum: 0, weights: 0 };
      if (hit.score > item.best) {
        item.best = hit.score;
        item.matched = hit.modality;
      }
      item.sum += hit.score * part.weight;
      item.weights += part.weight;
      acc.set(key, item);
    }
  }
  return [...acc.values()]
    .map((item) => ({
      entityType: item.entityType,
      entityId: item.entityId,
      matched: item.matched,
      score: strategy === "max" ? item.best : item.sum / (item.weights || 1)
    }))
    .sort((a, b) => b.score - a.score);
}

/**
 * İlgisiz kuyruğu keser: en iyi skorun %75'inin altında kalan adaylar elenir.
 * Mutlak eşik yerine göreli eşik kullanılır; metin-metin ve görsel-metin skorlarının ölçeği farklıdır.
 */
export function relevanceCut<T extends { score: number }>(candidates: T[], ratio = 0.75): T[] {
  if (!candidates.length) return candidates;
  const top = candidates[0].score;
  if (!(top > 0)) return candidates;
  return candidates.filter((candidate) => candidate.score >= top * ratio);
}

function clip(value: string | null | undefined, max = 280) {
  if (!value) return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function storeProductPerformance(product: { isBestSeller: boolean; store: { estRevenue30dMax: number | null; monthlyVisits: number | null } }) {
  const revenue = product.store.estRevenue30dMax ? Math.min(24, Math.log10(Math.max(1, product.store.estRevenue30dMax)) * 4) : 0;
  return Math.min(99, Math.round(40 + (product.isBestSeller ? 35 : 0) + revenue));
}

function priceOk(price: number | null | undefined, filters: SemanticFilters) {
  if (filters.priceMin == null && filters.priceMax == null) return true;
  if (price == null) return false;
  if (filters.priceMin != null && price < filters.priceMin) return false;
  if (filters.priceMax != null && price > filters.priceMax) return false;
  return true;
}

/** Aday kimliklerini kayıtlarla doldurur, kesin filtreleri uygular, sırayı korur. */
export async function hydrate(candidates: Array<{ entityType: EntityType; entityId: string; score: number | null; matched: EmbedModality | null }>, filters: SemanticFilters = {}): Promise<SemanticResult[]> {
  const idsOf = (type: EntityType) => candidates.filter((c) => c.entityType === type).map((c) => c.entityId);
  const country = filters.country?.trim().toUpperCase() || undefined;
  const [ads, tiktok, storeProducts] = await Promise.all([
    idsOf("ad").length
      ? prisma.ad.findMany({
          where: { id: { in: idsOf("ad") } },
          include: { brandPage: { select: { name: true, logoUrl: true } }, creatives: { where: { url: { not: "" } }, orderBy: { position: "asc" }, take: 1 } }
        })
      : Promise.resolve([]),
    idsOf("tiktok_product").length ? prisma.tikTokProduct.findMany({ where: { id: { in: idsOf("tiktok_product") } } }) : Promise.resolve([]),
    idsOf("store_product").length
      ? prisma.storeProduct.findMany({
          where: { id: { in: idsOf("store_product") } },
          include: { store: { select: { id: true, name: true, domain: true, country: true, estRevenue30dMax: true, monthlyVisits: true } } }
        })
      : Promise.resolve([])
  ]);

  const built = new Map<string, SemanticResult>();
  for (const ad of ads) {
    const winner = scoreWinner(ad);
    if (country && !ad.countries.includes(country)) continue;
    if (filters.activeOnly && ad.status !== "ACTIVE") continue;
    if (filters.minDays && (ad.daysRunning || 0) < filters.minDays) continue;
    if (filters.winnersOnly && winner.tier !== "KAZANAN") continue;
    const creative = ad.creatives[0] || null;
    built.set(`ad|${ad.id}`, {
      type: "ad",
      id: ad.id,
      score: null,
      matched: null,
      title: ad.headline || ad.brandPage?.name || "Başlıksız reklam",
      subtitle: ad.brandPage?.name || null,
      description: clip(ad.primaryText || ad.description),
      imageUrl: adImageUrl({ creatives: creative ? [creative] : [] }),
      creative: creative ? { id: creative.id, type: creative.type, url: creative.url, thumbnailUrl: creative.thumbnailUrl } : null,
      externalUrl: ad.landingUrl,
      adLibraryUrl: resolveMetaAdLibraryUrl(ad),
      detailHref: null,
      countries: ad.countries,
      performance: winner.score,
      metrics: {
        winnerScore: winner.score,
        tier: winner.tier,
        daysRunning: ad.daysRunning,
        status: ad.status,
        mediaType: ad.mediaType,
        variantCount: winner.variantCount,
        reasons: winner.reasons
      }
    });
  }
  for (const product of tiktok) {
    const opportunity = tiktokOpportunityScore(product);
    if (country && (product.region || "").toUpperCase() !== country) continue;
    if (filters.winnersOnly && opportunity < 70) continue;
    if (!priceOk(product.price, filters)) continue;
    built.set(`tiktok_product|${product.id}`, {
      type: "tiktok_product",
      id: product.id,
      score: null,
      matched: null,
      title: product.title,
      subtitle: product.shopName,
      description: clip(product.description),
      imageUrl: product.imageUrl,
      creative: null,
      externalUrl: product.productUrl,
      adLibraryUrl: null,
      detailHref: null,
      countries: product.region ? [product.region] : [],
      performance: opportunity,
      metrics: { price: product.price, currency: product.currency, soldCount: product.soldCount, rating: product.rating, reviewCount: product.reviewCount }
    });
  }
  for (const product of storeProducts) {
    if (country && (product.store.country || "").toUpperCase() !== country) continue;
    if (filters.winnersOnly && !product.isBestSeller) continue;
    if (!priceOk(product.price, filters)) continue;
    built.set(`store_product|${product.id}`, {
      type: "store_product",
      id: product.id,
      score: null,
      matched: null,
      title: product.title,
      subtitle: product.store.name,
      description: null,
      imageUrl: product.imageUrl,
      creative: null,
      externalUrl: product.productUrl,
      adLibraryUrl: null,
      detailHref: `/dashboard/stores/${product.store.id}`,
      countries: product.store.country ? [product.store.country] : [],
      performance: storeProductPerformance(product),
      metrics: {
        price: product.price,
        currency: product.currency,
        isBestSeller: product.isBestSeller,
        storeName: product.store.name,
        storeRevenue30dMax: product.store.estRevenue30dMax,
        storeMonthlyVisits: product.store.monthlyVisits
      }
    });
  }

  const out: SemanticResult[] = [];
  for (const candidate of candidates) {
    const row = built.get(`${candidate.entityType}|${candidate.entityId}`);
    if (row) out.push({ ...row, score: candidate.score, matched: candidate.matched });
  }
  return out;
}

export function sortResults(results: SemanticResult[], sort: SemanticSort) {
  if (sort !== "performance") return results;
  return [...results].sort((a, b) => b.performance - a.performance || (b.score ?? 0) - (a.score ?? 0));
}

const candidatePool = (limit: number) => Math.min(1000, Math.max(60, limit * 8));

/** Metin ve/veya görsel sorgusuyla arama. Görsel ve metin aynı vektör uzayındadır. */
export async function semanticSearch(params: { query?: string; imageDataUri?: string; types: EntityType[]; filters?: SemanticFilters; limit: number; sort?: SemanticSort }) {
  const pool = candidatePool(params.limit);
  const parts: Array<{ hits: VectorHit[]; weight: number }> = [];
  if (params.imageDataUri) {
    const vec = await embedOne(params.imageDataUri);
    // Fotoğraf öncelikle kayıtların görselleriyle, ikincil olarak metinleriyle karşılaştırılır.
    parts.push({ hits: await nearest(vec, { types: params.types, modalities: ["image"], limit: pool }), weight: 1 });
    if (!params.query) parts.push({ hits: (await nearest(vec, { types: params.types, modalities: ["text"], limit: pool })).map((hit) => ({ ...hit, score: hit.score * 0.9 })), weight: 1 });
  }
  if (params.query) {
    const vec = await embedOne(params.query);
    parts.push({ hits: await nearest(vec, { types: params.types, modalities: ["text", "image"], limit: pool }), weight: 1 });
  }
  const candidates = relevanceCut(combineHits(parts, params.imageDataUri && params.query ? "weighted" : "max"));
  const results = await hydrate(candidates, params.filters);
  return sortResults(results, params.sort || "similarity").slice(0, params.limit);
}

/** Var olan bir kayda benzeyen kayıtlar (görsel-görsel %60, metin-metin %40). */
export async function similarTo(params: { type: EntityType; id: string; targetTypes: EntityType[]; filters?: SemanticFilters; limit: number; sort?: SemanticSort }) {
  const vectors = await vectorsFor(params.type, [params.id]);
  if (!vectors.length) return null;
  const pool = candidatePool(params.limit);
  const exclude = { entityType: params.type, entityId: params.id };
  const parts: Array<{ hits: VectorHit[]; weight: number }> = [];
  for (const vector of vectors) {
    const hits = await nearest(vector.embedding, { types: params.targetTypes, modalities: [vector.modality], limit: pool, exclude });
    parts.push({ hits, weight: vector.modality === "image" ? 0.6 : 0.4 });
  }
  const candidates = combineHits(parts, "weighted");
  const results = await hydrate(candidates, params.filters);
  return sortResults(results, params.sort || "similarity").slice(0, params.limit);
}

/** Embedding servisine ulaşılamazsa metin araması klasik (ILIKE) aramaya düşer. */
export async function classicSearch(params: { query: string; types: EntityType[]; filters?: SemanticFilters; limit: number; sort?: SemanticSort }) {
  const terms = adSearchDatabaseTerms(params.query, "ALL_WORDS");
  if (!terms.length) return [];
  const take = Math.min(200, params.limit * 4);
  const candidates: Array<{ entityType: EntityType; entityId: string; score: null; matched: null }> = [];
  if (params.types.includes("ad")) {
    const where: Prisma.AdWhereInput = {
      AND: terms.map((variants) => ({ OR: variants.flatMap((term) => [
        { primaryText: { contains: term, mode: "insensitive" as const } },
        { headline: { contains: term, mode: "insensitive" as const } },
        { brandPage: { name: { contains: term, mode: "insensitive" as const } } }
      ]) }))
    };
    const rows = await prisma.ad.findMany({ where, select: { id: true }, orderBy: { daysRunning: "desc" }, take });
    candidates.push(...rows.map((row) => ({ entityType: "ad" as const, entityId: row.id, score: null, matched: null })));
  }
  if (params.types.includes("tiktok_product")) {
    const rows = await prisma.tikTokProduct.findMany({
      where: { AND: terms.map((variants) => ({ OR: variants.flatMap((term) => [{ title: { contains: term, mode: "insensitive" as const } }, { category: { contains: term, mode: "insensitive" as const } }]) })) },
      select: { id: true },
      orderBy: { soldCount: "desc" },
      take
    });
    candidates.push(...rows.map((row) => ({ entityType: "tiktok_product" as const, entityId: row.id, score: null, matched: null })));
  }
  if (params.types.includes("store_product")) {
    const rows = await prisma.storeProduct.findMany({
      where: { AND: terms.map((variants) => ({ OR: variants.map((term) => ({ title: { contains: term, mode: "insensitive" as const } })) })) },
      select: { id: true },
      take
    });
    candidates.push(...rows.map((row) => ({ entityType: "store_product" as const, entityId: row.id, score: null, matched: null })));
  }
  const results = await hydrate(candidates, params.filters);
  return sortResults(results, "performance").slice(0, params.limit);
}

// ─── Kreatif tarz grupları (k-means, kosinüs) ────────────────────────────────

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalize(v: number[]) {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
}

function dot(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i += 1) s += a[i] * b[i];
  return s;
}

/** Kosinüs tabanlı k-means (k-means++ başlangıç, sabit tohum: aynı girdi aynı grupları verir). */
export function kmeans(vectors: number[][], k: number, seed = 42, iterations = 25) {
  const n = vectors.length;
  if (!n) return { assignments: [] as number[], centroids: [] as number[][] };
  const kk = Math.max(1, Math.min(k, n));
  const rand = mulberry32(seed);
  const centroids: number[][] = [vectors[Math.floor(rand() * n)]];
  while (centroids.length < kk) {
    const distances = vectors.map((v) => Math.max(0, 1 - Math.max(...centroids.map((c) => dot(v, c)))));
    const total = distances.reduce((sum, d) => sum + d * d, 0);
    if (total <= 0) break;
    let pick = rand() * total;
    let index = 0;
    for (; index < n - 1; index += 1) {
      pick -= distances[index] * distances[index];
      if (pick <= 0) break;
    }
    centroids.push(vectors[index]);
  }
  const assignments = new Array<number>(n).fill(0);
  for (let iter = 0; iter < iterations; iter += 1) {
    let changed = false;
    for (let i = 0; i < n; i += 1) {
      let best = 0;
      let bestScore = -Infinity;
      for (let c = 0; c < centroids.length; c += 1) {
        const score = dot(vectors[i], centroids[c]);
        if (score > bestScore) { bestScore = score; best = c; }
      }
      if (assignments[i] !== best) { assignments[i] = best; changed = true; }
    }
    for (let c = 0; c < centroids.length; c += 1) {
      const members = vectors.filter((_, i) => assignments[i] === c);
      if (!members.length) continue;
      const sum = new Array<number>(members[0].length).fill(0);
      for (const m of members) for (let d = 0; d < m.length; d += 1) sum[d] += m[d];
      centroids[c] = normalize(sum);
    }
    if (!changed && iter > 0) break;
  }
  return { assignments, centroids };
}

const STOPWORDS = new Set("ve ile için icin bir bu şu su da de çok cok en daha gibi olan her the and for with your you our from this that are now new yeni sadece hemen ucretsiz free shop simdi şimdi kargo indirim".split(" "));

export function topKeywords(texts: Array<string | null | undefined>, count = 4) {
  const freq = new Map<string, number>();
  for (const text of texts) {
    const words = new Set(normalizeAdSearchText(text).split(" ").filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !/^\d+$/.test(w)));
    for (const word of words) freq.set(word, (freq.get(word) || 0) + 1);
  }
  return [...freq.entries()].filter(([, c]) => c >= 2 || texts.length <= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count).map(([w]) => w);
}

export type CreativeGroup = {
  index: number;
  size: number;
  avgWinnerScore: number;
  avgDays: number;
  winnerShare: number;
  mediaMix: Record<string, number>;
  keywords: string[];
  members: SemanticResult[];
};

/**
 * Kazanan kreatifleri görsel tarzına göre gruplar (görsel vektörü yoksa metin vektörü kullanılır).
 * adIds verilmezse "Kazananlar" sayfasıyla aynı mantıkla en güçlü 120 reklam alınır.
 */
export async function creativeGroups(params: { adIds?: string[]; k?: number; country?: string }) {
  let ids = params.adIds?.slice(0, 200) || [];
  if (!ids.length) {
    const where: Prisma.AdWhereInput = { brandPageId: { not: null } };
    if (params.country) where.countries = { has: params.country.toUpperCase() };
    const ads = await prisma.ad.findMany({ where, orderBy: { daysRunning: "desc" }, take: 800, select: { id: true, brandPageId: true, status: true, daysRunning: true, headline: true, primaryText: true, landingUrl: true, raw: true } });
    ids = rankWinners(ads).slice(0, 120).map((item) => item.ad.id);
  }
  const vectors = await vectorsFor("ad", ids);
  const byId = new Map<string, { image?: number[]; text?: number[] }>();
  for (const v of vectors) {
    const item = byId.get(v.entityId) || {};
    item[v.modality] = v.embedding;
    byId.set(v.entityId, item);
  }
  const withImage = ids.filter((id) => byId.get(id)?.image);
  const useImage = withImage.length >= Math.max(4, Math.ceil(ids.length * 0.5));
  const usable = (useImage ? withImage : ids.filter((id) => byId.get(id)?.text)).slice(0, 200);
  if (usable.length < 4) return { basis: useImage ? "image" as const : "text" as const, analyzed: usable.length, groups: [] as CreativeGroup[] };
  const matrix = usable.map((id) => normalize((useImage ? byId.get(id)!.image : byId.get(id)!.text)!));
  const k = Math.max(2, Math.min(8, params.k || Math.round(Math.sqrt(usable.length / 2))));
  const { assignments, centroids } = kmeans(matrix, k);
  const hydrated = await hydrate(usable.map((id) => ({ entityType: "ad" as const, entityId: id, score: null, matched: null })));
  const resultById = new Map(hydrated.map((r) => [r.id, r]));
  const groups: CreativeGroup[] = [];
  for (let c = 0; c < centroids.length; c += 1) {
    const memberIdx = usable.map((id, i) => ({ id, i })).filter(({ i }) => assignments[i] === c);
    if (!memberIdx.length) continue;
    const members = memberIdx
      .map(({ id, i }) => {
        const row = resultById.get(id);
        return row ? ({ ...row, score: dot(matrix[i], centroids[c]) } as SemanticResult) : null;
      })
      .filter((row): row is SemanticResult => row !== null)
      .sort((a, b) => (b.metrics.winnerScore ?? 0) - (a.metrics.winnerScore ?? 0));
    if (!members.length) continue;
    const mediaMix: Record<string, number> = {};
    for (const m of members) mediaMix[m.metrics.mediaType || "UNKNOWN"] = (mediaMix[m.metrics.mediaType || "UNKNOWN"] || 0) + 1;
    groups.push({
      index: groups.length,
      size: members.length,
      avgWinnerScore: Math.round(members.reduce((s, m) => s + (m.metrics.winnerScore ?? 0), 0) / members.length),
      avgDays: Math.round(members.reduce((s, m) => s + (m.metrics.daysRunning ?? 0), 0) / members.length),
      winnerShare: Math.round((members.filter((m) => m.metrics.tier === "KAZANAN").length / members.length) * 100),
      mediaMix,
      keywords: topKeywords(members.map((m) => `${m.title} ${m.description || ""}`)),
      members: members.slice(0, 12)
    });
  }
  groups.sort((a, b) => b.avgWinnerScore - a.avgWinnerScore || b.size - a.size);
  groups.forEach((g, i) => { g.index = i; });
  return { basis: useImage ? "image" as const : "text" as const, analyzed: usable.length, groups };
}
