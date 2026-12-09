"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { TikTokShopImport } from "@/components/tiktok-shop-import";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type TikTokProductRow = {
  id: string;
  externalId: string;
  title: string;
  description: string | null;
  productUrl: string | null;
  imageUrl: string | null;
  shopName: string;
  region: string;
  currency: string;
  price: number | null;
  originalPrice: number | null;
  soldCount: number;
  rating: number | null;
  reviewCount: number;
  category: string | null;
  score: number;
  estGmv: number;
};

type TopShopRow = {
  shopName: string;
  region: string;
  category: string;
  productCount: number;
  totalSold: number;
  totalGmv: number;
  avgRating: number | null;
};

export function TikTokShopClient({
  q,
  category,
  region,
  minPrice,
  maxPrice,
  minSold,
  minRating,
  sort,
  categories,
  regions,
  products,
  topShops,
  planLimit,
}: {
  q: string;
  category: string;
  region: string;
  minPrice: number;
  maxPrice: number;
  minSold: number;
  minRating: number;
  sort: string;
  categories: string[];
  regions: string[];
  products: TikTokProductRow[];
  topShops: TopShopRow[];
  planLimit: number;
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const router = useRouter();
  const [tab, setTab] = useState<"products" | "shops" | "rising">("products");
  const [showImport, setShowImport] = useState(false);
  const [briefBusyId, setBriefBusyId] = useState<string | null>(null);

  const risingSignals = products.filter((p) => p.score >= 70);
  const visibleProducts = tab === "rising" ? risingSignals : products;

  async function createScriptBrief(p: TikTokProductRow) {
    setBriefBusyId(p.id);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: `${p.title.slice(0, 75)} — TikTok Script`,
          brandName: p.shopName,
          productUrl: p.productUrl || undefined,
          headline: p.title,
          primaryText: p.description || `${p.category || "Viral product"} with ${p.soldCount.toLocaleString()} units sold.`,
          format: "UGC_VIDEO",
          targetMarket: p.region || "US",
          language: lang,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.id) {
        router.push(`/dashboard/briefs?highlight=${json.data.id}`);
      }
    } finally {
      setBriefBusyId(null);
    }
  }

  function exportCsv() {
    const header = ["Title", "Shop", "Region", "Category", "Price", "Sold", "Est GMV", "Rating", "Reviews", "Opportunity Score"];
    const rows = visibleProducts.map((p) => [
      p.title,
      p.shopName,
      p.region,
      p.category || "",
      p.price ?? 0,
      p.soldCount,
      p.estGmv,
      p.rating ?? 0,
      p.reviewCount,
      p.score,
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "adseeq-tiktok-shop.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🛍️ {lang === "en" ? "TikTok Shop GMV & Viral Commerce" : "TikTok Shop GMV & Viral Ticaret"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "TikTok Shop Intelligence" : "TikTok Shop İstihbaratı"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Find breakout TikTok Shop SKUs, rank top performing shops by estimated GMV, and generate creator UGC scripts in 1 click."
              : "Patlayan TikTok Shop ürünlerini keşfedin, tahmini GMV'ye göre mağazaları sıralayın ve tek tıkla UGC video senaryosu üretin."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
          >
            ↓ CSV
          </button>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white hover:bg-slate-800"
          >
            {showImport
              ? lang === "en"
                ? "Hide Import Panel"
                : "İçe Aktarmayı Gizle"
              : lang === "en"
              ? "+ Import Live TikTok SKU"
              : "+ Canlı TikTok Ürün Aktar"}
          </button>
        </div>
      </div>

      {showImport && (
        <Card>
          <TikTokShopImport planLimit={planLimit} />
        </Card>
      )}

      {/* 3 Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["products", `${lang === "en" ? "Products" : "Ürünler"} (${products.length})`],
            ["shops", `${lang === "en" ? "Top Shops" : "Lider Mağazalar"} (${topShops.length})`],
            ["rising", `${lang === "en" ? "Rising Signals" : "Yükselen Sinyaller"} (${risingSignals.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              tab === key
                ? "bg-slate-950 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <form method="GET" action="/dashboard/tiktok-shop" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            name="q"
            defaultValue={q}
            placeholder={lang === "en" ? "Product title, shop, keyword..." : "Ürün adı, mağaza, kelime..."}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="category"
            defaultValue={category}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="ALL">{lang === "en" ? "All Categories" : "Tüm Kategoriler"}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            name="region"
            defaultValue={region}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="ALL">{lang === "en" ? "All Regions" : "Tüm Bölgeler"}</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            name="sort"
            defaultValue={sort}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="score">{lang === "en" ? "Opportunity Score (0-99)" : "Fırsat Skoru (0-99)"}</option>
            <option value="gmv">{lang === "en" ? "Highest Est. GMV" : "En Yüksek Tahmini GMV"}</option>
            <option value="sold">{lang === "en" ? "Most Units Sold" : "En Çok Satılan"}</option>
            <option value="rating">{lang === "en" ? "Top Rating" : "En Yüksek Puan"}</option>
            <option value="price_asc">{lang === "en" ? "Lowest Price" : "En Düşük Fiyat"}</option>
          </select>

          <input
            name="minPrice"
            type="number"
            min="0"
            defaultValue={minPrice || ""}
            placeholder={lang === "en" ? "Min Price" : "Min Fiyat"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            name="maxPrice"
            type="number"
            min="0"
            defaultValue={maxPrice || ""}
            placeholder={lang === "en" ? "Max Price" : "Maks Fiyat"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="minSold"
            defaultValue={String(minSold)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="0">{lang === "en" ? "Any Sales Volume" : "Tüm Satış Adetleri"}</option>
            <option value="500">500+ {lang === "en" ? "sold" : "satış"}</option>
            <option value="1000">1,000+ {lang === "en" ? "sold" : "satış"}</option>
            <option value="5000">5,000+ {lang === "en" ? "sold" : "satış"}</option>
            <option value="10000">10,000+ {lang === "en" ? "sold" : "satış"}</option>
          </select>
          <div className="flex gap-2">
            <select
              name="minRating"
              defaultValue={String(minRating)}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="0">{lang === "en" ? "Any Rating" : "Tüm Puanlar"}</option>
              <option value="4">★ 4.0+</option>
              <option value="4.5">★ 4.5+</option>
              <option value="4.7">★ 4.7+</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-black text-white hover:bg-indigo-700"
            >
              {lang === "en" ? "Filter" : "Filtrele"}
            </button>
          </div>
        </form>
      </Card>

      {tab === "shops" ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">{lang === "en" ? "Shop" : "Mağaza"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Region / Category" : "Bölge / Kategori"}</th>
                <th className="px-4 py-3">{lang === "en" ? "SKUs Indexed" : "Ürün Sayısı"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Total Units Sold" : "Toplam Satış"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Est. Cumulative GMV" : "Tahmini GMV"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Avg Rating" : "Ort. Puan"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topShops.map((shop, idx) => (
                <tr key={shop.shopName} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-black text-slate-400">{idx + 1}</td>
                  <td className="px-4 py-3 font-black text-slate-900">{shop.shopName}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {shop.region} · {shop.category}
                  </td>
                  <td className="px-4 py-3 font-bold">{shop.productCount}</td>
                  <td className="px-4 py-3 font-black">{shop.totalSold.toLocaleString()}</td>
                  <td className="px-4 py-3 font-black text-emerald-700">
                    {formatMoney(shop.totalGmv, currency, { compact: true })}
                  </td>
                  <td className="px-4 py-3 font-bold text-amber-700">
                    {shop.avgRating !== null ? `★ ${shop.avgRating}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : visibleProducts.length === 0 ? (
        <Card>
          <p className="py-12 text-center text-sm text-slate-500">
            {lang === "en" ? "No TikTok Shop products match those criteria." : "Bu filtrelere uygun TikTok Shop ürünü bulunamadı."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleProducts.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-black text-slate-700">{p.region}</span>
                    {p.category && (
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">{p.category}</span>
                    )}
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 font-black ${
                      p.score >= 75
                        ? "bg-emerald-50 text-emerald-700"
                        : p.score >= 50
                        ? "bg-amber-50 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {lang === "en" ? "Score" : "Skor"} {p.score}/99
                  </span>
                </div>

                {p.imageUrl && (
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    className="h-44 w-full rounded-2xl bg-slate-100 object-cover"
                  />
                )}

                <div>
                  <h2 className="line-clamp-2 text-base font-black text-slate-900">{p.title}</h2>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">{p.shopName}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {lang === "en" ? "Price" : "Fiyat"}
                    </div>
                    <div className="font-black">
                      {p.price !== null ? `${p.price} ${p.currency}` : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {lang === "en" ? "Sold" : "Satış"}
                    </div>
                    <div className="font-black">{p.soldCount.toLocaleString()}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Est. GMV</div>
                    <div className="font-black text-emerald-700">
                      {formatMoney(p.estGmv, currency, { compact: true })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{p.rating !== null ? `★ ${p.rating.toFixed(1)} (${p.reviewCount})` : "—"}</span>
                  {p.originalPrice && p.price && p.originalPrice > p.price && (
                    <span className="rounded bg-rose-50 px-2 py-0.5 font-black text-rose-700">
                      -{Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)}%
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={briefBusyId === p.id}
                  onClick={() => createScriptBrief(p)}
                  className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {briefBusyId === p.id
                    ? "..."
                    : lang === "en"
                    ? "🎬 Create Script Brief"
                    : "🎬 UGC Senaryosu Üret"}
                </button>
                {p.productUrl && (
                  <a
                    href={p.productUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Open ↗
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}