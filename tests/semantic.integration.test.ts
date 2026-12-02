// Gerçek PostgreSQL + gerçek embedding çağrısıyla uçtan uca test.
// Çalıştırma: DATABASE_URL=<boş test veritabanı> SEMANTIC_IT=1 EMBEDDING_API_KEY=... npm run test:semantic:it
// (önce `npx prisma db push`). Canlı veritabanında ÇALIŞTIRMAYIN: test kayıtları ekler/siler.
import assert from "node:assert/strict";
import test from "node:test";
import { AdSource, AdStatus, MediaType } from "@prisma/client";
import { prisma } from "../src/lib/db";
import { runBackfill, semanticStatus } from "../src/lib/semantic/worker";
import { creativeGroups, semanticSearch, similarTo } from "../src/lib/semantic/search";
import { deleteOrphans, resetStorageModeForTests, storageMode } from "../src/lib/semantic/store";
import { imageBufferToDataUri, fetchImageBuffer } from "../src/lib/semantic/image";

const enabled = process.env.SEMANTIC_IT === "1" && Boolean(process.env.EMBEDDING_API_KEY) && Boolean(process.env.DATABASE_URL);
const P = "it_sem_";

const ADS = [
  { key: "fan1", headline: "Taşınabilir mini vantilatör", text: "Yazın sıcağında cebinizde serinlik. USB şarjlı el fanı.", days: 120, image: "https://picsum.photos/id/237/400/300" },
  { key: "fan2", headline: "Şarjlı boyun fanı", text: "Eller serbest serinlik, yaz tatili için ideal taşınabilir vantilatör.", days: 95, image: "https://picsum.photos/id/1025/400/300" },
  { key: "shirt", headline: "Klasik beyaz erkek gömlek", text: "Ofis için ütü gerektirmeyen pamuklu gömlek.", days: 40, image: "https://picsum.photos/id/1084/400/300" },
  { key: "shoe", headline: "Koşu ayakkabısı", text: "Hafif ve nefes alan spor ayakkabı.", days: 10, image: "https://picsum.photos/id/1080/400/300" },
  { key: "cream", headline: "Yaşlanma karşıtı yüz kremi", text: "Kırışıklık görünümünü azaltan gece kremi.", days: 70, image: "https://picsum.photos/id/1062/400/300" }
];

async function cleanup() {
  await prisma.ad.deleteMany({ where: { externalAdId: { startsWith: P } } });
  await prisma.brandPage.deleteMany({ where: { externalPageId: { startsWith: P } } });
  await prisma.tikTokProduct.deleteMany({ where: { externalId: { startsWith: P } } });
  await prisma.store.deleteMany({ where: { domain: { startsWith: P } } });
  await deleteOrphans();
}

