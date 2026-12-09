"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type TrendPoint = {
  date: string;
  total: number;
  active: number;
  longRunners: number;
  new14d: number;
};

type ExplodingNiche = {
  niche: string;
  adsCount: number;
  startVal: number;
  endVal: number;
  growthPct: number;
};

export function TrendsClient({
  days,
  summary,
  series,
  explodingNiches,
  mediaMix,
  sourceMix,
  topCountries,
  fastStores,
}: {
  days: number;
  summary: {
    totalAds: number;
    activeAds: number;
    longRunners: number;
    landerCount: number;
    tiktokCount: number;
    tiktokSold: number;
  };
  series: TrendPoint[];
  explodingNiches: ExplodingNiche[];
  mediaMix: Array<{ type: string; count: number }>;
  sourceMix: Array<{ source: string; count: number }>;
  topCountries: Array<{ country: string; count: number }>;
  fastStores: Array<{
    id: string;
    name: string;
    domain: string;
    niche: string | null;
    country: string | null;
    monthlyVisits: number | null;
    monthlyVisitGrowth: number | null;
    estRevenue30dMax: number | null;
  }>;
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartW = 680;
  const chartH = 220;
  const padX = 28;
  const padY = 20;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;
  const maxY = Math.max(10, ...series.map((p) => p.total));

  function ptX(idx: number) {
    if (series.length <= 1) return padX + usableW / 2;
    return padX + (idx / (series.length - 1)) * usableW;
  }

  function makePolyline(accessor: (p: TrendPoint) => number) {
    return series
      .map((p, i) => {
        const y = padY + usableH - (accessor(p) / maxY) * usableH;
        return `${ptX(i)},${y}`;
      })
      .join(" ");
  }

  const totalMedia = Math.max(1, mediaMix.reduce((sum, m) => sum + m.count, 0));

  return (
    <div className="space-y-6">
      {/* Header & Timeframe Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            📈 {lang === "en" ? "Market Velocity & Momentum" : "Pazar İvmesi & Trend Analizi"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Market Trends Radar" : "Pazar Trend Radarı"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Spot exploding niches, winning creative format shifts, and breakout stores with clickable ad & store drill-downs."
              : "Yükselen nişleri, kreatif format dönüşümlerini ve hızlı büyüyen mağazaları tek tıkla inceleyin."}
          </p>
        </div>

        <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white text-xs font-black">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/dashboard/trends?days=${d}`}
              className={`px-3.5 py-2 transition ${
                days === d ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {d}d
            </Link>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Active Ads Tracked" : "Aktif Reklam"}
          </div>
          <div className="mt-2 text-3xl font-black">{summary.activeAds}</div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.totalAds} {lang === "en" ? "total indexed" : "toplam kayıt"}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Long-Running Winners (30d+)" : "Uzun Süreli Kazananlar (30g+)"}
          </div>
          <div className="mt-2 text-3xl font-black text-emerald-700">{summary.longRunners}</div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.totalAds > 0 ? Math.round((summary.longRunners / summary.totalAds) * 100) : 0}%{" "}
            {lang === "en" ? "of library" : "kütüphane payı"}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "Funnels & Landers" : "Huniler & Açılış Sayfaları"}
          </div>
          <div className="mt-2 text-3xl font-black">{summary.landerCount}</div>
          <Link href="/dashboard/landers" className="mt-1 inline-block text-xs font-bold text-indigo-600">
            {lang === "en" ? "Explore landers →" : "Hunileri aç →"}
          </Link>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase text-slate-400">
            {lang === "en" ? "TikTok Shop Volume" : "TikTok Shop Hacmi"}
          </div>
          <div className="mt-2 text-3xl font-black">{summary.tiktokSold.toLocaleString()}</div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.tiktokCount} {lang === "en" ? "tracked SKUs" : "takip edilen ürün"}
          </div>
        </Card>
      </div>

      {/* Pure SVG Historical Line Chart */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black">
              {lang === "en" ? `Creative Velocity History (${days}d)` : `Kreatif Hacmi Tarihçesi (${days}g)`}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === "en"
                ? "Daily TrendSnapshot telemetry across Total, Active, and 30d+ Proven Ads"
                : "Günlük toplam, aktif ve 30+ günlük kanıtlanmış reklam sayıları"}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-slate-800">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-900" /> Total
            </span>
            <span className="flex items-center gap-1.5 text-indigo-600">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> Active
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 30d+ Winners
            </span>
          </div>
        </div>

        {series.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-slate-50 py-14 text-center text-xs text-slate-500">
            {lang === "en"
              ? "No TrendSnapshot points recorded yet. Seed or run daily trend capture."
              : "Henüz tarihsel trend verisi yok."}
          </div>
        ) : (
          <div className="mt-4">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full overflow-visible">
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = padY + usableH - step * usableH;
                return <line key={step} x1={padX} x2={chartW - padX} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />;
              })}
              {series.length > 1 && (
                <>
                  <polyline fill="none" stroke="#0f172a" strokeWidth="2.5" points={makePolyline((p) => p.total)} />
                  <polyline fill="none" stroke="#4f46e5" strokeWidth="2.5" points={makePolyline((p) => p.active)} />
                  <polyline fill="none" stroke="#10b981" strokeWidth="2.5" points={makePolyline((p) => p.longRunners)} />
                </>
              )}
              {series.map((p, idx) => {
                const cx = ptX(idx);
                const cy = padY + usableH - (p.active / maxY) * usableH;
                return (
                  <g key={p.date} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)}>
                    <circle cx={cx} cy={cy} r={hoverIdx === idx ? 6 : 4} fill="#4f46e5" />
                  </g>
                );
              })}
            </svg>

            {hoverIdx !== null && series[hoverIdx] ? (
              <div className="mt-2 flex flex-wrap items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="font-bold text-slate-700">
                  {new Date(series[hoverIdx].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                </span>
                <span className="font-black">Total: {series[hoverIdx].total}</span>
                <span className="font-black text-indigo-700">Active: {series[hoverIdx].active}</span>
                <span className="font-black text-emerald-700">30d+: {series[hoverIdx].longRunners}</span>
              </div>
            ) : (
              <div className="mt-2 flex justify-between text-[11px] font-semibold text-slate-400">
                <span>{new Date(series[0].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}</span>
                <span>
                  {new Date(series[series.length - 1].date).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                </span>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Exploding Niches & Format Mix */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-x-auto">
          <h2 className="text-base font-black">
            {lang === "en" ? "Exploding Niches & Drill-Down" : "Yükselen Nişler (Detaya İn)"}
          </h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-400 uppercase font-black">
              <tr>
                <th className="pb-2">{lang === "en" ? "Niche" : "Niş"}</th>
                <th className="pb-2">{lang === "en" ? "Indexed Ads" : "Reklam"}</th>
                <th className="pb-2">{lang === "en" ? "Momentum" : "İvme"}</th>
                <th className="pb-2 text-right">{lang === "en" ? "Explore" : "Keşfet"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {explodingNiches.map((row) => (
                <tr key={row.niche}>
                  <td className="py-2.5 font-black text-slate-900">{row.niche}</td>
                  <td className="py-2.5 font-bold">{row.adsCount}</td>
                  <td className="py-2.5">
                    <span
                      className={`rounded-lg px-2 py-0.5 font-black ${
                        row.growthPct >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {row.growthPct >= 0 ? "+" : ""}
                      {row.growthPct}%
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="flex justify-end gap-2 font-bold">
                      <Link
                        href={`/dashboard/ads?niche=${encodeURIComponent(row.niche)}`}
                        className="text-indigo-600 hover:underline"
                      >
                        Ads
                      </Link>
                      <Link
                        href={`/dashboard/stores?niche=${encodeURIComponent(row.niche)}`}
                        className="text-slate-700 hover:underline"
                      >
                        Stores
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-black">{lang === "en" ? "Creative Format Mix" : "Format Dağılımı"}</h2>
            <div className="mt-4 space-y-3 text-xs">
              {mediaMix.map((m) => {
                const pct = Math.round((m.count / totalMedia) * 100);
                return (
                  <div key={m.type}>
                    <div className="flex justify-between font-bold">
                      <span>{m.type}</span>
                      <span>
                        {m.count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                {lang === "en" ? "Channel Mix" : "Platform Dağılımı"}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sourceMix.map((s) => (
                  <Link
                    key={s.source}
                    href={`/dashboard/ads?source=${encodeURIComponent(s.source)}`}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-black text-slate-700 hover:bg-slate-200"
                  >
                    {s.source} ({s.count})
                  </Link>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-black">{lang === "en" ? "Top Markets" : "Öne Çıkan Pazarlar"}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {topCountries.map((c) => (
                <Link
                  key={c.country}
                  href={`/dashboard/ads?country=${encodeURIComponent(c.country)}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-800 hover:border-indigo-400"
                >
                  {c.country} · {c.count}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Fastest Growing Stores */}
      <Card>
        <h2 className="text-base font-black">
          {lang === "en" ? "Fastest-Growing Stores by Monthly Traffic" : "Trafiği En Hızlı Büyüyen Mağazalar"}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {fastStores.map((s) => (
            <Link
              key={s.id}
              href={`/dashboard/stores/${s.id}`}
              className="rounded-2xl border border-slate-200 p-3.5 text-xs transition hover:border-indigo-400 hover:bg-slate-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-black text-slate-900">{s.name}</span>
                {s.monthlyVisitGrowth !== null && (
                  <span className="rounded bg-emerald-50 px-2 py-0.5 font-black text-emerald-700">
                    +{s.monthlyVisitGrowth}%
                  </span>
                )}
              </div>
              <div className="mt-1 truncate text-slate-500">{s.domain}</div>
              <div className="mt-2 flex justify-between font-bold text-slate-700">
                <span>{(s.monthlyVisits ?? 0).toLocaleString()} visits</span>
                <span>{s.estRevenue30dMax ? formatMoney(s.estRevenue30dMax, currency, { compact: true }) : "—"}</span>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}