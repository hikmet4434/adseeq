import assert from "node:assert/strict";
import test from "node:test";
import { cosine, l2normalize, isSemanticEnabled, embed } from "../src/lib/semantic/embeddings";
import { combineHits, kmeans, relevanceCut, topKeywords, sortResults, type SemanticResult } from "../src/lib/semantic/search";
import { rankRows } from "../src/lib/semantic/store";
import { adJobs, adImageUrl, hashOf, isEntityType, tiktokJobs } from "../src/lib/semantic/sources";
import { decodeBase64Image, imageBufferToDataUri, stableImageKey } from "../src/lib/semantic/image";
import { maskForPlan, parseFilters, parseTypes } from "../src/lib/semantic/api";
import { scheduleSemanticIndex } from "../src/lib/semantic/worker";

const realKey = process.env.EMBEDDING_API_KEY;

function withoutKey<T>(fn: () => Promise<T>) {
  return async () => {
    const saved = process.env.EMBEDDING_API_KEY;
    delete process.env.EMBEDDING_API_KEY;
    try {
      return await fn();
    } finally {
      if (saved !== undefined) process.env.EMBEDDING_API_KEY = saved;
    }
  };
}

test("L2 normalize birim vektör üretir, kosinüs doğru hesaplanır", () => {
  const v = l2normalize([3, 4]);
  assert.ok(Math.abs(Math.hypot(v[0], v[1]) - 1) < 1e-9);
  assert.ok(Math.abs(cosine([1, 0], [0, 1])) < 1e-9);
  assert.ok(Math.abs(cosine([1, 2], [2, 4]) - 1) < 1e-9);
  assert.equal(cosine([0, 0], [1, 1]), 0);
});

test("combineHits: max ve ağırlıklı birleştirme kayıt başına tek sonuç verir", () => {
  const parts = [
    { weight: 0.6, hits: [
      { entityType: "ad" as const, entityId: "a", modality: "image" as const, score: 0.9 },
      { entityType: "ad" as const, entityId: "b", modality: "image" as const, score: 0.5 }
    ] },
    { weight: 0.4, hits: [
      { entityType: "ad" as const, entityId: "a", modality: "text" as const, score: 0.4 },
      { entityType: "ad" as const, entityId: "b", modality: "text" as const, score: 0.95 },
      { entityType: "ad" as const, entityId: "b", modality: "text" as const, score: 0.2 }
    ] }
  ];
  const max = combineHits(parts, "max");
  assert.deepEqual(max.map((c) => c.entityId), ["b", "a"]);
  assert.equal(max[0].matched, "text");
  const weighted = combineHits(parts, "weighted");
  const a = weighted.find((c) => c.entityId === "a")!;
  assert.ok(Math.abs(a.score - (0.9 * 0.6 + 0.4 * 0.4)) < 1e-9);
  assert.equal(weighted[0].entityId, "a");
});

test("göreli eşik ilgisiz kuyruğu keser", () => {
  const cut = relevanceCut([{ score: 0.68 }, { score: 0.58 }, { score: 0.49 }, { score: 0.38 }]);
  assert.deepEqual(cut.map((c) => c.score), [0.68, 0.58]);
  assert.deepEqual(relevanceCut([]), []);
});

test("rankRows tür/modality filtresine uyar ve kaynak kaydı dışlar", () => {
  const rows = [
    { entityType: "ad" as const, entityId: "x", modality: "image" as const, vec: Float32Array.from(l2normalize([1, 0])) },
    { entityType: "ad" as const, entityId: "y", modality: "image" as const, vec: Float32Array.from(l2normalize([1, 0.2])) },
    { entityType: "ad" as const, entityId: "z", modality: "text" as const, vec: Float32Array.from(l2normalize([1, 0])) },
    { entityType: "tiktok_product" as const, entityId: "t", modality: "image" as const, vec: Float32Array.from(l2normalize([0, 1])) }
  ];
  const hits = rankRows(l2normalize([1, 0]), rows, { types: ["ad", "tiktok_product"], modalities: ["image"], limit: 10, exclude: { entityType: "ad", entityId: "x" } });
  assert.deepEqual(hits.map((h) => h.entityId), ["y", "t"]);
});

