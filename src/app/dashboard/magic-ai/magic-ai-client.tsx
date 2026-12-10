"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { MagicAiRunner } from "@/components/magic-ai-runner";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import { AD_COUNTRIES } from "@/lib/countries";
import { useLang } from "@/lib/use-lang";
import type { SaturationMetrics } from "@/lib/saturation";
import type { VocReport } from "@/lib/voc-miner";

type SaturationPayload = {
  query: string;
  mode: string;
  metrics: SaturationMetrics;
  ads: Array<{
    id: string;
    headline: string | null;
    primaryText: string | null;
    status: string;
    daysRunning: number | null;
    mediaType: string;
    countries: string[];
    landingUrl: string | null;
    productUrl?: string | null;
    externalAdId?: string | null;
    source?: string | null;
    brandPage: { name: string; logoUrl: string | null } | null;
    creatives: Array<{ id: string; type: string; url: string; thumbnailUrl: string | null }>;
  }>;
};

type AnalysisItem = {
  id: string;
  query: string | null;
  provider: string;
  model: string;
  summary: string;
  insights: any;
  createdAt: string;
};

const TIER_STYLES: Record<string, string> = {
  UNTAPPED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RISING: "bg-sky-50 text-sky-700 border-sky-200",
  COMPETITIVE: "bg-amber-50 text-amber-800 border-amber-200",
  SATURATED: "bg-rose-50 text-rose-700 border-rose-200",
};

