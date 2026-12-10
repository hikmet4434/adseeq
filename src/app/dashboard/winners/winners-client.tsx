"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import type { AD_COUNTRIES } from "@/lib/countries";
import type { WinnerTier } from "@/lib/winner-score";
import type { WinningAdAnalysis } from "@/lib/openai-analysis";
import { useLang } from "@/lib/use-lang";

type LandingInfo = {
  url: string;
  title: string | null;
  description: string | null;
  headings: string[];
  ctas: string[];
  prices: string[];
  offers: string[];
  trustSignals: string[];
  via: string;
};

function WinnerAnalysisPanel({ adId, canAnalyze, lang }: { adId: string; canAnalyze: boolean; lang: "tr" | "en" }) {
  const [open, setOpen] = useState(false);
  const [market, setMarket] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<WinningAdAnalysis | null>(null);
  const [landing, setLanding] = useState<LandingInfo | null>(null);
  const [landingError, setLandingError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/ads/${adId}/winner-analysis`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetMarket: market.trim() || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "AI_ANALYSIS_FAILED");
      setAnalysis(data.data.analysis);
      setLanding(data.data.landingPage || null);
      setLandingError(data.data.landingError || null);
    } catch (caught) {
      const code = caught instanceof Error ? caught.message : "AI_ANALYSIS_FAILED";
      const msgs: Record<string, { en: string; tr: string }> = {
        PLAN_REQUIRED: { en: "AI analysis requires a paid plan.", tr: "Yapay zekâ analizi ücretli planlarda açık." },
        API_CREDITS_EXCEEDED: { en: "Monthly API credit limit reached.", tr: "Aylık API kredi limitine ulaşıldı." },
        OPENAI_NOT_CONFIGURED: { en: "AI service not configured (OPENAI_API_KEY missing).", tr: "Yapay zekâ servisi henüz yapılandırılmamış (OPENAI_API_KEY eksik)." },
        OPENAI_TIMEOUT: { en: "AI request timed out. Please retry.", tr: "Yapay zekâ zamanında yanıt vermedi, tekrar deneyin." },
        RATE_LIMITED: { en: "Rate limited, please wait a moment.", tr: "Çok fazla istek gönderildi, biraz bekleyin." },
      };
      setError(msgs[code]?.[lang] || (lang === "en" ? `Analysis failed: ${code}` : `Analiz başarısız: ${code}`));
    } finally {
      setBusy(false);
    }
  }

  if (!canAnalyze) {
    return (
      <Link
        href="/pricing"
        className="mt-2 block rounded-xl bg-violet-700 px-3 py-2 text-center text-xs font-black text-white hover:bg-violet-800"
      >
        {lang === "en" ? "Why it wins + Variations + Landing Audit (Pro)" : "Neden kazandı + Varyasyon + Sayfa İncelemesi (Ücretli Plan)"}
      </Link>
    );
  }

  return (
    <div className="pt-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-black text-indigo-800 hover:bg-indigo-100"
      >
        {open
          ? lang === "en"
            ? "Hide AI Winner Analysis ▲"
            : "AI Kazanan Analizini Gizle ▲"
          : lang === "en"
          ? "Why It Wins + Variations + Landing Audit ▼"
          : "Neden Kazandı + Varyasyon + Sayfa İncelemesi ▼"}
      </button>

      {open && (
        <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
          {!analysis && (
            <div className="flex flex-wrap gap-2">
              <input
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                placeholder={lang === "en" ? "Target market (e.g. US, Germany, Turkey)" : "Hedef pazar (ör. Türkiye, Almanya)"}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={run}
                disabled={busy}
                className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-black text-white disabled:opacity-50"
              >
                {busy
                  ? lang === "en"
                    ? "Analyzing..."
                    : "Analiz ediliyor..."
                  : lang === "en"
                  ? "Run AI Analysis"
                  : "Analizi Başlat"}
              </button>
            </div>
          )}
          {error && <p className="font-bold text-rose-600">{error}</p>}

          {analysis && (
            <div className="space-y-3">
              <p className="font-bold text-slate-900">{analysis.verdict}</p>
              <div>
                <div className="mb-1 text-[10px] font-black uppercase tracking-wide text-slate-500">
                  {lang === "en" ? "Why it scales" : "Neden tutuyor"}
                </div>
                <ul className="list-disc space-y-0.5 pl-4 text-slate-700">
                  {analysis.whyItWins.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-2">
                  <div className="text-[10px] font-black text-slate-400">{lang === "en" ? "Hook" : "Kanca"}</div>
                  <div className="font-semibold text-slate-800">{analysis.hook}</div>
                </div>
                <div className="rounded-xl bg-white p-2">
                  <div className="text-[10px] font-black text-slate-400">{lang === "en" ? "Offer" : "Teklif"}</div>
                  <div className="font-semibold text-slate-800">{analysis.offer}</div>
                </div>
                <div className="rounded-xl bg-white p-2">
                  <div className="text-[10px] font-black text-slate-400">{lang === "en" ? "Audience" : "Kitle"}</div>
                  <div className="font-semibold text-slate-800">{analysis.audience}</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                  {lang === "en" ? "Testable Variations" : "Test Varyasyonları"}
                </div>
                {analysis.variations.map((v, i) => {
                  const text = `${v.headline}\n\n${v.primaryText}`;
                  return (
                    <div key={i} className="rounded-xl border border-indigo-100 bg-white p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-indigo-900">
                          {i + 1}. {v.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(text).catch(() => undefined);
                            setCopiedIdx(i);
                            setTimeout(() => setCopiedIdx(null), 1500);
                          }}
                          className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700"
                        >
                          {copiedIdx === i ? "✓" : lang === "en" ? "Copy" : "Kopyala"}
                        </button>
                      </div>
                      <div className="mt-1 font-bold text-slate-900">{v.headline}</div>
                      <p className="mt-0.5 whitespace-pre-line text-slate-600">{v.primaryText}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-2.5">
                <div className="mb-1 text-[10px] font-black uppercase tracking-wide text-sky-800">
                  {lang === "en" ? "Landing Page Review" : "Hedef Sayfa İncelemesi"}
                </div>
                {landing ? (
                  <div className="mb-1.5 space-y-0.5 text-[11px] text-slate-600">
                    <a href={landing.url} target="_blank" rel="noreferrer noopener" className="block truncate font-bold text-sky-800">
                      {landing.title || landing.url} ↗
                    </a>
                    {landing.offers.length > 0 && <div><b>{lang === "en" ? "Offers:" : "Teklifler:"}</b> {landing.offers.join(" · ")}</div>}
                  </div>
                ) : (
                  <p className="mb-1.5 text-[11px] text-slate-500">
                    {landingError
                      ? lang === "en"
                        ? `Could not fetch landing (${landingError})`
                        : `Hedef sayfa açılamadı (${landingError})`
                      : lang === "en"
                      ? "No landing page attached."
                      : "Hedef sayfa yok."}
                  </p>
                )}
                <p className="text-slate-800">{analysis.landingPageReview.summary}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function WinnersClient({
  q = "",
  country = "ALL",
  tier = "ALL",
  countries = [],
  rows = [],
  counts = { KAZANAN: 0, POTANSIYEL: 0, TEST: 0 },
  total = 0,
  canAnalyze = true,
  semanticEnabled = false,
}: {
  q?: string;
  country?: string;
  tier?: "ALL" | WinnerTier;
  countries?: typeof AD_COUNTRIES | readonly any[];
  rows?: Array<{
    id: string;
    brand: string | null;
    brandLogoUrl: string | null;
    headline: string | null;
    primaryText: string | null;
    landingUrl: string | null;
    adLibraryUrl: string | null;
    externalAdId: string | null;
    source: string;
    mediaType: string;
    status: string;
    daysRunning: number | null;
    countries: string[];
    creative: any;
    winner: { score: number; tier: WinnerTier; variantCount: number };
    isLocked: boolean;
  }>;
  counts?: Record<WinnerTier, number>;
  total?: number;
  canAnalyze?: boolean;
  semanticEnabled?: boolean;
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [briefBusyId, setBriefBusyId] = useState<string | null>(null);

  const tierTabs: Array<{ key: "ALL" | WinnerTier; en: string; tr: string; count: number }> = [
    { key: "ALL", en: "All", tr: "Tümü", count: total },
    { key: "KAZANAN", en: "Winner", tr: "Kazanan", count: counts.KAZANAN ?? 0 },
    { key: "POTANSIYEL", en: "Potential", tr: "Potansiyel", count: counts.POTANSIYEL ?? 0 },
    { key: "TEST", en: "Testing", tr: "Test", count: counts.TEST ?? 0 },
  ];

  async function createBrief(row: (typeof rows)[number]) {
    setBriefBusyId(row.id);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceAdId: row.id,
          brandName: row.brand || undefined,
          productUrl: row.landingUrl || undefined,
          headline: row.headline || undefined,
          primaryText: row.primaryText || undefined,
          format: row.mediaType === "CAROUSEL" ? "CAROUSEL" : row.mediaType === "IMAGE" ? "STATIC" : "UGC_VIDEO",
          targetMarket: row.countries[0] || "US",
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🏆 {lang === "en" ? "Algorithmic Winner Index" : "Algoritmik Kazananlar Endeksi"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Winning Ads Leaderboard" : "Kazanan Reklamlar"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? `${total.toLocaleString()} indexed creatives scored 0–100 by longevity, creative variations, active status & country reach.`
              : `${total.toLocaleString()} kayıt arasından yayın süresi, kreatif varyasyon ve aktif ölçeklemeye göre 0–100 skorlu kazananlar.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-black">
          {tierTabs.map((t) => {
            const sp = new URLSearchParams();
            if (q) sp.set("q", q);
            if (country && country !== "ALL") sp.set("country", country);
            if (t.key !== "ALL") sp.set("tier", t.key);
            return (
              <Link
                key={t.key}
                href={`/dashboard/winners?${sp.toString()}`}
                className={`rounded-xl px-3.5 py-2 transition ${
                  tier === t.key ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {lang === "en" ? t.en : t.tr} ({t.count})
              </Link>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <form method="GET" action="/dashboard/winners" className="grid gap-3 sm:grid-cols-3">
          <input
            name="q"
            defaultValue={q}
            placeholder={lang === "en" ? "Keyword, product, brand..." : "Anahtar kelime, ürün, marka..."}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="country"
            defaultValue={country}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            {(countries as readonly [string, string][]).map(([code, label]) => (
              <option key={code} value={code}>
                {lang === "en" && code === "ALL" ? "All Countries" : label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              name="tier"
              defaultValue={tier}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="ALL">{lang === "en" ? "All Tiers" : "Tüm Katmanlar"}</option>
              <option value="KAZANAN">{lang === "en" ? "Winner (75+)" : "Kazanan"}</option>
              <option value="POTANSIYEL">{lang === "en" ? "Potential (50+)" : "Potansiyel"}</option>
              <option value="TEST">{lang === "en" ? "Testing" : "Test"}</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white hover:bg-slate-800"
            >
              {lang === "en" ? "Filter" : "Filtrele"}
            </button>
          </div>
        </form>
      </Card>

      {!canAnalyze && (
        <Card className="border-amber-200 bg-amber-50">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-amber-900">
              {lang === "en"
                ? "Upgrade to unlock full landing URLs and ad copy beyond Rank #6."
                : "6. sıradan sonraki tüm reklam detayları ve açılış URL'leri için planınızı yükseltin."}
            </span>
            <Link href="/pricing" className="rounded-xl bg-slate-950 px-4 py-2 font-black text-white">
              {lang === "en" ? "Upgrade →" : "Yükselt →"}
            </Link>
          </div>
        </Card>
      )}

      {rows.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-slate-500">
            {lang === "en" ? "No winning creatives match these filters." : "Bu filtrelere uygun kazanan reklam yok."}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row, idx) => (
            <Card key={row.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                    #{idx + 1} · {lang === "en" ? "Score" : "Skor"} {row.winner.score}
                  </span>
                  <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-700">
                    {row.daysRunning ?? 0}d · {row.winner.variantCount}x vars
                  </span>
                </div>
                <AdCreativeMedia
                  creative={row.creative}
                  adLibraryUrl={row.adLibraryUrl}
                  externalAdId={row.externalAdId}
                  source={row.source}
                  className="h-44 w-full rounded-xl object-cover"
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-black text-slate-900">{row.brand || "Brand"}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {row.mediaType}
                  </span>
                </div>
                {row.headline && <h2 className="line-clamp-2 text-sm font-black">{row.headline}</h2>}
                {row.primaryText && <p className="line-clamp-3 text-xs text-slate-600">{row.primaryText}</p>}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={briefBusyId === row.id}
                    onClick={() => createBrief(row)}
                    className="flex-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {briefBusyId === row.id ? "..." : lang === "en" ? "🎬 Brief" : "🎬 Brifing"}
                  </button>
                  {row.landingUrl && !row.isLocked && (
                    <a
                      href={row.landingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Open ↗
                    </a>
                  )}
                  {semanticEnabled && (
                    <Link
                      href={`/dashboard/similar?type=ad&id=${row.id}`}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {lang === "en" ? "Similar" : "Benzeri"}
                    </Link>
                  )}
                </div>

                {!row.isLocked && <WinnerAnalysisPanel adId={row.id} canAnalyze={canAnalyze} lang={lang} />}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
