"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type StoreDetailData = {
  id: string;
  name: string;
  domain: string;
  logoUrl: string | null;
  platform: string;
  country: string | null;
  currency: string | null;
  language: string | null;
  niche: string | null;
  shopUrl: string | null;
  shopifyTheme: string | null;
  productCount: number | null;
  collectionCount: number | null;
  trustpilotScore: number | null;
  trustpilotReviewCount: number | null;
  monthlyVisits: number | null;
  monthlyVisitGrowth: number | null;
  estRevenue24hMin: number | null;
  estRevenue24hMax: number | null;
  estRevenue30dMin: number | null;
  estRevenue30dMax: number | null;
  trafficCountries: Record<string, number> | Array<{ country: string; share: number }> | null;
  socials: Record<string, any> | null;
  dataSince: string | null;
  pixels: Array<{ id: string; type: string; value: string | null }>;
  apps: Array<{ id: string; name: string; category: string | null }>;
  snapshots: Array<{
    id: string;
    date: string;
    monthlyVisits: number | null;
    estRevenueMin: number | null;
    estRevenueMax: number | null;
    activeAdsCount: number | null;
    productCount: number | null;
  }>;
  products: Array<{
    id: string;
    title: string;
    handle: string | null;
    imageUrl: string | null;
    productUrl: string | null;
    price: number | null;
    compareAtPrice: number | null;
    currency: string | null;
    isBestSeller: boolean;
  }>;
  ads: Array<{
    id: string;
    headline: string | null;
    primaryText: string | null;
    source: string;
    mediaType: string;
    status: string;
    daysRunning: number | null;
    landingUrl: string | null;
    productUrl: string | null;
    externalAdId: string | null;
    brandName: string;
    creative: any;
  }>;
  similarStores: Array<{
    id: string;
    name: string;
    domain: string;
    country: string | null;
    estRevenue30dMax: number | null;
    score: number;
  }>;
  landers: Array<{
    id: string;
    title: string | null;
    url: string;
    pageType: string;
    activeAdsCount: number;
    daysRunningMax: number;
  }>;
};

