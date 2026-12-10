"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";
import { AdCreativeMedia } from "@/components/ad-creative-media";

export function DashboardHomeClient({
  userName,
  planName,
  counts,
  topWinners,
  fastStores,
  recentAlerts,
}: {
  userName: string;
  planName: string;
  counts: { ads: number; stores: number; landers: number; briefs: number; trackedBrands: number; savedAds: number };
  topWinners: Array<{
    id: string;
    externalAdId: string | null;
    headline: string | null;
    daysRunning: number | null;
    source: string;
    mediaType: string;
    brandName: string | null;
    productUrl: string | null;
    score: number;
    creative: any;
  }>;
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
  recentAlerts: Array<{
    id: string;
    title: string;
    brandName: string;
    createdAt: string;
  }>;
}) {
  const t = useT();
  const [lang] = useLang();
  const [currency] = useCurrency();
  const [changelogOpen, setChangelogOpen] = useState(false);

  const quickWorkflows = [
    { href: "/dashboard/ads", icon: "🔎", title: t("nav.adsLibrary"), desc: lang === "en" ? "Meta, TikTok, Pinterest & Google" : "Meta, TikTok, Pinterest & Google" },
    { href: "/dashboard/xray", icon: "🩻", title: t("nav.xray"), desc: lang === "en" ? "Theme, 25+ Apps, Pixels & Prices" : "Tema, 25+ Uygulama, Piksel & Fiyat" },
    { href: "/dashboard/landers", icon: "🧭", title: t("nav.landers"), desc: lang === "en" ? "Advertorial, Quiz & Product Funnels" : "Advertorial, Quiz & Ürün Hunileri" },
    { href: "/dashboard/briefs", icon: "🎬", title: t("nav.briefs"), desc: lang === "en" ? "5 Hooks + 6-Scene UGC Brief" : "5 Kanca + 6 Sahneli UGC Brifing" },
    { href: "/dashboard/launcher", icon: "📐", title: t("nav.launcher"), desc: lang === "en" ? "Break-Even ROAS & Bulk CSV" : "ROAS Hesaplayıcı & Toplu CSV" },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-700">
            <span>⚡ AdSeeQ Global v2.0</span>
            <span>·</span>
            <span>{planName}</span>
          </div>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {t("home.welcome")}, {userName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t("home.subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChangelogOpen(true)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            ✨ {lang === "en" ? "What's new in v2.0" : "v2.0 Yenilikleri"}
          </button>
          <Link
            href="/dashboard/ads"
            className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            {t("nav.adsLibrary")} →
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("home.kpi.totalAds")}</div>
          <div className="mt-2 text-3xl font-black">{counts.ads.toLocaleString()}</div>
          <div className="mt-1 text-xs text-slate-500">{counts.savedAds} {t("savedAds.title")}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("home.kpi.stores")}</div>
          <div className="mt-2 text-3xl font-black">{counts.stores.toLocaleString()}</div>
          <div className="mt-1 text-xs text-slate-500">{counts.trackedBrands} {t("brand.trackingLabel")}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("home.kpi.landers")}</div>
          <div className="mt-2 text-3xl font-black text-emerald-600">{counts.landers.toLocaleString()}</div>
          <Link href="/dashboard/landers" className="mt-1 inline-block text-xs font-bold text-violet-700 hover:underline">
            {t("nav.landers")} →
          </Link>
        </Card>
        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("home.kpi.briefs")}</div>
          <div className="mt-2 text-3xl font-black text-violet-700">{counts.briefs}</div>
          <Link href="/dashboard/briefs" className="mt-1 inline-block text-xs font-bold text-violet-700 hover:underline">
            {t("briefs.generate")} →
          </Link>
        </Card>
      </div>

      {/* Quick Workflows */}
      <div>
        <h2 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-500">{t("home.quickActions")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickWorkflows.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md"
            >
              <div className="text-2xl">{item.icon}</div>
              <div className="mt-2 font-black">{item.title}</div>
              <div className="mt-1 text-xs text-slate-500">{item.desc}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Connect AI / MCP Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-slate-950 p-6 text-white shadow-soft">
        <div className="max-w-2xl">
          <div className="text-xs font-black uppercase tracking-widest text-emerald-400">MCP + REST API v1</div>
          <h2 className="mt-1 text-xl font-black">{t("home.connectClaudeTitle")}</h2>
          <p className="mt-1 text-sm text-slate-300">{t("home.connectClaudeDesc")}</p>
        </div>
        <Link
          href="/dashboard/connect-ai"
          className="rounded-xl bg-white px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-slate-100"
        >
          {t("nav.connectAi")} →
        </Link>
      </div>

      {/* Main Content Split: Top Winners & Fast Stores + Alerts */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-black">{t("home.topWinners")}</h2>
            <Link href="/dashboard/winners" className="text-xs font-bold text-violet-700 hover:underline">
              {t("admin.viewAll")} →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {topWinners.map((ad) => (
              <div key={ad.id} className="rounded-2xl border border-slate-100 p-3">
                <AdCreativeMedia creative={ad.creative} adLibraryUrl={ad.productUrl} externalAdId={ad.externalAdId} source={ad.source} className="mb-3 h-32 w-full rounded-xl object-cover" />
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">
                    {ad.score}/100
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">{ad.source} · {ad.daysRunning ?? 0}d</span>
                </div>
                <div className="mt-2 truncate font-black text-sm">{ad.headline || ad.brandName || "Ad"}</div>
                <div className="truncate text-xs text-slate-500">{ad.brandName}</div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-black">{t("home.fastStores")}</h2>
              <Link href="/dashboard/stores" className="text-xs font-bold text-violet-700 hover:underline">
                {t("admin.viewAll")} →
              </Link>
            </div>
            <div className="space-y-2.5">
              {fastStores.map((s) => (
                <Link
                  key={s.id}
                  href={`/dashboard/stores/${s.id}`}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3 hover:bg-violet-50/60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black">{s.name}</div>
                    <div className="truncate text-xs text-slate-500">{s.domain} · {s.niche || "—"}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-emerald-600">+{s.monthlyVisitGrowth ?? 0}%</div>
                    <div className="text-[11px] text-slate-500">{formatMoney(s.estRevenue30dMax, currency, { compact: true })}/mo</div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-black">{t("home.recentAlerts")}</h2>
              <Link href="/dashboard/brand-tracker" className="text-xs font-bold text-violet-700 hover:underline">
                {t("brand.title")} →
              </Link>
            </div>
            <div className="space-y-2">
              {recentAlerts.length === 0 && (
                <p className="text-xs text-slate-500">{t("brand.noBrands")}</p>
              )}
              {recentAlerts.map((a) => (
                <div key={a.id} className="rounded-xl bg-violet-50/70 p-3 text-xs">
                  <div className="font-black text-violet-900">{a.brandName}</div>
                  <div className="mt-0.5 text-slate-600">{a.title}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Changelog Modal */}
      {changelogOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setChangelogOpen(false)}
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black">✨ AdSeeQ Global v2.0</h3>
              <button type="button" onClick={() => setChangelogOpen(false)} className="rounded-lg px-2 py-1 text-sm font-bold text-slate-500">✕</button>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li><b>• Landers Explorer:</b> {lang === "en" ? "Discover Advertorial, Listicle, Quiz & Product funnels with snapshot diff tracking." : "Advertorial, Listicle, Quiz ve Ürün hunilerini değişim geçmişiyle inceleyin."}</li>
              <li><b>• Live Storefront X-Ray:</b> {lang === "en" ? "Detect Shopify theme, 25+ apps, pixels & live pricing ladder on any URL." : "Herhangi bir mağazanın temasını, 25+ uygulamasını, piksellerini ve fiyat merdivenini çözün."}</li>
              <li><b>• AI Creative Brief Studio:</b> {lang === "en" ? "Turn winning ads into 5 hooks + 6-scene UGC storyboards with shareable public links." : "Kazanan reklamlardan 5 kanca + 6 sahneli UGC brifingi ve herkese açık paylaşım linki üretin."}</li>
              <li><b>• Unit Economics & Bulk Launcher:</b> {lang === "en" ? "Break-even ROAS, Target CPA, 30d simulator & Meta Bulk CSV export." : "Break-even ROAS, Hedef CPA, 30 günlük simülasyon ve Meta Toplu CSV çıktısı."}</li>
              <li><b>• MCP Server & REST v1:</b> {lang === "en" ? "12 live MCP tools & API keys for Claude, ChatGPT, Cursor, Gemini & n8n." : "Claude, ChatGPT, Cursor, Gemini ve n8n için 12 canlı MCP aracı ve API anahtarı."}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
