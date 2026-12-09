"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { LangSwitch } from "@/components/LangSwitch";
import { useLang } from "@/lib/use-lang";

export function HomeShowcase({ tourSection }: { tourSection: React.ReactNode }) {
  const [lang] = useLang();

  const modules = [
    {
      icon: "🔎",
      title: lang === "en" ? "5-Platform Ad Library" : "5 Platformlu Reklam Kütüphanesi",
      desc: lang === "en"
        ? "Filter active Meta, TikTok, Pinterest, Google & FB Post ads by spend, run duration, hook words and winning presets."
        : "Meta, TikTok, Pinterest, Google ve FB Post reklamlarını tahmini harcama, yayın süresi ve kancalara göre filtreleyin.",
    },
    {
      icon: "🩻",
      title: lang === "en" ? "Live Storefront X-Ray" : "Canlı Mağaza X-Ray",
      desc: lang === "en"
        ? "Inspect any Shopify/WooCommerce URL on demand: detect themes, 25+ conversion apps, pixels and full pricing ladders."
        : "Herhangi bir Shopify/WooCommerce mağazasının tema, 25+ uygulama, piksel ve fiyat merdivenini canlı analiz edin.",
    },
    {
      icon: "🧭",
      title: lang === "en" ? "Landers & Snapshot Diffs" : "Landers & Değişim Takibi",
      desc: lang === "en"
        ? "Spy on high-converting advertorials, listicles, quizzes & VSL funnels with headline/offer change history."
        : "Advertorial, listicle, quiz ve VSL hunilerini inceleyin; başlık ve teklif değişikliklerini anlık görüntüyle izleyin.",
    },
    {
      icon: "🎬",
      title: lang === "en" ? "AI Creative Brief Studio" : "AI Kreatif Brifing Stüdyosu",
      desc: lang === "en"
        ? "Convert any winning ad or VOC report into 5 hooks, a 6-scene timecoded storyboard and shareable creator links."
        : "Kazanan reklamlardan 5 farklı kanca, 6 sahneli zaman kodlu UGC senaryosu ve paylaşılabilir editör linki üretin.",
    },
    {
      icon: "📐",
      title: lang === "en" ? "ROAS, Margin & Bulk CSV" : "Kâr, ROAS & Meta Toplu CSV",
      desc: lang === "en"
        ? "Model unit economics, break-even ROAS, 30-day scaling cashflow and export Meta Ads Manager Bulk CSV."
        : "Birim ekonomi, başabaş ROAS ve 30 günlük bütçe ölçekleme hesabı yapıp Meta Ads Manager toplu CSV alın.",
    },
    {
      icon: "🤖",
      title: lang === "en" ? "12-Tool MCP & REST API v1" : "12 Araçlı MCP & REST API v1",
      desc: lang === "en"
        ? "Connect Claude Desktop, ChatGPT, Cursor, Gemini or Antigravity directly to live AdSeeQ ecommerce telemetry."
        : "Claude, ChatGPT, Cursor, Gemini ve Antigravity ajanlarını canlı AdSeeQ veritabanına bağlayın.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-bold text-slate-600 md:flex">
            <Link href="/dashboard/ads" className="hover:text-slate-950">
              {lang === "en" ? "Ad Library" : "Reklam Kütüphanesi"}
            </Link>
            <Link href="/dashboard/xray" className="hover:text-slate-950">
              {lang === "en" ? "Live X-Ray" : "Canlı X-Ray"}
            </Link>
            <Link href="/dashboard/briefs" className="hover:text-slate-950">
              {lang === "en" ? "Brief Studio" : "Brifing Stüdyosu"}
            </Link>
            <Link href="/pricing" className="hover:text-slate-950">
              {lang === "en" ? "Pricing" : "Fiyatlandırma"}
            </Link>
          </nav>
          <div className="flex items-center gap-2.5 text-xs font-black">
            <LangSwitch />
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700 hover:bg-slate-50"
            >
              {lang === "en" ? "Sign In" : "Giriş Yap"}
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-slate-950 px-4 py-2 text-white hover:bg-slate-800"
            >
              {lang === "en" ? "Start Free" : "Ücretsiz Başla"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-14 pt-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-black text-indigo-700">
          <span>⚡ AdSeeQ Global v2.0</span>
          <span>·</span>
          <span>
            {lang === "en"
              ? "Ad Spy + Live X-Ray + AI Brief Studio + MCP"
              : "Reklam İstihbaratı + Canlı X-Ray + AI Brifing + MCP"}
          </span>
        </div>

        <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-black tracking-tight text-slate-950 sm:text-6xl">
          {lang === "en"
            ? "Discover Winning Ads, Funnels & Stores — Then Ship Ready-to-Shoot Briefs."
            : "Kazanan Reklamları, Hunileri ve Mağazaları Keşfedin — Saniyeler İçinde Çekime Hazır Brifing Üretin."}
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600">
          {lang === "en"
            ? "From Meta, TikTok, Pinterest & Google ad intelligence to live Shopify X-Ray, VOC review mining, unit economics and a 12-tool AI Agent MCP Server."
            : "Meta, TikTok, Pinterest ve Google reklam istihbaratından canlı Shopify X-Ray'e, VOC müşteri diline, ROAS simülatörüne ve 12 araçlı AI MCP sunucusuna kadar tek platform."}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className="rounded-2xl bg-slate-950 px-7 py-3.5 text-sm font-black text-white shadow-sm hover:bg-slate-800"
          >
            {lang === "en" ? "Launch Free Workspace →" : "Ücretsiz Başla →"}
          </Link>
          <Link
            href="/dashboard/ads"
            className="rounded-2xl border border-slate-200 bg-white px-7 py-3.5 text-sm font-black text-slate-800 hover:bg-slate-100"
          >
            {lang === "en" ? "Open Live Dashboard" : "Canlı Paneli Aç"}
          </Link>
          <Link
            href="/pricing"
            className="rounded-2xl border border-indigo-200 bg-indigo-50 px-6 py-3.5 text-sm font-black text-indigo-700 hover:bg-indigo-100"
          >
            {lang === "en" ? "Compare Plans" : "Planları İncele"}
          </Link>
        </div>

        {/* 3-Step Workflow Strip */}
        <div className="mx-auto mt-12 grid max-w-4xl gap-4 text-left md:grid-cols-3">
          {[
            {
              step: "01",
              title: lang === "en" ? "Spy Winning Signals" : "Kazanan Sinyali Bul",
              desc: lang === "en"
                ? "Spot scaled ads running 14–60+ days across 5 networks plus TikTok Shop GMV."
                : "5 ağda uzun süredir ölçeklenen reklamları ve TikTok Shop GMV liderlerini yakalayın.",
            },
            {
              step: "02",
              title: lang === "en" ? "X-Ray Store & Funnel" : "Mağaza & Huni X-Ray",
              desc: lang === "en"
                ? "Audit installed apps, themes, advertorial diffs, saturation score & unit margins."
                : "Kurulu uygulamalar, huni değişimleri, doygunluk skoru ve başabaş ROAS hesabı yapın.",
            },
            {
              step: "03",
              title: lang === "en" ? "Brief & Launch Fast" : "Brifing & Yayına Çık",
              desc: lang === "en"
                ? "Generate 5 hooks + 6-scene UGC briefs, share swipe boards & export Meta Bulk CSV."
                : "5 kancalı UGC senaryosu üretin, ekip panosu paylaşın ve Meta Bulk CSV çıktısı alın.",
            },
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-black text-indigo-600">STEP {s.step}</div>
              <div className="mt-1 text-base font-black text-slate-900">{s.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tour Video Walkthrough */}
      {tourSection}

      {/* Module Bento Showcase */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-black tracking-tight">
            {lang === "en" ? "Everything High-Velocity Growth Teams Need" : "Yüksek Hızlı E-Ticaret Ekipleri İçin Tüm Araçlar"}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <div key={m.title} className="rounded-3xl border border-slate-200 bg-white p-6">
              <div className="text-2xl">{m.icon}</div>
              <h3 className="mt-3 text-lg font-black text-slate-900">{m.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-slate-200 bg-white py-12 text-center">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-2xl font-black">
            {lang === "en" ? "Ready to Find Your Next 7-Figure Creative Angle?" : "Bir Sonraki Kazanan Kreatif Açınızı Bulmaya Hazır mısınız?"}
          </h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="rounded-xl bg-slate-950 px-6 py-3 text-xs font-black text-white">
              {lang === "en" ? "Create Free Account" : "Ücretsiz Hesap Oluştur"}
            </Link>
            <Link href="/pricing" className="rounded-xl border border-slate-200 px-6 py-3 text-xs font-black text-slate-700">
              {lang === "en" ? "View Global Plans" : "Planları İncele"}
            </Link>
          </div>
          <p className="mt-6 text-xs text-slate-400">© {new Date().getFullYear()} AdSeeQ · Global Ad & Ecommerce Intelligence</p>
        </div>
      </footer>
    </div>
  );
}
