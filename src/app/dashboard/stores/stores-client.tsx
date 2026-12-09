"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AD_COUNTRIES } from "@/lib/countries";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type StoreCardItem = {
  id: string;
  name: string;
  domain: string;
  logoUrl: string | null;
  platform: string;
  country: string | null;
  currency: string | null;
  niche: string | null;
  shopifyTheme: string | null;
  productCount: number | null;
  monthlyVisits: number | null;
  monthlyVisitGrowth: number | null;
  estRevenue30dMin: number | null;
  estRevenue30dMax: number | null;
  trustpilotScore: number | null;
  activeAdsCount: number;
  apps: Array<{ id: string; name: string; category: string | null }>;
  pixels: Array<{ id: string; type: string }>;
  bestSellers: Array<{
    id: string;
    title: string;
    price: number | null;
    currency: string | null;
    imageUrl: string | null;
  }>;
};

const EN_COUNTRIES: Record<string, string> = {
  ALL: "All Countries",
  TR: "Turkey",
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  NL: "Netherlands",
  CA: "Canada",
  AU: "Australia",
  AE: "UAE",
  SA: "Saudi Arabia",
  IN: "India",
  BR: "Brazil",
};

export function StoresClient({
  q,
  niche,
  country,
  currencyFilter,
  platform,
  minVisits,
  minRevenue,
  app,
  pixel,
  sort,
  initialView,
  totalCount,
  stores,
  initialTrackedMap,
}: {
  q: string;
  niche: string;
  country: string;
  currencyFilter: string;
  platform: string;
  minVisits: number;
  minRevenue: number;
  app: string;
  pixel: string;
  sort: string;
  initialView: "tiles" | "table";
  totalCount: number;
  stores: StoreCardItem[];
  initialTrackedMap: Record<string, string>;
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const [view, setView] = useState<"tiles" | "table">(initialView);
  const [trackedMap, setTrackedMap] = useState<Record<string, string>>(initialTrackedMap);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [trackMessage, setTrackMessage] = useState<string | null>(null);

  async function toggleTrack(store: StoreCardItem) {
    setBusyId(store.id);
    setTrackMessage(null);
    const existingTrackedId = trackedMap[store.id];
    try {
      if (existingTrackedId) {
        const res = await fetch(`/api/tracked-stores/${existingTrackedId}`, { method: "DELETE" });
        if (res.ok) {
          setTrackedMap((prev) => {
            const copy = { ...prev };
            delete copy[store.id];
            return copy;
          });
        }
      } else {
        const res = await fetch("/api/tracked-stores", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ domain: store.domain }),
        });
        const json = await res.json();
        if (res.ok && json.data?.id) {
          setTrackedMap((prev) => ({ ...prev, [store.id]: json.data.id }));
        } else if (json.upgradeRequired) {
          setTrackMessage(
            lang === "en"
              ? "Tracked store limit reached for your plan — upgrade on Pricing."
              : "Planınızın mağaza takip limiti doldu — Fiyatlandırma sayfasından yükseltebilirsiniz."
          );
        }
      }
    } finally {
      setBusyId(null);
    }
  }

  function exportCsv() {
    const header = ["Name", "Domain", "Platform", "Country", "Niche", "Monthly Visits", "Growth %", "Est Rev 30d Max EUR", "Active Ads", "Apps"];
    const rows = stores.map((s) => [
      s.name,
      s.domain,
      s.platform,
      s.country || "",
      s.niche || "",
      s.monthlyVisits ?? 0,
      s.monthlyVisitGrowth ?? 0,
      s.estRevenue30dMax ?? 0,
      s.activeAdsCount,
      s.apps.map((a) => a.name).join("; "),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "adseeq-stores.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🏬 {lang === "en" ? "Store & Revenue Intelligence" : "Mağaza & Gelir İstihbaratı"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Winning Stores Explorer" : "Kazanan Mağazalar Keşfi"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Filter top DTC stores by estimated monthly revenue, traffic growth, apps, pixels and active ad volume."
              : "En iyi e-ticaret mağazalarını tahmini ciro, trafik artışı, uygulama yığını, piksel ve reklam hacmine göre filtreleyin."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700">
            {totalCount} {lang === "en" ? "Matching Stores" : "Eşleşen Mağaza"}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
          >
            ↓ CSV
          </button>
          <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white text-xs font-black">
            <button
              type="button"
              onClick={() => setView("tiles")}
              className={`px-3 py-2 ${view === "tiles" ? "bg-slate-950 text-white" : "text-slate-600"}`}
            >
              {lang === "en" ? "Cards" : "Kartlar"}
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={`px-3 py-2 ${view === "table" ? "bg-slate-950 text-white" : "text-slate-600"}`}
            >
              {lang === "en" ? "Table" : "Tablo"}
            </button>
          </div>
        </div>
      </div>

      {trackMessage && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
          {trackMessage}
        </div>
      )}

      {/* Full Filter Matrix */}
      <Card>
        <form method="GET" action="/dashboard/stores" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            name="q"
            defaultValue={q}
            placeholder={lang === "en" ? "Store name, domain, keyword..." : "Mağaza adı, domain, anahtar kelime..."}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            name="niche"
            defaultValue={niche}
            placeholder={lang === "en" ? "Niche (Beauty, Home...)" : "Niş (Kozmetik, Ev...)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="country"
            defaultValue={country}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            {AD_COUNTRIES.map(([code, trLabel]) => (
              <option key={code} value={code}>
                {lang === "en" ? EN_COUNTRIES[code] || code : trLabel}
              </option>
            ))}
          </select>
          <select
            name="platform"
            defaultValue={platform}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="ALL">{lang === "en" ? "All Platforms" : "Tüm Platformlar"}</option>
            <option value="SHOPIFY">Shopify</option>
            <option value="WOOCOMMERCE">WooCommerce</option>
            <option value="CUSTOM">Custom / Headless</option>
          </select>
          <select
            name="currency"
            defaultValue={currencyFilter}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="ALL">{lang === "en" ? "All Store Currencies" : "Tüm Para Birimleri"}</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="TRY">TRY</option>
            <option value="CAD">CAD</option>
            <option value="AUD">AUD</option>
          </select>

          <select
            name="minRevenue"
            defaultValue={String(minRevenue)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="0">{lang === "en" ? "Any 30d Revenue" : "Tüm Ciro Düzeyleri"}</option>
            <option value="10000">10K+ / mo</option>
            <option value="50000">50K+ / mo</option>
            <option value="100000">100K+ / mo</option>
            <option value="250000">250K+ / mo</option>
            <option value="500000">500K+ / mo</option>
          </select>
          <select
            name="minVisits"
            defaultValue={String(minVisits)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="0">{lang === "en" ? "Any Monthly Visits" : "Tüm Trafik Düzeyleri"}</option>
            <option value="10000">10K+ {lang === "en" ? "visits" : "ziyaret"}</option>
            <option value="50000">50K+ {lang === "en" ? "visits" : "ziyaret"}</option>
            <option value="100000">100K+ {lang === "en" ? "visits" : "ziyaret"}</option>
            <option value="500000">500K+ {lang === "en" ? "visits" : "ziyaret"}</option>
          </select>
          <input
            name="app"
            defaultValue={app}
            placeholder={lang === "en" ? "App (Klaviyo, Loox...)" : "Uygulama (Klaviyo, Loox...)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="pixel"
            defaultValue={pixel}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="">{lang === "en" ? "Any Tracking Pixel" : "Tüm Pikseller"}</option>
            <option value="META">Meta Pixel</option>
            <option value="TIKTOK">TikTok Pixel</option>
            <option value="GOOGLE">Google Ads / GTM</option>
            <option value="PINTEREST">Pinterest Tag</option>
          </select>
          <div className="flex gap-2">
            <select
              name="sort"
              defaultValue={sort}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="revenue_desc">{lang === "en" ? "Est. Revenue (High → Low)" : "Tahmini Ciro (Yüksek)"}</option>
              <option value="traffic_desc">{lang === "en" ? "Monthly Visits" : "Aylık Ziyaretçi"}</option>
              <option value="growth_desc">{lang === "en" ? "Fastest Growth %" : "En Hızlı Büyüme %"}</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-black text-white hover:bg-slate-800"
            >
              {lang === "en" ? "Filter" : "Ara"}
            </button>
          </div>
        </form>
      </Card>

      {/* Results */}
      {stores.length === 0 ? (
        <Card>
          <div className="py-12 text-center">
            <p className="font-bold text-slate-700">
              {lang === "en" ? "No stores matched those criteria." : "Bu filtrelere uygun mağaza bulunamadı."}
            </p>
            <Link
              href="/dashboard/xray"
              className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white"
            >
              {lang === "en" ? "Scan any live store URL with X-Ray →" : "Herhangi bir mağazayı X-Ray ile Canlı Tara →"}
            </Link>
          </div>
        </Card>
      ) : view === "table" ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{lang === "en" ? "Store" : "Mağaza"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Platform / Theme" : "Platform / Tema"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Est. 30d Revenue" : "Tahmini 30g Ciro"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Visits / Growth" : "Ziyaret / Büyüme"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Tech Stack" : "Teknoloji Yığını"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Ads" : "Reklam"}</th>
                <th className="px-4 py-3 text-right">{lang === "en" ? "Actions" : "İşlemler"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stores.map((s) => {
                const isTracked = Boolean(trackedMap[s.id]);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/stores/${s.id}`} className="font-black text-slate-900 hover:text-indigo-600">
                        {s.name}
                      </Link>
                      <div className="text-[11px] text-slate-500">
                        {s.domain} · {s.country || "—"} {s.niche ? `· ${s.niche}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700">{s.platform}</span>
                      {s.shopifyTheme && <div className="mt-1 text-[11px] text-slate-500">{s.shopifyTheme}</div>}
                    </td>
                    <td className="px-4 py-3 font-black text-slate-900">
                      {s.estRevenue30dMax
                        ? `${formatMoney(s.estRevenue30dMin ?? 0, currency, { compact: true })}–${formatMoney(s.estRevenue30dMax, currency, { compact: true })}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold">{(s.monthlyVisits ?? 0).toLocaleString()}</div>
                      {s.monthlyVisitGrowth !== null && (
                        <span className={`font-black ${s.monthlyVisitGrowth >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {s.monthlyVisitGrowth >= 0 ? "+" : ""}
                          {s.monthlyVisitGrowth}%
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.pixels.slice(0, 3).map((p) => (
                          <span key={p.id} className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-black text-indigo-700">
                            {p.type}
                          </span>
                        ))}
                        {s.apps.slice(0, 2).map((a) => (
                          <span key={a.id} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {a.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-black">{s.activeAdsCount}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() => toggleTrack(s)}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-black ${
                            isTracked ? "bg-emerald-50 text-emerald-700" : "border border-slate-200 text-slate-700"
                          }`}
                        >
                          {isTracked ? "✓ Tracked" : lang === "en" ? "+ Track" : "+ Takip Et"}
                        </button>
                        <Link
                          href={`/dashboard/stores/${s.id}`}
                          className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px] font-black text-white"
                        >
                          {lang === "en" ? "Details" : "Detay"}
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stores.map((s) => {
            const isTracked = Boolean(trackedMap[s.id]);
            return (
              <Card key={s.id} className="flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                          {s.platform}
                        </span>
                        {s.country && (
                          <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                            {s.country}
                          </span>
                        )}
                        {s.shopifyTheme && (
                          <span className="truncate rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            {s.shopifyTheme}
                          </span>
                        )}
                      </div>
                      <Link href={`/dashboard/stores/${s.id}`} className="mt-2 block text-lg font-black text-slate-900 hover:text-indigo-600">
                        {s.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {s.domain} {s.niche ? `· ${s.niche}` : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => toggleTrack(s)}
                      className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                        isTracked
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isTracked ? (lang === "en" ? "✓ Tracked" : "✓ Takipte") : lang === "en" ? "+ Track" : "+ Takip Et"}
                    </button>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "30d Rev" : "30g Ciro"}
                      </div>
                      <div className="mt-0.5 text-xs font-black">
                        {s.estRevenue30dMax ? formatMoney(s.estRevenue30dMax, currency, { compact: true }) : "—"}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "Visits" : "Ziyaret"}
                      </div>
                      <div className="mt-0.5 text-xs font-black">
                        {s.monthlyVisits ? `${Math.round(s.monthlyVisits / 1000)}K` : "—"}
                        {s.monthlyVisitGrowth !== null && (
                          <span className={`ml-1 ${s.monthlyVisitGrowth >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {s.monthlyVisitGrowth >= 0 ? "+" : ""}
                            {s.monthlyVisitGrowth}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "Ads" : "Reklam"}
                      </div>
                      <div className="mt-0.5 text-xs font-black">{s.activeAdsCount}</div>
                    </div>
                  </div>

                  {/* Apps & Pixels */}
                  {(s.pixels.length > 0 || s.apps.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {s.pixels.slice(0, 3).map((p) => (
                        <span key={p.id} className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                          {p.type}
                        </span>
                      ))}
                      {s.apps.slice(0, 3).map((a) => (
                        <span key={a.id} className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {a.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Best sellers preview */}
                  {s.bestSellers.length > 0 && (
                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {lang === "en" ? "Top Best Seller" : "En Çok Satan"}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-slate-800">{s.bestSellers[0].title}</span>
                        {s.bestSellers[0].price !== null && (
                          <span className="shrink-0 font-black text-slate-900">
                            {s.bestSellers[0].price} {s.bestSellers[0].currency || s.currency || "USD"}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href={`/dashboard/stores/${s.id}`}
                    className="flex-1 rounded-xl bg-slate-950 px-3 py-2 text-center text-xs font-black text-white hover:bg-slate-800"
                  >
                    {lang === "en" ? "Deep Store Intel" : "Mağaza Analizi"}
                  </Link>
                  <Link
                    href={`/dashboard/xray?url=${encodeURIComponent(`https://${s.domain}`)}`}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
                  >
                    X-Ray
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}