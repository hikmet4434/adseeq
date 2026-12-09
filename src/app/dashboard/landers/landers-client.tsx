"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AD_COUNTRIES } from "@/lib/countries";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type SnapshotItem = {
  id: string;
  capturedAt: string;
  title: string | null;
  headlineHash: string | null;
  priceSummary: string | null;
  offerSummary: string | null;
  diffSummary: string | null;
};

export type LanderItem = {
  id: string;
  url: string;
  domain: string;
  title: string | null;
  pageType: string;
  niche: string | null;
  countries: string[];
  activeAdsCount: number;
  adsGrowthPct: number;
  daysRunningMax: number;
  estStoreRevenueMax: number | null;
  headings: string[];
  ctas: string[];
  prices: string[];
  offers: string[];
  trustSignals: string[];
  excerpt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  isSaved: boolean;
  store: {
    id: string;
    name: string;
    domain: string;
    estRevenue30dMax: number | null;
  } | null;
  snapshots: SnapshotItem[];
};

const PAGE_TYPE_TABS = ["ALL", "ADVERTORIAL", "LISTICLE", "QUIZ", "VSL", "PRODUCT_PAGE", "COLLECTION"] as const;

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

const PAGE_TYPE_LABELS: Record<string, { en: string; tr: string; badge: string }> = {
  ALL: { en: "All Funnels", tr: "Tüm Huniler", badge: "bg-slate-100 text-slate-700" },
  ADVERTORIAL: { en: "Advertorial", tr: "Advertorial", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  LISTICLE: { en: "Listicle", tr: "Liste Makalesi", badge: "bg-sky-50 text-sky-800 border-sky-200" },
  QUIZ: { en: "Quiz Funnel", tr: "Quiz Hunisi", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  VSL: { en: "VSL Page", tr: "VSL Sayfası", badge: "bg-rose-50 text-rose-800 border-rose-200" },
  PRODUCT_PAGE: { en: "Product Page", tr: "Ürün Sayfası", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  COLLECTION: { en: "Collection", tr: "Koleksiyon", badge: "bg-teal-50 text-teal-800 border-teal-200" },
  OTHER: { en: "Other", tr: "Diğer", badge: "bg-slate-100 text-slate-700 border-slate-200" },
};

export function LandersClient({
  q,
  pageType,
  niche,
  country,
  minAds,
  sort,
  savedOnly,
  totalCount,
  savedCount,
  landers: initialLanders,
}: {
  q: string;
  pageType: string;
  niche: string;
  country: string;
  minAds: number;
  sort: string;
  savedOnly: boolean;
  totalCount: number;
  savedCount: number;
  landers: LanderItem[];
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const router = useRouter();

  const [landers, setLanders] = useState<LanderItem[]>(initialLanders);
  const [modalLander, setModalLander] = useState<LanderItem | null>(null);
  const [scanUrl, setScanUrl] = useState("");
  const [scanNiche, setScanNiche] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [briefBusyId, setBriefBusyId] = useState<string | null>(null);

  function switchType(nextType: string) {
    const sp = new URLSearchParams(window.location.search);
    if (nextType === "ALL") sp.delete("pageType");
    else sp.set("pageType", nextType);
    router.push(`/dashboard/landers?${sp.toString()}`);
  }

  function normalizeLander(raw: any): LanderItem {
    return {
      id: raw.id,
      url: raw.url,
      domain: raw.domain,
      title: raw.title ?? null,
      pageType: raw.pageType ?? "OTHER",
      niche: raw.niche ?? null,
      countries: Array.isArray(raw.countries) ? raw.countries : [],
      activeAdsCount: Number(raw.activeAdsCount ?? 0),
      adsGrowthPct: Number(raw.adsGrowthPct ?? 0),
      daysRunningMax: Number(raw.daysRunningMax ?? 0),
      estStoreRevenueMax: raw.estStoreRevenueMax ?? null,
      headings: Array.isArray(raw.headings) ? raw.headings : [],
      ctas: Array.isArray(raw.ctas) ? raw.ctas : [],
      prices: Array.isArray(raw.prices) ? raw.prices : [],
      offers: Array.isArray(raw.offers) ? raw.offers : [],
      trustSignals: Array.isArray(raw.trustSignals) ? raw.trustSignals : [],
      excerpt: raw.excerpt ?? null,
      firstSeenAt: raw.firstSeenAt ? new Date(raw.firstSeenAt).toISOString() : new Date().toISOString(),
      lastSeenAt: raw.lastSeenAt ? new Date(raw.lastSeenAt).toISOString() : new Date().toISOString(),
      isSaved: Boolean(raw.savedBy?.length),
      store: raw.store ?? null,
      snapshots: Array.isArray(raw.snapshots)
        ? raw.snapshots.map((s: any) => ({
            id: s.id,
            capturedAt: s.capturedAt ? new Date(s.capturedAt).toISOString() : new Date().toISOString(),
            title: s.title ?? null,
            headlineHash: s.headlineHash ?? null,
            priceSummary: s.priceSummary ?? null,
            offerSummary: s.offerSummary ?? null,
            diffSummary: s.diffSummary ?? null,
          }))
        : [],
    };
  }

  async function handleScanSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!scanUrl.trim() || scanning) return;
    setScanning(true);
    setScanError(null);
    setScanNotice(null);
    try {
      const res = await fetch("/api/landers/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: scanUrl.trim(), niche: scanNiche.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        setScanError(
          json.error === "UNSAFE_URL"
            ? lang === "en"
              ? "Please enter a valid public https:// URL."
              : "Lütfen geçerli bir herkese açık https:// adresi girin."
            : lang === "en"
            ? "Could not reach or parse that landing page."
            : "Bu açılış sayfasına ulaşılamadı veya ayrıştırılamadı."
        );
        return;
      }
      if (json.data) {
        const nextItem = normalizeLander(json.data);
        setLanders((prev) => [nextItem, ...prev.filter((item) => item.id !== nextItem.id)]);
        setModalLander(nextItem);
        setScanNotice(
          lang === "en"
            ? `Snapshot captured (${nextItem.pageType}) — ${nextItem.snapshots[0]?.diffSummary || "Baseline stored"}`
            : `Anlık görüntü alındı (${nextItem.pageType}) — ${nextItem.snapshots[0]?.diffSummary || "Temel kayıt oluşturuldu"}`
        );
        form.reset();
        setScanUrl("");
      }
    } catch {
      setScanError(lang === "en" ? "Network error while scanning URL." : "URL taranırken ağ hatası oluştu.");
    } finally {
      setScanning(false);
    }
  }

  async function rescanExisting(lander: LanderItem) {
    setScanning(true);
    setScanError(null);
    try {
      const res = await fetch("/api/landers/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: lander.url, niche: lander.niche || undefined }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        const updated = normalizeLander({ ...json.data, savedBy: lander.isSaved ? [{ id: "keep" }] : [] });
        setLanders((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setModalLander(updated);
      }
    } finally {
      setScanning(false);
    }
  }

  async function toggleSave(lander: LanderItem) {
    setSavingId(lander.id);
    const nextSaved = !lander.isSaved;
    setLanders((prev) => prev.map((item) => (item.id === lander.id ? { ...item, isSaved: nextSaved } : item)));
    if (modalLander?.id === lander.id) {
      setModalLander((prev) => (prev ? { ...prev, isSaved: nextSaved } : prev));
    }
    try {
      await fetch(`/api/landers/${lander.id}/save`, {
        method: nextSaved ? "POST" : "DELETE",
      });
    } finally {
      setSavingId(null);
    }
  }

  async function createBriefFromLander(lander: LanderItem) {
    setBriefBusyId(lander.id);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: lander.title ? `${lander.title.slice(0, 80)} — Funnel Brief` : `${lander.domain} Brief`,
          brandName: lander.store?.name || lander.domain,
          productUrl: lander.url,
          headline: lander.headings[0] || lander.title || undefined,
          primaryText: [lander.excerpt, lander.offers.join(" · "), lander.ctas.join(" · ")].filter(Boolean).join("\n"),
          format: "UGC_VIDEO",
          targetMarket: lander.countries[0] || "US",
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🧭 {lang === "en" ? "Funnel & Lander Intelligence" : "Huni & Açılış Sayfası İstihbaratı"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Winning Landers Explorer" : "Kazanan Açılış Sayfaları (Landers)"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Discover advertorials, listicles, quizzes, VSLs and track live headline/price snapshot changes."
              : "Advertorial, liste, quiz, VSL ve yüksek dönüşümlü ürün sayfalarını keşfedin; canlı başlık ve fiyat değişimlerini takip edin."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
            {totalCount} {lang === "en" ? "Indexed Funnels" : "Kayıtlı Huni"}
          </div>
          <Link
            href={savedOnly ? "/dashboard/landers" : "/dashboard/landers?saved=1"}
            className={`rounded-xl border px-3.5 py-2 transition ${
              savedOnly
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            ★ {savedCount} {lang === "en" ? "Saved Landers" : "Kayıtlı Huni"}
          </Link>
        </div>
      </div>

      {/* Live Funnel Scanner */}
      <Card>
        <form onSubmit={handleScanSubmit} className="grid gap-3 md:grid-cols-[1fr_200px_auto]">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
              {lang === "en" ? "Live Funnel / Lander URL Scanner" : "Canlı Huni / Açılış Sayfası Tarayıcı"}
            </label>
            <input
              type="url"
              required
              value={scanUrl}
              onChange={(e) => setScanUrl(e.target.value)}
              placeholder="https://example.com/pages/advertorial-guide"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
              {lang === "en" ? "Niche (optional)" : "Niş (opsiyonel)"}
            </label>
            <input
              type="text"
              value={scanNiche}
              onChange={(e) => setScanNiche(e.target.value)}
              placeholder={lang === "en" ? "e.g. Skincare, Pet..." : "ör. Cilt Bakımı, Evcil..."}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={scanning}
              className="w-full rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {scanning
                ? lang === "en"
                  ? "Scanning Funnel..."
                  : "Sayfa Taranıyor..."
                : lang === "en"
                ? "Capture & Classify"
                : "Tara & Sınıflandır"}
            </button>
          </div>
        </form>
        {scanError && <p className="mt-2 text-xs font-bold text-rose-600">{scanError}</p>}
        {scanNotice && <p className="mt-2 text-xs font-bold text-emerald-700">✓ {scanNotice}</p>}
      </Card>

      {/* Page Type Pills */}
      <div className="flex flex-wrap gap-2">
        {PAGE_TYPE_TABS.map((tab) => {
          const active = pageType === tab;
          const meta = PAGE_TYPE_LABELS[tab] || PAGE_TYPE_LABELS.OTHER;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => switchType(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                active
                  ? "bg-slate-950 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {lang === "en" ? meta.en : meta.tr}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <Card>
        <form method="GET" action="/dashboard/landers" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {pageType !== "ALL" && <input type="hidden" name="pageType" value={pageType} />}
          {savedOnly && <input type="hidden" name="saved" value="1" />}
          <input
            name="q"
            defaultValue={q}
            placeholder={lang === "en" ? "Search domain, headline, copy..." : "Domain, başlık, metin ara..."}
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
            name="minAds"
            defaultValue={String(minAds)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            <option value="0">{lang === "en" ? "Any active ads" : "Tüm reklam sayıları"}</option>
            <option value="5">5+ {lang === "en" ? "active ads" : "aktif reklam"}</option>
            <option value="10">10+ {lang === "en" ? "active ads" : "aktif reklam"}</option>
            <option value="25">25+ {lang === "en" ? "active ads" : "aktif reklam"}</option>
            <option value="50">50+ {lang === "en" ? "active ads" : "aktif reklam"}</option>
          </select>
          <div className="flex gap-2">
            <select
              name="sort"
              defaultValue={sort}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="ads_desc">{lang === "en" ? "Most Active Ads" : "En Çok Reklam"}</option>
              <option value="growth_desc">{lang === "en" ? "Fastest Growth %" : "En Hızlı Büyüme %"}</option>
              <option value="longest">{lang === "en" ? "Longest Running" : "En Uzun Süreli"}</option>
              <option value="newest">{lang === "en" ? "Recently Captured" : "En Yeni"}</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-black text-white hover:bg-indigo-700"
            >
              {lang === "en" ? "Apply" : "Filtrele"}
            </button>
          </div>
        </form>
      </Card>

      {/* Landers Grid */}
      {landers.length === 0 ? (
        <Card>
          <div className="py-12 text-center">
            <p className="text-base font-bold text-slate-700">
              {lang === "en" ? "No landing pages match these filters." : "Bu filtrelere uyan açılış sayfası bulunamadı."}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {lang === "en"
                ? "Try clearing filters or paste any competitor funnel URL into the scanner above."
                : "Filtreleri temizleyin veya yukarıdaki tarayıcıya rakip huni URL'sini yapıştırın."}
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {landers.map((lander) => {
            const typeMeta = PAGE_TYPE_LABELS[lander.pageType] || PAGE_TYPE_LABELS.OTHER;
            const estRev = lander.store?.estRevenue30dMax ?? lander.estStoreRevenueMax;
            const latestDiff = lander.snapshots[0]?.diffSummary;
            return (
              <Card key={lander.id} className="flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-black ${typeMeta.badge}`}>
                          {lang === "en" ? typeMeta.en : typeMeta.tr}
                        </span>
                        {lander.niche && (
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                            {lander.niche}
                          </span>
                        )}
                        {lander.adsGrowthPct > 0 && (
                          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">
                            +{lander.adsGrowthPct}%
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 line-clamp-2 text-base font-black text-slate-900">
                        {lander.title || lander.domain}
                      </h2>
                      <p className="truncate text-xs font-semibold text-indigo-600">{lander.domain}</p>
                    </div>
                    <button
                      type="button"
                      disabled={savingId === lander.id}
                      onClick={() => toggleSave(lander)}
                      className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-black transition ${
                        lander.isSaved
                          ? "border-amber-300 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      }`}
                      title={lang === "en" ? "Save Lander" : "Huniyi Kaydet"}
                    >
                      {lander.isSaved ? "★" : "☆"}
                    </button>
                  </div>

                  {lander.excerpt && (
                    <p className="line-clamp-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                      {lander.excerpt}
                    </p>
                  )}

                  {/* KPIs */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 p-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "Active Ads" : "Aktif Reklam"}
                      </div>
                      <div className="mt-0.5 text-sm font-black">{lander.activeAdsCount}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "Days Live" : "Yayında"}
                      </div>
                      <div className="mt-0.5 text-sm font-black">{lander.daysRunningMax}d</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        {lang === "en" ? "Store Rev" : "Mağaza Gelir"}
                      </div>
                      <div className="mt-0.5 text-sm font-black">
                        {estRev ? formatMoney(estRev, currency, { compact: true }) : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Offers & CTAs preview */}
                  {(lander.offers.length > 0 || lander.prices.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {lander.offers.slice(0, 2).map((offer, idx) => (
                        <span key={idx} className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          🎁 {offer}
                        </span>
                      ))}
                      {lander.prices.slice(0, 2).map((price, idx) => (
                        <span key={idx} className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {price}
                        </span>
                      ))}
                    </div>
                  )}

                  {latestDiff && (
                    <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500">
                      <span className="font-bold text-slate-700">
                        {lang === "en" ? "Latest snapshot:" : "Son değişim:"}
                      </span>{" "}
                      {latestDiff}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setModalLander(lander)}
                    className="flex-1 rounded-xl bg-slate-950 px-3 py-2 text-xs font-black text-white hover:bg-slate-800"
                  >
                    {lang === "en" ? "Inspect Funnel" : "Huniyi İncele"}
                  </button>
                  <button
                    type="button"
                    disabled={briefBusyId === lander.id}
                    onClick={() => createBriefFromLander(lander)}
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    {briefBusyId === lander.id ? "..." : lang === "en" ? "🎬 Brief" : "🎬 Brifing"}
                  </button>
                  <Link
                    href={`/dashboard/xray?url=${encodeURIComponent(lander.url)}`}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    X-Ray
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {modalLander && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setModalLander(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-black text-indigo-700">
                    {modalLander.pageType}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{modalLander.domain}</span>
                  {modalLander.countries.slice(0, 6).map((c) => (
                    <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-600">
                      {c}
                    </span>
                  ))}
                </div>
                <h2 className="mt-2 text-xl font-black text-slate-900">{modalLander.title || modalLander.domain}</h2>
                <a
                  href={modalLander.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block break-all text-xs font-semibold text-indigo-600 hover:underline"
                >
                  {modalLander.url} ↗
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => rescanExisting(modalLander)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
                >
                  {scanning ? "..." : lang === "en" ? "↻ Re-capture Snapshot" : "↻ Yeniden Tara"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalLander(null)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-200"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              {/* Left: Extracted Funnel Anatomy */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {lang === "en" ? "Extracted Headings" : "Çıkarılan Başlıklar"}
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {modalLander.headings.length === 0 ? (
                      <li className="text-xs text-slate-400">—</li>
                    ) : (
                      modalLander.headings.map((h, i) => (
                        <li key={i} className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                          {h}
                        </li>
                      ))
                    )}
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {lang === "en" ? "CTAs Detected" : "Tespit Edilen CTA"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {modalLander.ctas.length === 0 ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        modalLander.ctas.map((c, i) => (
                          <span key={i} className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                            {c}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {lang === "en" ? "Prices & Offers" : "Fiyat & Teklifler"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[...modalLander.prices, ...modalLander.offers].length === 0 ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        [...modalLander.prices, ...modalLander.offers].map((p, i) => (
                          <span key={i} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            {p}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {modalLander.trustSignals.length > 0 && (
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      {lang === "en" ? "Trust Signals" : "Güven Sinyalleri"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {modalLander.trustSignals.map((sig, i) => (
                        <span key={i} className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                          ✓ {sig}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Snapshot Diff Timeline */}
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Live Snapshot Diff History" : "Canlı Değişim Geçmişi (Snapshot Diff)"}
                </h3>
                <div className="space-y-2.5">
                  {modalLander.snapshots.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                      {lang === "en"
                        ? "No snapshots recorded yet. Click Re-capture Snapshot to track live changes."
                        : "Henüz anlık görüntü alınmadı. Canlı değişiklikleri izlemek için Yeniden Tara'ya tıklayın."}
                    </p>
                  ) : (
                    modalLander.snapshots.map((snap) => (
                      <div key={snap.id} className="rounded-2xl border border-slate-200 p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-slate-900">
                            {snap.diffSummary || (lang === "en" ? "Snapshot captured" : "Anlık görüntü alındı")}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(snap.capturedAt).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                          </span>
                        </div>
                        {snap.title && <p className="mt-1 font-semibold text-slate-700">{snap.title}</p>}
                        {(snap.priceSummary || snap.offerSummary) && (
                          <p className="mt-1 text-slate-500">
                            {[snap.priceSummary, snap.offerSummary].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    disabled={briefBusyId === modalLander.id}
                    onClick={() => createBriefFromLander(modalLander)}
                    className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-black text-white hover:bg-indigo-700"
                  >
                    🎬 {lang === "en" ? "Generate Creative Brief" : "Kreatif Brifing Üret"}
                  </button>
                  {modalLander.store && (
                    <Link
                      href={`/dashboard/stores/${modalLander.store.id}`}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-50"
                    >
                      🏬 {modalLander.store.name}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
