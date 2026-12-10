"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import { ApifyEmptySearch } from "@/components/ads/apify-empty-search";
import { AD_COUNTRIES } from "@/lib/countries";
import { useT } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

const PLATFORMS = ["ALL", "META", "TIKTOK", "PINTEREST", "GOOGLE", "FACEBOOK_POST"] as const;

const QUICK_PRESETS = [
  { label: "Week's biggest", params: "status=ACTIVE&sort=longest&minDays=14" },
  { label: "US winners", params: "status=ACTIVE&country=US&minDays=21&sort=longest" },
  { label: "European winners", params: "status=ACTIVE&country=DE&minDays=14&sort=rank" },
  { label: "Dropship Ads", params: "status=ACTIVE&mediaType=VIDEO&sort=longest" },
  { label: "Supplements", params: "status=ACTIVE&niche=Supplements" },
  { label: "Beauty & Skincare", params: "status=ACTIVE&niche=Beauty" },
  { label: "High Spend €1k+", params: "status=ACTIVE&minSpend=1000&sort=spend" }
];

export function AdsClient({
  plan,
  isPaid,
  q,
  exclude,
  scope,
  source,
  niche,
  mediaType,
  country,
  status,
  matchMode,
  minDays,
  minSpend,
  language,
  sort,
  ads: initialAds,
  presets: initialPresets,
  folders,
  apifyPlanLimit,
}: {
  plan: any;
  isPaid: boolean;
  q: string | undefined;
  exclude: string | undefined;
  scope: string;
  source: string;
  niche: string | undefined;
  mediaType: string | undefined;
  country: string | undefined;
  status: string;
  matchMode: string;
  minDays: number;
  minSpend: number;
  language: string | undefined;
  sort: string;
  ads: any[];
  presets: Array<{ id: string; name: string; filters: Record<string, string> }>;
  folders: Array<{ id: string; name: string }>;
  apifyPlanLimit: number;
}) {
  const t = useT();
  const [lang] = useLang();
  const router = useRouter();
  const [currency] = useCurrency();
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialAds.map((a) => [a.id, Boolean(a.isSaved)]))
  );
  const [presets, setPresets] = useState(initialPresets);
  const [presetName, setPresetName] = useState("");
  const [savingPreset, setSavingPreset] = useState(false);
  const [modalAd, setModalAd] = useState<any | null>(null);
  const [modalTab, setModalTab] = useState<"overview" | "brand" | "countries" | "ai">("overview");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [briefBusyId, setBriefBusyId] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setSavedMap(Object.fromEntries(initialAds.map((a) => [a.id, Boolean(a.isSaved)])));
  }, [initialAds]);

  function switchPlatform(nextSource: string) {
    const sp = new URLSearchParams(window.location.search);
    if (nextSource === "ALL") sp.delete("source");
    else sp.set("source", nextSource);
    router.push(`/dashboard/ads?${sp.toString()}`);
  }

  async function toggleSave(adId: string) {
    const currentlySaved = Boolean(savedMap[adId]);
    setActionError(null);
    setSavedMap((prev) => ({ ...prev, [adId]: !currentlySaved }));
    try {
      const res = currentlySaved
        ? await fetch(`/api/ads/${adId}/save`, { method: "DELETE" })
        : await fetch("/api/saved-ads", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ adId, folderId: selectedFolder || null }),
          });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        setSavedMap((prev) => ({ ...prev, [adId]: currentlySaved }));
        setActionError(payload?.error || (lang === "tr" ? "Reklam kaydedilemedi" : "Could not update saved ad"));
      }
    } catch {
      setSavedMap((prev) => ({ ...prev, [adId]: currentlySaved }));
      setActionError(lang === "tr" ? "Bağlantı hatası" : "Network error while saving ad");
    }
  }

  async function saveCurrentPreset() {
    if (!presetName.trim()) return;
    setSavingPreset(true);
    try {
      const filters: Record<string, string> = {};
      if (q) filters.q = q;
      if (source && source !== "ALL") filters.source = source;
      if (country && country !== "ALL") filters.country = country;
      if (mediaType) filters.mediaType = mediaType;
      if (niche) filters.niche = niche;
      if (status) filters.status = status;
      if (minDays) filters.minDays = String(minDays);
      if (minSpend) filters.minSpend = String(minSpend);
      if (sort) filters.sort = sort;

      const res = await fetch("/api/filter-presets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ module: "ads", name: presetName.trim(), filters })
      });
      const data = await res.json();
      if (res.ok && data.data) {
        setPresets((prev) => [data.data, ...prev.filter((p) => p.id !== data.data.id)]);
        setPresetName("");
      }
    } finally {
      setSavingPreset(false);
    }
  }

  async function deletePreset(id: string) {
    await fetch(`/api/filter-presets/${id}`, { method: "DELETE" });
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }

  function applyPreset(filters: Record<string, string>) {
    const sp = new URLSearchParams(filters);
    router.push(`/dashboard/ads?${sp.toString()}`);
  }

  function copyAdText(ad: any) {
    const text = [ad.headline, ad.primaryText].filter(Boolean).join("\n\n");
    navigator.clipboard?.writeText(text).then(() => setCopiedId(ad.id)).catch(() => undefined);
  }

  async function createBriefFromAd(ad: any) {
    setBriefBusyId(ad.id);
    setActionError(null);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceAdId: ad.id,
          title: ad.headline || ad.brandPage?.name || "Ad Brief",
          brandName: ad.brandPage?.name,
          productUrl: ad.landingUrl,
          headline: ad.headline,
          primaryText: ad.primaryText,
          targetMarket: ad.countries?.[0] || "US"
        })
      });
      if (res.ok) {
        router.push("/dashboard/briefs");
      } else {
        const payload = await res.json().catch(() => null);
        setActionError(payload?.error || (lang === "tr" ? "Brief oluşturulamadı" : "Failed to generate brief"));
      }
    } catch {
      setActionError(lang === "tr" ? "Brief oluşturulurken bağlantı hatası" : "Network error generating brief");
    } finally {
      setBriefBusyId(null);
    }
  }

  const exportUrl = `/api/ads/export?${new URLSearchParams({
    ...(q ? { q } : {}),
    ...(exclude ? { exclude } : {}),
    ...(source !== "ALL" ? { source } : {}),
    ...(country && country !== "ALL" ? { country } : {}),
    ...(mediaType ? { mediaType } : {}),
    ...(niche ? { niche } : {}),
    ...(minDays ? { minDays: String(minDays) } : {}),
    ...(minSpend ? { minSpend: String(minSpend) } : {}),
    ...(language ? { language } : {}),
    ...(status !== "ALL" ? { status } : {})
  }).toString()}`;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">{t("nav.adsLibrary")}</h1>
          <p className="mt-1 text-sm text-slate-500">{t("ads.description")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {folders.length > 0 && (
            <select
              value={selectedFolder}
              onChange={(e) => setSelectedFolder(e.target.value)}
              aria-label={t("savedAds.folders")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            >
              <option value="">{t("savedAds.allAds")}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          )}
          {isPaid ? (
            <a href={exportUrl} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50">
              ⬇ {t("ads.exportCsv")}
            </a>
          ) : (
            <Link href="/pricing" className="rounded-xl bg-violet-700 px-4 py-2 text-xs font-black text-white">
              {t("nav.upgrade")} ({plan?.name})
            </Link>
          )}
        </div>
      </div>

      {actionError && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="rounded-lg px-2 py-1 text-rose-700 hover:bg-rose-100">
            ✕
          </button>
        </div>
      )}

      {/* Platform Tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {PLATFORMS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => switchPlatform(p)}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              source === p
                ? "bg-slate-950 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {t(`ads.platform.${p}`)}
          </button>
        ))}
      </div>

      {/* Search & Advanced Filters Form */}
      <form className="mb-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-soft">
        <input type="hidden" name="source" value={source} />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_140px_190px_160px_120px]">
          <input
            name="q"
            defaultValue={q}
            placeholder={t("ads.searchPlaceholder")}
            className="rounded-2xl border border-slate-200 px-4 py-3 text-sm"
          />
          <select name="scope" defaultValue={scope} className="rounded-2xl border border-slate-200 px-3 py-3 text-sm">
            <option value="all">Scope: All</option>
            <option value="brand">Brand Name</option>
            <option value="headline">Headline</option>
            <option value="copy">Ad Copy</option>
            <option value="domain">Store URL</option>
          </select>
          <select name="country" defaultValue={country || "ALL"} aria-label={t("ads.country")} className="rounded-2xl border border-slate-200 px-3 py-3 text-sm">
            {AD_COUNTRIES.map(([code, label]) => <option key={code} value={code}>{code === "ALL" && lang === "en" ? "All Countries" : label}</option>)}
          </select>
          <select name="mediaType" defaultValue={mediaType || ""} className="rounded-2xl border border-slate-200 px-3 py-3 text-sm">
            <option value="">{t("ads.allMedia")}</option>
            <option value="VIDEO">VIDEO</option>
            <option value="IMAGE">IMAGE</option>
            <option value="CAROUSEL">CAROUSEL</option>
          </select>
          <button className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">{t("ads.search")}</button>
        </div>

        <details
          className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
          open={Boolean(niche || minDays || minSpend || exclude || language || status !== "ACTIVE" || matchMode !== "ALL_WORDS" || sort !== "relevance")}
        >
          <summary className="cursor-pointer select-none text-sm font-black text-slate-700">
            {t("ads.advancedSearch")}
          </summary>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <input name="exclude" defaultValue={exclude} placeholder="Exclude word..." className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
            <select name="matchMode" defaultValue={matchMode} aria-label={t("ads.matchMode")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="ALL_WORDS">{t("ads.allWords")}</option>
              <option value="EXACT_PHRASE">{t("ads.exactPhrase")}</option>
            </select>
            <select name="status" defaultValue={status} aria-label={t("ads.adStatus")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="ACTIVE">{t("ads.activeAds")}</option>
              <option value="INACTIVE">{t("ads.inactiveAds")}</option>
              <option value="ALL">{t("ads.allStatuses")}</option>
            </select>
            <select name="minDays" defaultValue={String(minDays)} aria-label={t("ads.minRunTime")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="0">{t("ads.allDurations")}</option>
              <option value="7">{t("ads.minDays", { days: 7 })}</option>
              <option value="14">{t("ads.minDays", { days: 14 })}</option>
              <option value="30">{t("ads.minDays", { days: 30 })}</option>
              <option value="90">{t("ads.minDays", { days: 90 })}</option>
            </select>
            <select name="minSpend" defaultValue={String(minSpend)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="0">{t("ads.minSpend")}: All</option>
              <option value="500">{t("ads.minSpend")}: €500+</option>
              <option value="1000">{t("ads.minSpend")}: €1,000+</option>
              <option value="5000">{t("ads.minSpend")}: €5,000+</option>
            </select>
            <select name="niche" defaultValue={niche || ""} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="">{t("ads.allNiches")}</option>
              <option>Pets</option>
              <option>Beauty</option>
              <option>Supplements</option>
              <option>Household</option>
            </select>
            <select name="language" defaultValue={language || ""} aria-label={t("ads.language")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="">{t("ads.allLanguages")}</option>
              <option value="en">{t("ads.english")}</option>
              <option value="tr">{t("ads.turkish")}</option>
              <option value="de">{t("ads.german")}</option>
              <option value="fr">{t("ads.french")}</option>
              <option value="es">{t("ads.spanish")}</option>
            </select>
            <select name="sort" defaultValue={sort} aria-label={t("ads.sortBy")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="relevance">{t("ads.mostRelevant")}</option>
              <option value="newest">{t("ads.newest")}</option>
              <option value="longest">{t("ads.longestRunning")}</option>
              <option value="spend">Highest Spend</option>
              <option value="rank">Best Ad Rank</option>
            </select>
          </div>
        </details>
      </form>

      {/* Clickable Quick Presets + Save Custom Preset */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => router.push(`/dashboard/ads?${preset.params}`)}
              className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800 transition hover:bg-violet-100"
            >
              ⚡ {preset.label}
            </button>
          ))}
          {presets.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold">
              <button type="button" onClick={() => applyPreset(p.filters)} className="hover:text-violet-700">
                ★ {p.name}
              </button>
              <button type="button" onClick={() => deletePreset(p.id)} className="ml-1 text-slate-400 hover:text-rose-600" aria-label="Delete preset">
                ×
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder={t("ads.presetName")}
            className="w-36 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={savingPreset || !presetName.trim()}
            onClick={saveCurrentPreset}
            className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
          >
            + {t("ads.savePreset")}
          </button>
        </div>
      </div>

      {/* Results Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {q && (
          <ApifyEmptySearch
            query={q}
            country={country || "ALL"}
            mediaType={(mediaType === "CAROUSEL" ? "ALL" : mediaType || "ALL") as any}
            matchMode={matchMode as any}
            status={status as any}
            planLimit={apifyPlanLimit}
            existingCount={initialAds.length}
          />
        )}
        {initialAds.map((ad: any) => {
          const isSaved = Boolean(savedMap[ad.id]);
          return (
            <Card key={ad.id} className="relative flex flex-col justify-between overflow-hidden">
              {ad.isLocked && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-white/70 backdrop-blur-[2px]">
                  <Link href="/pricing" className="rounded-2xl bg-violet-700 px-5 py-3 font-black text-white">
                    {t("ads.unlockWinners")}
                  </Link>
                </div>
              )}
              <div className={ad.isLocked ? "locked-blur" : ""}>
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-black text-slate-700">
                    {ad.source}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-black text-emerald-700">
                    Top {Math.round(ad.rankPercentile || 0)}%
                  </span>
                </div>
                <AdCreativeMedia
                  creative={ad.creatives[0]}
                  adLibraryUrl={ad.productUrl}
                  externalAdId={ad.isLocked ? null : ad.externalAdId}
                  source={ad.source}
                  className="mb-4 h-44 w-full rounded-2xl object-cover"
                />
                <div className="font-black">{ad.headline || ad.brandPage?.name || "Ad"}</div>
                <div className="text-xs font-semibold text-slate-500">
                  {ad.brandPage?.name} · {ad.mediaType} · {ad.daysRunning ?? 0} {t("ads.days")}
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{ad.primaryText}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <b>{(ad.countries || []).slice(0, 3).join(", ") || "—"}</b>
                    <br />
                    {t("ads.country")}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <b>{formatMoney(ad.estimatedSpendMin, currency, { compact: true })}</b>
                    <br />
                    {t("ads.minSpend")}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <b>{ad.adScore}</b>
                    <br />
                    {t("ads.score")}
                  </div>
                </div>
              </div>

              {!ad.isLocked && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setModalAd(ad);
                      setModalTab("overview");
                    }}
                    className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-white hover:bg-slate-800"
                  >
                    {t("ads.details")}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSave(ad.id)}
                    className={`rounded-lg px-2.5 py-1.5 ${
                      isSaved ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {isSaved ? `★ ${t("ads.savedAd")}` : `☆ ${t("ads.saveAd")}`}
                  </button>
                  <button
                    type="button"
                    disabled={briefBusyId === ad.id}
                    onClick={() => createBriefFromAd(ad)}
                    className="rounded-lg bg-violet-100 px-2.5 py-1.5 text-violet-800 hover:bg-violet-200 disabled:opacity-50"
                  >
                    🎬 {briefBusyId === ad.id ? "..." : t("ads.createBrief")}
                  </button>
                  {ad.landingUrl && (
                    <Link
                      href={`/dashboard/xray?url=${encodeURIComponent(ad.landingUrl)}`}
                      className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-sky-800 hover:bg-sky-100"
                    >
                      🩻 {t("ads.xrayStore")}
                    </Link>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Ad Detail Modal */}
      {modalAd && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setModalAd(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-black">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{modalAd.source}</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                    {modalAd.status} · {modalAd.daysRunning ?? 0} {t("ads.days")}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-black">{modalAd.headline || modalAd.brandPage?.name}</h2>
                <p className="text-sm text-slate-500">{modalAd.brandPage?.name} · {modalAd.brandPage?.websiteDomain || "—"}</p>
              </div>
              <button type="button" onClick={() => setModalAd(null)} className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-600">
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              {(["overview", "brand", "countries", "ai"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setModalTab(tab)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-black ${
                    modalTab === tab ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab === "overview"
                    ? t("ads.overview")
                    : tab === "brand"
                    ? t("ads.brandInfo")
                    : tab === "countries"
                    ? t("ads.countriesReach")
                    : t("ads.aiSignals")}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-5 md:grid-cols-[260px_1fr]">
              <div>
                <AdCreativeMedia creative={modalAd.creatives[0]} adLibraryUrl={modalAd.productUrl} externalAdId={modalAd.isLocked ? null : modalAd.externalAdId} source={modalAd.source} autoLoad className="h-60 w-full rounded-2xl object-cover" />
                <div className="mt-3 flex flex-col gap-2 text-xs font-bold">
                  <button type="button" onClick={() => copyAdText(modalAd)} className="rounded-xl bg-slate-100 px-3 py-2 text-slate-800">
                    {copiedId === modalAd.id ? t("ads.copied") : t("ads.copyText")}
                  </button>
                  {modalAd.landingUrl && (
                    <a href={modalAd.landingUrl} target="_blank" rel="noreferrer" className="rounded-xl bg-slate-950 px-3 py-2 text-center text-white">
                      {t("semantic.openLanding")}
                    </a>
                  )}
                  <Link href={`/dashboard/similar?type=ad&id=${modalAd.id}`} className="rounded-xl bg-violet-50 px-3 py-2 text-center text-violet-800">
                    {t("semantic.findSimilar")}
                  </Link>
                </div>
              </div>

              <div>
                {modalTab === "overview" && (
                  <div className="space-y-4 text-sm">
                    <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-slate-700">
                      {modalAd.primaryText || "—"}
                    </p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <div className="text-slate-400">Est. Spend</div>
                        <div className="mt-1 font-black">
                          {formatMoney(modalAd.estimatedSpendMin, currency)} – {formatMoney(modalAd.estimatedSpendMax, currency)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <div className="text-slate-400">Est. Reach</div>
                        <div className="mt-1 font-black">
                          {(modalAd.estimatedReachMin || 0).toLocaleString()} – {(modalAd.estimatedReachMax || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {modalTab === "brand" && (
                  <div className="space-y-3 text-sm">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <div className="font-black">{modalAd.brandPage?.name || "—"}</div>
                      <div className="mt-1 text-slate-500">Domain: {modalAd.brandPage?.websiteDomain || "—"}</div>
                      <div className="mt-1 text-slate-500">FB Likes: {modalAd.brandPage?.fbLikes?.toLocaleString() || "—"} · IG Followers: {modalAd.brandPage?.igFollowers?.toLocaleString() || "—"}</div>
                    </div>
                    {modalAd.brandPage?.store?.id && (
                      <Link href={`/dashboard/stores/${modalAd.brandPage.store.id}`} className="inline-block rounded-xl bg-violet-700 px-4 py-2 text-xs font-black text-white">
                        {t("semantic.openStore")} →
                      </Link>
                    )}
                  </div>
                )}

                {modalTab === "countries" && (
                  <div className="flex flex-wrap gap-2">
                    {(modalAd.countries || []).map((c: string) => (
                      <span key={c} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black">{c}</span>
                    ))}
                  </div>
                )}

                {modalTab === "ai" && (
                  <div className="space-y-2">
                    {(modalAd.aiTags || []).length === 0 && <p className="text-sm text-slate-500">No AI tags yet — run Brief Studio or Winners AI Analysis.</p>}
                    {(modalAd.aiTags || []).map((tag: any) => (
                      <div key={tag.id} className="flex items-center justify-between rounded-xl bg-violet-50 p-3 text-xs">
                        <span className="font-black uppercase text-violet-700">{tag.type}</span>
                        <span className="font-semibold text-slate-800">{tag.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}