test("k-means belirgin iki grubu ayırır ve aynı girdide aynı sonucu verir", () => {
  const groupA = [[1, 0, 0], [0.95, 0.05, 0], [0.9, 0.1, 0.05]].map(l2normalize);
  const groupB = [[0, 0, 1], [0.05, 0, 0.95], [0, 0.1, 0.9]].map(l2normalize);
  const first = kmeans([...groupA, ...groupB], 2);
  const second = kmeans([...groupA, ...groupB], 2);
  assert.deepEqual(first.assignments, second.assignments);
  assert.equal(new Set(first.assignments.slice(0, 3)).size, 1);
  assert.equal(new Set(first.assignments.slice(3)).size, 1);
  assert.notEqual(first.assignments[0], first.assignments[3]);
});

test("topKeywords tekrar eden anlamlı kelimeleri döndürür", () => {
  const words = topKeywords(["Mini vantilatör yaz serinliği", "Taşınabilir mini vantilatör", "Vantilatör şarjlı"]);
  assert.equal(words[0], "vantilator");
});

test("reklam ve TikTok kayıtlarından metin + görsel işi üretilir; video için kapak görseli kullanılır", () => {
  const jobs = adJobs({
    id: "ad1", headline: "Mini fan", primaryText: "Yazın serinleyin", description: null, ctaText: "Satın al", niche: "ev",
    brandPage: { name: "Serin" },
    creatives: [{ type: "VIDEO", url: "https://video.example.com/a.mp4", thumbnailUrl: "https://img.example.com/a.jpg?oe=FFFFFFFF" }]
  });
  assert.deepEqual(jobs.map((j) => j.modality), ["text", "image"]);
  assert.equal(jobs[1].imageUrl, "https://img.example.com/a.jpg?oe=FFFFFFFF");
  assert.equal(adImageUrl({ creatives: [{ type: "VIDEO", url: "https://v.example.com/b.mp4", thumbnailUrl: null }] }), null);
  const tiktok = tiktokJobs({ id: "t1", title: "Portable fan", description: null, category: "Home", shopName: null, imageUrl: null });
  assert.deepEqual(tiktok.map((j) => j.modality), ["text"]);
  // İmza parametresi değişse de görsel hash'i aynı kalır.
  assert.equal(hashOf(stableImageKey("https://cdn.x.com/p/1.jpg?oe=1&sig=a")), hashOf(stableImageKey("https://cdn.x.com/p/1.jpg?oe=2&sig=b")));
  assert.notEqual(stableImageKey("https://placehold.co/640x480?text=A"), stableImageKey("https://placehold.co/640x480?text=B"));
  assert.equal(stableImageKey("https://scontent.xx.fbcdn.net/v/t1/a.jpg?stp=dst-jpg&_nc_cat=1&oh=x&oe=AB"), "scontent.xx.fbcdn.net/v/t1/a.jpg?stp=dst-jpg");
});

test("filtre ve tür ayrıştırma güvenli varsayılanlar kullanır", () => {
  assert.deepEqual(parseTypes("ad,bogus"), ["ad"]);
  assert.deepEqual(parseTypes(undefined), ["ad", "tiktok_product", "store_product"]);
  assert.ok(isEntityType("store_product"));
  const filters = parseFilters({ country: "tr", winnersOnly: "1", minDays: "30", priceMax: "abc" });
  assert.equal(filters.country, "TR");
  assert.equal(filters.winnersOnly, true);
  assert.equal(filters.minDays, 30);
  assert.equal(filters.priceMax, undefined);
  assert.equal(parseFilters({ country: "Türkiye'; DROP" }).country, undefined);
});

function fakeResult(id: string, performance: number, score: number): SemanticResult {
  return { type: "ad", id, score, matched: "image", title: id, subtitle: null, description: "x".repeat(200), imageUrl: null, creative: null, externalUrl: "https://landing.example.com", adLibraryUrl: "https://lib.example.com", detailHref: null, countries: [], performance, metrics: { reasons: ["r"] } };
}