export function StoreDetailClient({
  store,
  initialTrackedId,
}: {
  store: StoreDetailData;
  initialTrackedId: string | null;
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const [trackedId, setTrackedId] = useState<string | null>(initialTrackedId);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "ads" | "tech">("overview");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  async function toggleTrack() {
    setTrackingBusy(true);
    try {
      if (trackedId) {
        const res = await fetch(`/api/tracked-stores/${trackedId}`, { method: "DELETE" });
        if (res.ok) setTrackedId(null);
      } else {
        const res = await fetch("/api/tracked-stores", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ domain: store.domain }),
        });
        const json = await res.json();
        if (res.ok && json.data?.id) setTrackedId(json.data.id);
      }
    } finally {
      setTrackingBusy(false);
    }
  }

  // Normalize traffic countries JSON cleanly
  const trafficList: Array<{ country: string; pct: number }> = [];
  if (Array.isArray(store.trafficCountries)) {
    for (const item of store.trafficCountries) {
      if (item && typeof item.country === "string") {
        trafficList.push({ country: item.country, pct: Number(item.share || 0) });
      }
    }
  } else if (store.trafficCountries && typeof store.trafficCountries === "object") {
    for (const [countryCode, share] of Object.entries(store.trafficCountries)) {
      trafficList.push({ country: countryCode, pct: Number(share || 0) });
    }
  }
  trafficList.sort((a, b) => b.pct - a.pct);

  // Normalize socials JSON
  const socialLinks: string[] = [];
  if (store.socials && typeof store.socials === "object") {
    if (Array.isArray((store.socials as any).links)) {
      for (const s of (store.socials as any).links) {
        if (typeof s === "string") socialLinks.push(s);
      }
    } else {
      for (const [, val] of Object.entries(store.socials)) {
        if (typeof val === "string" && val.startsWith("http")) socialLinks.push(val);
      }
    }
  }

  const filteredProducts = store.products.filter((p) =>
    p.title.toLowerCase().includes(productQuery.toLowerCase())
  );

  // Pure SVG chart points
  const snaps = store.snapshots;
  const maxRev = Math.max(1, ...snaps.map((s) => s.estRevenueMax ?? s.estRevenueMin ?? 1));
  const maxVisits = Math.max(1, ...snaps.map((s) => s.monthlyVisits ?? 1));
  const chartW = 640;
  const chartH = 200;
  const padX = 28;
  const padY = 20;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;

  function pointX(idx: number) {
    if (snaps.length <= 1) return padX + usableW / 2;
    return padX + (idx / (snaps.length - 1)) * usableW;
  }

  const revPolyline = snaps
    .map((s, idx) => {
      const val = s.estRevenueMax ?? s.estRevenueMin ?? 0;
      const y = padY + usableH - (val / maxRev) * usableH;
      return `${pointX(idx)},${y}`;
    })
    .join(" ");

  const visitsPolyline = snaps
    .map((s, idx) => {
      const val = s.monthlyVisits ?? 0;
      const y = padY + usableH - (val / maxVisits) * usableH;
      return `${pointX(idx)},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-black">
            <Link href="/dashboard/stores" className="text-slate-400 hover:text-slate-700">
              ← {lang === "en" ? "All Stores" : "Tüm Mağazalar"}
            </Link>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-700">{store.platform}</span>
            {store.shopifyTheme && (
              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-700">
                Theme: {store.shopifyTheme}
              </span>
            )}
            {store.country && (
              <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-indigo-700">{store.country}</span>
            )}
            {store.trustpilotScore !== null && (
              <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-amber-800">
                ★ {store.trustpilotScore.toFixed(1)} ({store.trustpilotReviewCount ?? 0})
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-black tracking-tight">{store.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <a
              href={store.shopUrl || `https://${store.domain}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-indigo-600 hover:underline"
            >
              {store.domain} ↗
            </a>
            {store.niche && <span>· {store.niche}</span>}
            {store.dataSince && (
              <span>
                · {lang === "en" ? "Tracked since" : "Takip başlangıcı"}{" "}
                {new Date(store.dataSince).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={trackingBusy}
            onClick={toggleTrack}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              trackedId
                ? "border border-emerald-300 bg-emerald-50 text-emerald-700"
                : "bg-slate-950 text-white hover:bg-slate-800"
            }`}
          >
            {trackedId
              ? lang === "en"
                ? "✓ In Sales Tracker"
                : "✓ Satış Takibinde"
              : lang === "en"
              ? "+ Track Store Sales"
              : "+ Mağazayı Takibe Al"}
          </button>
          <Link
            href={`/dashboard/xray?url=${encodeURIComponent(`https://${store.domain}`)}`}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100"
          >
            🩻 {lang === "en" ? "Run Live X-Ray" : "Canlı X-Ray Çalıştır"}
          </Link>
          <Link
            href="/dashboard/launcher"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
          >
            📐 {lang === "en" ? "Unit Economics" : "Kâr Hesapla"}
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {lang === "en" ? "Est. 30-Day Revenue" : "Tahmini 30 Günlük Ciro"}
          </div>
          <div className="mt-2 text-2xl font-black">
            {store.estRevenue30dMax
              ? `${formatMoney(store.estRevenue30dMin ?? 0, currency, { compact: true })} – ${formatMoney(store.estRevenue30dMax, currency, { compact: true })}`
              : "—"}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            24h: {store.estRevenue24hMax ? formatMoney(store.estRevenue24hMax, currency) : "—"}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {lang === "en" ? "Monthly Traffic" : "Aylık Trafik"}
          </div>
          <div className="mt-2 text-2xl font-black">
            {store.monthlyVisits ? store.monthlyVisits.toLocaleString() : "—"}
          </div>
          <div className="mt-1 text-xs font-bold text-emerald-600">
            {store.monthlyVisitGrowth !== null
              ? `${store.monthlyVisitGrowth >= 0 ? "+" : ""}${store.monthlyVisitGrowth}% MoM`
              : lang === "en"
              ? "Live telemetry"
              : "Canlı veri"}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {lang === "en" ? "Catalog Size" : "Katalog Boyutu"}
          </div>
          <div className="mt-2 text-2xl font-black">{store.productCount ?? store.products.length}</div>
          <div className="mt-1 text-xs text-slate-500">
            {store.collectionCount ?? 0} {lang === "en" ? "collections" : "koleksiyon"} · {store.currency || "USD"}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {lang === "en" ? "Active Ads & Funnels" : "Aktif Reklam & Huni"}
          </div>
          <div className="mt-2 text-2xl font-black">{store.ads.length}</div>
          <div className="mt-1 text-xs text-slate-500">
            {store.landers.length} {lang === "en" ? "linked landers" : "bağlı açılış sayfası"}
          </div>
        </Card>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["overview", lang === "en" ? "Revenue & Traffic Analytics" : "Ciro & Trafik Analitiği"],
            ["products", `${lang === "en" ? "Best Sellers & Catalog" : "Katalog"} (${store.products.length})`],
            ["ads", `${lang === "en" ? "Creatives & Landers" : "Reklamlar & Huniler"} (${store.ads.length})`],
            ["tech", `${lang === "en" ? "Tech Stack & Similar" : "Teknoloji & Benzerleri"} (${store.apps.length + store.pixels.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              activeTab === key
                ? "bg-slate-950 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Pure SVG Dual Revenue & Traffic Chart */}
          <Card className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black">
                  {lang === "en" ? "Revenue & Visit Trajectory" : "Gelir & Ziyaretçi Trendi"}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === "en" ? "Historical StoreSnapshot telemetry" : "Tarihsel mağaza performans grafiği"}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-indigo-600">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-600" />
                  {lang === "en" ? "Est. Revenue" : "Tahmini Ciro"}
                </span>
                <span className="flex items-center gap-1.5 text-emerald-600">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  {lang === "en" ? "Monthly Visits" : "Aylık Ziyaret"}
                </span>
              </div>
            </div>

            {snaps.length === 0 ? (
              <div className="mt-6 rounded-2xl bg-slate-50 py-14 text-center text-xs text-slate-500">
                {lang === "en"
                  ? "No historical snapshots yet for this domain. Track the store to start daily capture."
                  : "Bu domain için henüz geçmiş anlık görüntü yok. Günlük takip başlatmak için mağazayı takibe alın."}
              </div>
            ) : (
              <div className="mt-4">
                <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full overflow-visible">
                  {[0.25, 0.5, 0.75, 1].map((step) => {
                    const y = padY + usableH - step * usableH;
                    return (
                      <line
                        key={step}
                        x1={padX}
                        x2={chartW - padX}
                        y1={y}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeDasharray="4 4"
                      />
                    );
                  })}
                  {snaps.length > 1 && (
                    <>
                      <polyline
                        fill="none"
                        stroke="#4f46e5"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={revPolyline}
                      />
                      <polyline
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeDasharray="5 4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={visitsPolyline}
                      />
                    </>
                  )}
                  {snaps.map((s, idx) => {
                    const cx = pointX(idx);
                    const val = s.estRevenueMax ?? s.estRevenueMin ?? 0;
                    const cy = padY + usableH - (val / maxRev) * usableH;
                    return (
                      <g key={s.id} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)}>
                        <circle cx={cx} cy={cy} r={hoverIdx === idx ? 6 : 4} fill="#4f46e5" />
                      </g>
                    );
                  })}
                </svg>

                {hoverIdx !== null && snaps[hoverIdx] ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-bold text-slate-600">
                      {new Date(snaps[hoverIdx].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                    </span>
                    <span className="font-black text-indigo-700">
                      Rev: {formatMoney(snaps[hoverIdx].estRevenueMax ?? 0, currency)}
                    </span>
                    <span className="font-black text-emerald-700">
                      Visits: {(snaps[hoverIdx].monthlyVisits ?? 0).toLocaleString()}
                    </span>
                    <span className="font-semibold text-slate-600">
                      Ads: {snaps[hoverIdx].activeAdsCount ?? "—"}
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 flex justify-between text-[11px] font-semibold text-slate-400">
                    <span>{new Date(snaps[0].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}</span>
                    <span>
                      {new Date(snaps[snaps.length - 1].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                    </span>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Traffic Countries Breakdown */}
          <Card>
            <h2 className="text-base font-black">
              {lang === "en" ? "Top Traffic Countries" : "Trafik Ülke Dağılımı"}
            </h2>
            <div className="mt-4 space-y-3">
              {trafficList.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {lang === "en" ? "Primary market:" : "Ana pazar:"} {store.country || "Global"}
                </p>
              ) : (
                trafficList.slice(0, 6).map((item) => (
                  <div key={item.country}>
                    <div className="flex justify-between text-xs font-bold">
                      <span>{item.country}</span>
                      <span>{item.pct}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(100, Math.max(4, item.pct))}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            {socialLinks.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Social Channels" : "Sosyal Kanallar"}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {socialLinks.slice(0, 6).map((link, idx) => (
                    <a
                      key={idx}
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
                    >
                      {new URL(link).hostname.replace("www.", "")} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === "products" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <input
              type="search"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder={lang === "en" ? "Filter products by title..." : "Ürün adı ara..."}
              className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <span className="text-xs font-bold text-slate-500">
              {filteredProducts.length} {lang === "en" ? "products" : "ürün"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((p) => {
              const discountPct =
                p.compareAtPrice && p.price && p.compareAtPrice > p.price
                  ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)
                  : null;
              return (
                <Card key={p.id} className="flex flex-col justify-between p-4">
                  <div>
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="h-40 w-full rounded-xl bg-slate-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-40 w-full items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-400">
                        No Image
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.isBestSeller && (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-800">
                          ★ Best Seller
                        </span>
                      )}
                      {discountPct && (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-black text-slate-900">{p.title}</h3>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                    <div>
                      <span className="font-black text-slate-900">
                        {p.price !== null ? `${p.price} ${p.currency || store.currency || "USD"}` : "—"}
                      </span>
                      {p.compareAtPrice && p.compareAtPrice > (p.price ?? 0) && (
                        <span className="ml-1.5 text-slate-400 line-through">{p.compareAtPrice}</span>
                      )}
                    </div>
                    {p.productUrl && (
                      <a href={p.productUrl} target="_blank" rel="noreferrer" className="font-bold text-indigo-600 hover:underline">
                        Open ↗
                      </a>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "ads" && (
        <div className="space-y-6">
          {store.landers.length > 0 && (
            <Card>
              <h2 className="text-base font-black">{lang === "en" ? "Linked Landing Funnels" : "Bağlı Açılış Hunileri"}</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {store.landers.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="min-w-0">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">{l.pageType}</span>
                      <div className="mt-1 truncate font-bold text-slate-900">{l.title || l.url}</div>
                    </div>
                    <Link href={`/dashboard/landers?q=${encodeURIComponent(store.domain)}`} className="shrink-0 font-black text-indigo-600">
                      {l.activeAdsCount} ads →
                    </Link>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {store.ads.map((ad) => (
              <Card key={ad.id} className="space-y-3">
                {ad.creative && (
                  <AdCreativeMedia creative={ad.creative} adLibraryUrl={ad.productUrl} externalAdId={ad.externalAdId} source={ad.source} className="h-44 w-full rounded-xl object-cover" />
                )}
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">{ad.source}</span>
                  <span className="text-emerald-700">{ad.daysRunning ?? 0}d running</span>
                </div>
                <h3 className="line-clamp-2 text-sm font-black text-slate-900">{ad.headline || ad.brandName}</h3>
                {ad.primaryText && <p className="line-clamp-3 text-xs text-slate-600">{ad.primaryText}</p>}
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === "tech" && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <h2 className="text-base font-black">{lang === "en" ? "Installed Apps & Pixels" : "Yüklü Uygulama & Pikseller"}</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {store.pixels.map((p) => (
                <span key={p.id} className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-black text-indigo-700">
                  Pixel: {p.type}
                </span>
              ))}
              {store.apps.map((a) => (
                <span key={a.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800">
                  {a.name} {a.category ? `(${a.category})` : ""}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-black">{lang === "en" ? "Similar Competitor Stores" : "Benzer Rakip Mağazalar"}</h2>
            <div className="mt-4 space-y-2.5">
              {store.similarStores.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {lang === "en" ? "No similar store matches calculated yet." : "Henüz benzer mağaza eşleşmesi yok."}
                </p>
              ) : (
                store.similarStores.map((sim) => (
                  <Link
                    key={sim.id}
                    href={`/dashboard/stores/${sim.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs hover:bg-slate-50"
                  >
                    <div>
                      <div className="font-black text-slate-900">{sim.name}</div>
                      <div className="text-slate-500">{sim.domain}</div>
                    </div>
                    <div className="text-right font-black text-indigo-700">
                      {sim.estRevenue30dMax ? formatMoney(sim.estRevenue30dMax, currency, { compact: true }) : "—"}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