test("uçtan uca: backfill, metinle arama, fotoğrafla arama, benzerler, gruplama (pgvector ve dizi modu)", { skip: !enabled && "SEMANTIC_IT=1, DATABASE_URL ve EMBEDDING_API_KEY gerekli", timeout: 300_000 }, async () => {
  await cleanup();
  const brand = await prisma.brandPage.create({ data: { source: AdSource.META, externalPageId: `${P}page`, name: "Serin Market" } });
  const ids: Record<string, string> = {};
  for (const ad of ADS) {
    const row = await prisma.ad.create({
      data: {
        source: AdSource.META, externalAdId: `${P}${ad.key}`, brandPageId: brand.id, status: AdStatus.ACTIVE, mediaType: MediaType.IMAGE,
        headline: ad.headline, primaryText: ad.text, daysRunning: ad.days, countries: ["TR"],
        creatives: { create: { type: MediaType.IMAGE, url: ad.image } }
      }
    });
    ids[ad.key] = row.id;
  }
  const tiktokFan = await prisma.tikTokProduct.create({ data: { externalId: `${P}tt1`, title: "Mini Handheld Fan USB Rechargeable Portable Cooling", region: "TR", price: 9.9, soldCount: 54000, rating: 4.7, reviewCount: 2100, imageUrl: "https://picsum.photos/id/237/300/300" } });
  await prisma.tikTokProduct.create({ data: { externalId: `${P}tt2`, title: "Kadın yazlık hasır şapka", region: "TR", price: 12, soldCount: 800, rating: 4.1 } });
  const store = await prisma.store.create({ data: { domain: `${P}store.test`, name: "Cool Store", country: "TR", estRevenue30dMax: 120000 } });
  await prisma.storeProduct.create({ data: { storeId: store.id, title: "Masaüstü sessiz vantilatör", price: 29, isBestSeller: true } });

  for (const mode of ["pgvector", "array"] as const) {
    process.env.EMBEDDING_STORAGE_MODE = mode === "array" ? "array" : "";
    resetStorageModeForTests();
    assert.equal(await storageMode(), mode);

    if (mode === "pgvector") {
      const run = await runBackfill();
      assert.equal(run.skipped, false);
      const status = await semanticStatus();
      assert.equal(status.enabled, true);
      assert.ok(status.embedded >= 8, `en az 8 kayıt işlenmeli, işlenen: ${status.embedded}`);
      // İkinci tur değişmemiş içeriği yeniden işlemez.
      const again = await runBackfill();
      assert.equal(again.skipped === false && again.embedded, 0);
    }

    const text = await semanticSearch({ query: "yaz için taşınabilir mini vantilatör", types: ["ad", "tiktok_product", "store_product"], limit: 6 });
    assert.ok(text.length >= 3);
    const top3 = text.slice(0, 3).map((r) => r.id);
    assert.ok(top3.includes(ids.fan1) || top3.includes(ids.fan2), `[${mode}] vantilatör reklamı ilk 3'te olmalı`);
    const creamIndex = text.findIndex((r) => r.id === ids.cream);
    assert.ok(creamIndex === -1 || creamIndex > text.findIndex((r) => r.id === ids.fan1), `[${mode}] krem vantilatörden sonra gelmeli`);
    if (process.env.SEMANTIC_IT_VERBOSE) console.log(mode, text.map((r) => `${r.type}:${r.title}:${r.score?.toFixed(3)}:${r.matched}`));
    const adRow = text.find((r) => r.type === "ad")!;
    assert.ok(typeof adRow.metrics.winnerScore === "number");

    // Fotoğrafla arama: reklam görselinin kendisiyle aranınca o reklam en üstte çıkmalı.
    const photo = await imageBufferToDataUri(await fetchImageBuffer(ADS[2].image));
    const byPhoto = await semanticSearch({ imageDataUri: photo, types: ["ad"], limit: 5 });
    assert.equal(byPhoto[0].id, ids.shirt, `[${mode}] fotoğraf araması kendi reklamını bulmalı`);
    assert.equal(byPhoto[0].matched, "image");
    assert.ok((byPhoto[0].score ?? 0) > 0.9);

    // Kesin filtre: sadece kazananlar (kısa süreli ayakkabı reklamı elenmeli).
    const winners = await semanticSearch({ query: "spor ayakkabı", types: ["ad"], limit: 10, filters: { winnersOnly: true } });
    assert.ok(!winners.some((r) => r.id === ids.shoe));

    const similar = await similarTo({ type: "ad", id: ids.fan1, targetTypes: ["ad", "tiktok_product"], limit: 5 });
    assert.ok(similar && similar.length > 0);
    assert.ok(!similar!.some((r) => r.id === ids.fan1), "kaynak kayıt sonuçlarda olmamalı");
    assert.ok(similar!.slice(0, 2).some((r) => r.id === tiktokFan.id), `[${mode}] aynı görselli TikTok ürünü ilk 2'de olmalı`);

    const groups = await creativeGroups({ adIds: Object.values(ids), k: 2 });
    assert.equal(groups.basis, "image");
    assert.equal(groups.groups.reduce((s, g) => s + g.size, 0), ADS.length);
  }

  // Silinen kaydın vektörü bir sonraki turda temizlenir.
  await prisma.ad.delete({ where: { id: ids.cream } });
  process.env.EMBEDDING_STORAGE_MODE = "";
  resetStorageModeForTests();
  await runBackfill();
  assert.equal(await prisma.semanticEmbedding.count({ where: { entityId: ids.cream } }), 0);

  await cleanup();
  await prisma.$disconnect();
});