test("ücretsiz planda ilk 6 sonuç açık, reklam bağlantıları gizli; performans sıralaması çalışır", () => {
  const rows = Array.from({ length: 8 }, (_, i) => fakeResult(`r${i}`, i * 10, 1 - i / 10));
  const masked = maskForPlan(rows, false);
  assert.equal(masked[0].locked, undefined);
  assert.equal(masked[0].externalUrl, null);
  assert.equal(masked[6].locked, true);
  assert.ok(masked[6].description!.length <= 93);
  assert.equal(maskForPlan(rows, true)[7].externalUrl, "https://landing.example.com");
  assert.equal(sortResults(rows, "performance")[0].id, "r7");
  assert.equal(sortResults(rows, "similarity")[0].id, "r0");
});

test("görsel çözme boyut sınırına uyar ve sharp ile 1024 px'e küçültür", async () => {
  assert.throws(() => decodeBase64Image("data:image/png;base64,!!!"), /IMAGE_INVALID/);
  assert.throws(() => decodeBase64Image("A".repeat(12 * 1024 * 1024)), /IMAGE_TOO_LARGE/);
  const sharp = (await import("sharp")).default;
  const png = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: { r: 200, g: 30, b: 30 } } }).png().toBuffer();
  const uri = await imageBufferToDataUri(decodeBase64Image(`data:image/png;base64,${png.toString("base64")}`));
  assert.ok(uri.startsWith("data:image/jpeg;base64,"));
  const meta = await sharp(Buffer.from(uri.split(",")[1], "base64")).metadata();
  assert.equal(meta.width, 1024);
  assert.equal(meta.height, 512);
});

test("anahtar yoksa arama uçları 503 + Türkçe mesaj döner, işçi hiçbir şey yapmaz", withoutKey(async () => {
  assert.equal(isSemanticEnabled(), false);
  const { POST: search } = await import("../src/app/api/semantic/search/route");
  const response = await search(new Request("http://localhost/api/semantic/search", { method: "POST", body: JSON.stringify({ query: "mini vantilatör" }) }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error, "SEMANTIC_DISABLED");
  assert.equal(body.message, "Akıllı arama henüz etkin değil");

  const { GET: similar } = await import("../src/app/api/semantic/similar/[id]/route");
  const similarResponse = await similar(new Request("http://localhost/api/semantic/similar/x?type=ad"), { params: Promise.resolve({ id: "x" }) });
  assert.equal(similarResponse.status, 503);

  const { POST: groups } = await import("../src/app/api/semantic/creative-groups/route");
  assert.equal((await groups(new Request("http://localhost/api/semantic/creative-groups", { method: "POST", body: "{}" }))).status, 503);

  await assert.rejects(() => embed(["x"]), /SEMANTIC_DISABLED/);
  assert.doesNotThrow(() => scheduleSemanticIndex("ad", ["a", "b"]));
}));

test("gerçek embedding çağrısı (duman testi): metin ve görsel aynı uzayda, anlamsal sıralama doğru", { skip: !realKey && "EMBEDDING_API_KEY yok" }, async () => {
  const sharp = (await import("sharp")).default;
  const red = await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 220, g: 20, b: 20 } } }).jpeg().toBuffer();
  const redUri = await imageBufferToDataUri(red);
  const [fan, fan2, shirt, image, redText, blueText] = await embed([
    "yaz için taşınabilir mini vantilatör",
    "şarjlı el fanı, cep boy serinletici",
    "erkek klasik yaka beyaz gömlek",
    redUri,
    "düz kırmızı renk",
    "lacivert kot pantolon"
  ]);
  assert.equal(fan.length, 768);
  assert.ok(Math.abs(Math.hypot(...fan) - 1) < 1e-6);
  assert.ok(cosine(fan, fan2) > cosine(fan, shirt), "vantilatör tarifleri birbirine gömlekten daha yakın olmalı");
  assert.equal(image.length, 768);
  assert.ok(cosine(image, redText) > cosine(image, blueText), "kırmızı görsel 'kırmızı' metnine daha yakın olmalı");
});