export function MagicAiClient({
  isPaid,
  initialTab,
  initialQuery,
  initialUrl,
  initialSaturation,
  analyses,
}: {
  isPaid: boolean;
  initialTab: "saturation" | "strategist" | "voc";
  initialQuery: string;
  initialUrl: string;
  initialSaturation: SaturationPayload;
  analyses: AnalysisItem[];
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [tab, setTab] = useState<"saturation" | "strategist" | "voc">(initialTab);

  // Tab 1: Saturation & Reverse Search
  const [satQuery, setSatQuery] = useState(initialQuery);
  const [satUrl, setSatUrl] = useState("");
  const [satCountry, setSatCountry] = useState("ALL");
  const [satImageBase64, setSatImageBase64] = useState<string | undefined>(undefined);
  const [satImageName, setSatImageName] = useState<string | null>(null);
  const [satLoading, setSatLoading] = useState(false);
  const [satError, setSatError] = useState<string | null>(null);
  const [satResult, setSatResult] = useState<SaturationPayload>(initialSaturation);

  // Tab 3: Customer Review / VOC Miner
  const [vocUrl, setVocUrl] = useState(initialUrl);
  const [vocLoading, setVocLoading] = useState(false);
  const [vocError, setVocError] = useState<string | null>(null);
  const [vocReport, setVocReport] = useState<VocReport | null>(null);
  const [briefBusy, setBriefBusy] = useState(false);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSatImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setSatImageBase64(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function runSaturation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (satLoading) return;
    setSatLoading(true);
    setSatError(null);
    try {
      const res = await fetch("/api/magic-ai/saturation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          query: satQuery.trim() || undefined,
          productUrl: satUrl.trim() || undefined,
          imageBase64: satImageBase64,
          country: satCountry,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSatError(lang === "en" ? "Saturation analysis failed." : "Doygunluk analizi başarısız oldu.");
        return;
      }
      if (json.data) setSatResult(json.data);
    } finally {
      setSatLoading(false);
    }
  }

  async function runVocMiner(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!vocUrl.trim() || vocLoading) return;
    setVocLoading(true);
    setVocError(null);
    try {
      const res = await fetch("/api/magic-ai/voc", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: vocUrl.trim(), language: lang }),
      });
      const json = await res.json();
      if (!res.ok) {
        setVocError(
          json.error === "UNSAFE_URL"
            ? lang === "en"
              ? "Please provide a valid public https:// product URL."
              : "Lütfen herkese açık geçerli bir https:// ürün URL'si girin."
            : lang === "en"
            ? "Could not extract product copy from that URL."
            : "Bu URL'den ürün metni çıkarılamadı."
        );
        return;
      }
      if (json.data) {
        setVocReport(json.data);
        form.dataset.lastScanned = vocUrl.trim();
      }
    } finally {
      setVocLoading(false);
    }
  }

  async function sendVocToBrief() {
    if (!vocReport || briefBusy) return;
    setBriefBusy(true);
    try {
      const vocSummary = [
        `Pain points: ${vocReport.painPoints.join("; ")}`,
        `Desires: ${vocReport.desires.join("; ")}`,
        `Objections: ${vocReport.objections.join("; ")}`,
      ].join("\n");
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: vocReport.productTitle ? `${vocReport.productTitle.slice(0, 80)} — VOC Brief` : "VOC Brief",
          productUrl: vocReport.url,
          headline: vocReport.recommendedHooks[0],
          vocSummary,
          format: "UGC_VIDEO",
          language: lang,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.id) {
        router.push(`/dashboard/briefs?highlight=${json.data.id}`);
      }
    } finally {
      setBriefBusy(false);
    }
  }

  const gaugeScore = Math.min(100, Math.max(0, satResult.metrics.score));
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference - (gaugeScore / 100) * gaugeCircumference;
  const tierBadge = TIER_STYLES[satResult.metrics.tier] || TIER_STYLES.RISING;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            ✨ {lang === "en" ? "Magic AI Research Hub" : "Magic AI Araştırma Merkezi"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Magic AI Hub" : "Magic AI Hub"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Measure product saturation, reverse-search creatives visually, uncover winning hooks, and mine Voice-of-Customer objections."
              : "Ürün doygunluğunu ölçün, görsel reklam arayın, kazanan kancaları ve müşteri itirazlarını (VOC) çıkarın."}
          </p>
        </div>

        <Link
          href="/dashboard/similar"
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
        >
          🧬 {lang === "en" ? "Semantic Similarity Engine →" : "Anlamsal Benzerlik Motoru →"}
        </Link>
      </div>

      {/* 3 Main Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["saturation", lang === "en" ? "1. Saturation & Reverse Search" : "1. Doygunluk & Tersine Arama"],
            ["strategist", lang === "en" ? "2. AI Creative Strategist" : "2. AI Kreatif Stratejisti"],
            ["voc", lang === "en" ? "3. Customer Review / VOC Miner" : "3. Müşteri Yorum / VOC Madencisi"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
              tab === key
                ? "bg-slate-950 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: Saturation & Reverse Search */}
      {tab === "saturation" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={runSaturation} className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <input
                value={satQuery}
                onChange={(e) => setSatQuery(e.target.value)}
                placeholder={lang === "en" ? "Keyword or product name..." : "Ürün adı veya anahtar kelime..."}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <input
                value={satUrl}
                onChange={(e) => setSatUrl(e.target.value)}
                placeholder={lang === "en" ? "Or product URL..." : "Veya ürün URL'si..."}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
              <select
                value={satCountry}
                onChange={(e) => setSatCountry(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                {AD_COUNTRIES.map(([code, trLabel]) => (
                  <option key={code} value={code}>
                    {lang === "en" && code === "ALL" ? "All Markets" : code === "ALL" ? trLabel : code}
                  </option>
                ))}
              </select>
              <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100">
                <span>{satImageName ? `🖼️ ${satImageName}` : lang === "en" ? "Upload Product Image (optional)" : "Ürün Görseli Yükle"}</span>
                <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-2 lg:col-span-4">
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {["Serum", "Posture", "Blender", "Collagen", "Pet"].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setSatQuery(chip)}
                      className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700 hover:bg-slate-200"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={satLoading}
                  className="rounded-xl bg-slate-950 px-5 py-2.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {satLoading
                    ? lang === "en"
                      ? "Calculating Saturation..."
                      : "Hesaplanıyor..."
                    : lang === "en"
                    ? "Inspect Saturation & Visual Matches"
                    : "Doygunluğu & Eşleşmeleri Ölç"}
                </button>
              </div>
            </form>
            {satError && <p className="mt-2 text-xs font-bold text-rose-600">{satError}</p>}
          </Card>

          {/* Saturation Score Dashboard */}
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <Card className="flex flex-col items-center justify-center text-center">
              <svg width="130" height="130" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={gaugeRadius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r={gaugeRadius}
                  fill="none"
                  stroke={gaugeScore >= 70 ? "#e11d48" : gaugeScore >= 45 ? "#d97706" : "#4f46e5"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={gaugeOffset}
                  transform="rotate(-90 60 60)"
                />
                <text x="60" y="58" textAnchor="middle" className="fill-slate-900 text-2xl font-black">
                  {gaugeScore}
                </text>
                <text x="60" y="74" textAnchor="middle" className="fill-slate-400 text-[10px] font-bold">
                  / 100
                </text>
              </svg>
              <span className={`mt-2 rounded-xl border px-3 py-1 text-xs font-black ${tierBadge}`}>
                {satResult.metrics.tier}
              </span>
              <p className="mt-2 text-xs font-semibold text-slate-600">
                {lang === "en"
                  ? satResult.metrics.tier === "SATURATED"
                    ? "High advertiser overlap — differentiate angle or bundle."
                    : satResult.metrics.tier === "COMPETITIVE"
                    ? "Proven demand — fresh UGC hooks can still win."
                    : satResult.metrics.tier === "RISING"
                    ? "Early scaling momentum — ideal window to launch."
                    : "Low competition — blue-ocean opportunity."
                  : satResult.metrics.tier === "SATURATED"
                  ? "Yüksek rekabet — farklı açı veya paket teklifiyle girin."
                  : satResult.metrics.tier === "COMPETITIVE"
                  ? "Kanıtlanmış talep — taze UGC kancaları ile kazanılabilir."
                  : satResult.metrics.tier === "RISING"
                  ? "Erken ölçeklenme ivmesi — giriş için güçlü pencere."
                  : "Düşük rekabet — mavi okyanus fırsatı."}
              </p>
            </Card>

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black">
                  {lang === "en" ? "Competition Breakdown:" : "Rekabet Özeti:"}{" "}
                  <span className="text-indigo-600">{satResult.query}</span>
                </h2>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  mode: {satResult.mode}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {lang === "en" ? "Unique Brands" : "Tekil Marka"}
                  </div>
                  <div className="mt-1 text-xl font-black">{satResult.metrics.uniqueBrands}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {lang === "en" ? "Active Ratio" : "Aktif Oranı"}
                  </div>
                  <div className="mt-1 text-xl font-black">{satResult.metrics.activeRatioPct}%</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {lang === "en" ? "Avg Days Live" : "Ort. Yayında"}
                  </div>
                  <div className="mt-1 text-xl font-black">{satResult.metrics.avgDaysRunning}d</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {lang === "en" ? "Sample Ads" : "Eşleşen Reklam"}
                  </div>
                  <div className="mt-1 text-xl font-black">{satResult.metrics.totalAds}</div>
                </div>
              </div>

              {satResult.metrics.topCountries.length > 0 && (
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {lang === "en" ? "Top Markets Running This Angle" : "Aktif Ülke Yoğunluğu"}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {satResult.metrics.topCountries.map((c) => (
                      <span key={c.country} className="rounded-xl bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
                        {c.country} · {c.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Matched Ads */}
          {satResult.ads.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {satResult.ads.map((ad) => (
                <Card key={ad.id} className="space-y-2.5">
                  {ad.creatives[0] && (
                    <AdCreativeMedia
                      creative={ad.creatives[0] as any}
                      adLibraryUrl={ad.productUrl || ad.landingUrl}
                      externalAdId={ad.externalAdId}
                      source={ad.source}
                      className="h-44 w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between text-[11px] font-black">
                    <span className="text-indigo-700">{ad.brandPage?.name || "Advertiser"}</span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                      {ad.daysRunning ?? 0}d
                    </span>
                  </div>
                  {ad.headline && <h3 className="line-clamp-2 text-sm font-black">{ad.headline}</h3>}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI Creative Strategist */}
      {tab === "strategist" && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div>
              <h2 className="text-base font-black">
                {lang === "en" ? "AI Creative Pattern Strategist" : "AI Kreatif Desen Analizcisi"}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === "en"
                  ? "Synthesizes winning ad hooks, visual angles and copy themes from your filtered niche."
                  : "Seçtiğiniz nişteki en uzun süredir çalışan reklamlardan kanca ve görsel desen öngörüleri üretir."}
              </p>
            </div>
            {isPaid ? (
              <MagicAiRunner />
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm">
                <p className="font-bold text-amber-900">
                  {lang === "en"
                    ? "Deep Creative Strategist runs require Basic, Standard or Premium plan (5 API credits per run)."
                    : "Derin AI Kreatif Analizi için Basic, Standard veya Premium plan gerekir (çalıştırma başına 5 kredi)."}
                </p>
                <Link
                  href="/pricing"
                  className="mt-3 inline-block rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white"
                >
                  {lang === "en" ? "Upgrade Plan →" : "Planı Yükselt →"}
                </Link>
              </div>
            )}
          </Card>

          {analyses.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {analyses.map((a) => (
                <Card key={a.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-black text-indigo-700">{a.query || "General Audit"}</span>
                    <span>{new Date(a.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800">{a.summary}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Customer Review / VOC Miner (Always Visible & Available) */}
      {tab === "voc" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={runVocMiner} className="grid gap-3 md:grid-cols-[1fr_auto]">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Competitor Product Page / Review URL" : "Rakip Ürün Sayfası URL'si"}
                </label>
                <input
                  type="url"
                  required
                  value={vocUrl}
                  onChange={(e) => setVocUrl(e.target.value)}
                  placeholder="https://example.com/products/hero-serum"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={vocLoading}
                  className="w-full rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {vocLoading
                    ? lang === "en"
                      ? "Mining Customer Signals..."
                      : "Müşteri Dili Çıkarılıyor..."
                    : lang === "en"
                    ? "Extract VOC & Objections"
                    : "VOC & İtirazları Çıkar"}
                </button>
              </div>
            </form>
            {vocError && <p className="mt-2 text-xs font-bold text-rose-600">{vocError}</p>}
          </Card>

          {vocReport && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="rounded bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                    {vocReport.source === "ai" ? "AI Grounded" : "Extracted"}
                  </span>
                  <h2 className="mt-1 text-lg font-black">{vocReport.productTitle || vocReport.url}</h2>
                </div>
                <button
                  type="button"
                  disabled={briefBusy}
                  onClick={sendVocToBrief}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
                >
                  {briefBusy ? "..." : lang === "en" ? "🎬 Turn VOC into Creative Brief →" : "🎬 VOC Verisinden Brifing Üret →"}
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <h3 className="text-xs font-black uppercase tracking-wider text-rose-600">
                    {lang === "en" ? "Core Pain Points" : "Temel Müşteri Acı Noktaları"}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-700">
                    {vocReport.painPoints.map((item, i) => (
                      <li key={i} className="rounded-xl bg-rose-50/50 p-2.5 font-semibold">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card>
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700">
                    {lang === "en" ? "Desired Outcomes" : "Beklenen Fayda & Arzular"}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-700">
                    {vocReport.desires.map((item, i) => (
                      <li key={i} className="rounded-xl bg-emerald-50/50 p-2.5 font-semibold">
                        ✓ {item}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card>
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-700">
                    {lang === "en" ? "Checkout Objections" : "Satın Alma İtirazları"}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-700">
                    {vocReport.objections.map((item, i) => (
                      <li key={i} className="rounded-xl bg-amber-50/60 p-2.5 font-semibold">
                        ⚠ {item}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card>
                  <h3 className="text-xs font-black uppercase tracking-wider text-indigo-700">
                    {lang === "en" ? "Test-Ready Ad Hooks" : "Test Edilebilir Reklam Kancaları"}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-700">
                    {vocReport.recommendedHooks.map((item, i) => (
                      <li key={i} className="rounded-xl bg-indigo-50/60 p-2.5 font-black text-indigo-950">
                        “{item}”
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
