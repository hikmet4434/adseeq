"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import { META_DATE_PRESETS, type MetaDatePreset } from "@/lib/meta-account";

const PRESET_LABELS: Record<string, { en: string; tr: string }> = {
  last_7d: { en: "Last 7 Days", tr: "Son 7 Gün" },
  last_14d: { en: "Last 14 Days", tr: "Son 14 Gün" },
  last_30d: { en: "Last 30 Days", tr: "Son 30 Gün" },
  last_90d: { en: "Last 90 Days", tr: "Son 90 Gün" },
};

const EN_VERDICT: Record<string, string> = {
  SCALE: "Scale",
  TEST_MORE: "Keep Testing",
  PAUSE_OR_ITERATE: "Pause / Iterate",
  HOLD: "Hold",
};

const TR_VERDICT: Record<string, string> = {
  SCALE: "Ölçekle",
  TEST_MORE: "Teste Devam",
  PAUSE_OR_ITERATE: "Duraklat / Yenile",
  HOLD: "Bekle",
};

export function MyMetaClient({ canUseAi = true }: { canUseAi?: boolean } = {}) {
  const [lang] = useLang();
  const [adAccountId, setAdAccountId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [datePreset, setDatePreset] = useState<MetaDatePreset>("last_30d");
  const [niche, setNiche] = useState("");
  const [withAi, setWithAi] = useState(canUseAi);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    adAccountId: string;
    ads: Array<Record<string, any>>;
    ai: { summary: string; insights: Array<{ title: string; action: string; confidence: number }> } | null;
    aiError: string | null;
  } | null>(null);

  async function handleAnalyze(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!adAccountId.trim() || !accessToken.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/meta-account/insights", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          adAccountId: adAccountId.trim(),
          accessToken: accessToken.trim(),
          datePreset,
          withAi,
          niche: niche.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(
          json.error === "META_TOKEN_INVALID"
            ? lang === "en"
              ? "Invalid or expired Meta access token."
              : "Geçersiz veya süresi dolmuş Meta erişim anahtarı."
            : json.error || (lang === "en" ? "Could not fetch Meta insights." : "Meta verileri alınamadı.")
        );
        return;
      }
      if (json.data) {
        setData(json.data);
        form.dataset.lastAccount = json.data.adAccountId;
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
          📊 {lang === "en" ? "Meta Ads Account Audit" : "Meta Reklam Hesabı Analizi"}
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight">
          {lang === "en" ? "My Meta Ad Account" : "Kendi Meta Hesabım"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {lang === "en"
            ? "Analyze your active Meta Ads Manager performance statelessly (your access token is never stored) and benchmark against winning competitors."
            : "Meta Ads Manager performansınızı anahtarınızı veritabanına kaydetmeden anlık analiz edin ve kazanan rakiplerle kıyaslayın."}
        </p>
      </div>

      <Card>
        <form onSubmit={handleAnalyze} className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <input
            value={adAccountId}
            onChange={(e) => setAdAccountId(e.target.value)}
            required
            placeholder="act_1234567890"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
          />
          <input
            type="password"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            required
            placeholder={lang === "en" ? "Meta User Access Token (ads_read)" : "Meta Access Token (ads_read)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
          />
          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as MetaDatePreset)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold"
          >
            {META_DATE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {PRESET_LABELS[p]?.[lang] || p}
              </option>
            ))}
          </select>
          <input
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder={lang === "en" ? "Benchmark niche (optional)" : "Kıyas nişi (opsiyonel)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <input type="checkbox" checked={withAi} onChange={(e) => setWithAi(e.target.checked)} />
              {lang === "en"
                ? "Include AI creative comparison vs top winners (5 credits)"
                : "Kazanan rakiplere göre AI kreatif kıyaslaması ekle (5 kredi)"}
            </label>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-slate-950 px-5 py-2.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loading
                ? lang === "en"
                  ? "Fetching Meta Insights..."
                  : "Meta Verileri Alınıyor..."
                : lang === "en"
                ? "Analyze Meta Account"
                : "Meta Hesabını Analiz Et"}
            </button>
          </div>
        </form>
        {error && <p className="mt-2 text-xs font-bold text-rose-600">{error}</p>}
      </Card>

      {data && (
        <div className="space-y-6">
          {data.ai && (
            <Card className="space-y-3 border-indigo-200 bg-indigo-50/40">
              <h2 className="text-base font-black text-indigo-900">
                ✨ {lang === "en" ? "AI Performance Recommendations" : "AI Performans Önerileri"}
              </h2>
              <p className="text-sm text-slate-800">{data.ai.summary}</p>
              <div className="grid gap-3 md:grid-cols-2">
                {data.ai.insights.map((ins, i) => (
                  <div key={i} className="rounded-2xl bg-white p-3.5 text-xs shadow-sm">
                    <div className="font-black text-indigo-700">{ins.title}</div>
                    <p className="mt-1 text-slate-700">{ins.action}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {data.aiError && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
              {data.aiError}{" "}
              <Link href="/pricing" className="underline">
                {lang === "en" ? "Upgrade" : "Planı Yükselt"}
              </Link>
            </div>
          )}

          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{lang === "en" ? "Ad / Campaign" : "Reklam / Kampanya"}</th>
                  <th className="px-4 py-3">{lang === "en" ? "Spend" : "Harcama"}</th>
                  <th className="px-4 py-3">CTR</th>
                  <th className="px-4 py-3">{lang === "en" ? "Conversions" : "Dönüşüm"}</th>
                  <th className="px-4 py-3">CPA</th>
                  <th className="px-4 py-3">ROAS</th>
                  <th className="px-4 py-3">{lang === "en" ? "Verdict" : "Öneri"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.ads.map((ad, idx) => {
                  const vCode = String(ad.verdict || "");
                  const vLabel = lang === "en" ? EN_VERDICT[vCode] || vCode : TR_VERDICT[vCode] || vCode;
                  return (
                    <tr key={ad.adId || idx} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{ad.adName}</div>
                        <div className="text-[11px] text-slate-500">{ad.campaignName}</div>
                      </td>
                      <td className="px-4 py-3 font-bold">{Number(ad.spend || 0).toFixed(2)}</td>
                      <td className="px-4 py-3 font-bold">{Number(ad.ctr || 0).toFixed(2)}%</td>
                      <td className="px-4 py-3 font-black">{ad.conversions ?? 0}</td>
                      <td className="px-4 py-3">{ad.cpa !== null ? Number(ad.cpa).toFixed(2) : "—"}</td>
                      <td className="px-4 py-3 font-black text-indigo-700">
                        {ad.roas !== null ? `${Number(ad.roas).toFixed(2)}x` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-black text-slate-800">
                          {vLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
