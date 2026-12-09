"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { LangSwitch } from "@/components/LangSwitch";
import { useLang } from "@/lib/use-lang";
import "@/components/landing/landing.css";
import { Hero3DStage } from "@/components/landing/hero-3d-stage";
import { SignalMarquee } from "@/components/landing/signal-marquee";
import { WorkbenchPreview } from "@/components/landing/workbench-preview";
import { FeatureBoxes } from "@/components/landing/feature-boxes";
import { LANDING_FAQS, PLAN_SNAPSHOT, pickText } from "@/components/landing/data";

export function HomeShowcase({
  tourSection,
  fontClassName = "",
}: {
  tourSection: React.ReactNode;
  fontClassName?: string;
}) {
  const [lang] = useLang();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isEn = lang === "en";

  const navItems = [
    { href: "#akis", label: isEn ? "Live Signals" : "Canlı Akış" },
    { href: "#is-akisi", label: isEn ? "Workbench" : "Çalışma Tezgahı" },
    { href: "#moduller", label: isEn ? "Modules" : "Modüller" },
    { href: "#ozellik-turu", label: isEn ? "Video Tour" : "Video Tur" },
    { href: "/pricing", label: isEn ? "Pricing" : "Fiyatlandırma" },
  ];

  const metricsStrip = [
    {
      k: isEn ? "AD NETWORKS" : "REKLAM AĞLARI",
      v: isEn ? "Meta · TikTok · Pin · Google" : "Meta · TikTok · Pin · Google",
    },
    {
      k: isEn ? "LIVE INSPECTION" : "CANLI ANALİZ",
      v: isEn ? "Storefront X-Ray + Landers" : "Mağaza X-Ray + Huni Farkı",
    },
    {
      k: isEn ? "PRODUCTION & MATH" : "ÜRETİM & FİNANS",
      v: isEn ? "6-Scene Brief + Meta CSV" : "6 Sahne Brifing + Meta CSV",
    },
    {
      k: isEn ? "AI AGENT READY" : "AJAN ENTEGRASYONU",
      v: isEn ? "12 MCP Tools + REST v1" : "12 MCP Aracı + REST API v1",
    },
  ];

  return (
    <div className={`lp-root lp-grain ${fontClassName}`}>
      {/* Editorial Sticky Navigation */}
      <header className="lp-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="shrink-0">
              <BrandLogo />
            </Link>
            <nav className="hidden items-center gap-6 text-xs font-semibold tracking-wide md:flex" style={{ color: "var(--lp-ink-soft)" }}>
              {navItems.map((item) =>
                item.href.startsWith("#") ? (
                  <a key={item.href} href={item.href} className="transition-colors hover:text-[color:var(--lp-ink)]">
                    {item.label}
                  </a>
                ) : (
                  <Link key={item.href} href={item.href} className="transition-colors hover:text-[color:var(--lp-ink)]">
                    {item.label}
                  </Link>
                )
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <LangSwitch />
            <Link
              href="/login"
              className="hidden rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors sm:inline-flex"
              style={{
                background: "var(--lp-surface)",
                borderColor: "var(--lp-border-strong)",
                color: "var(--lp-ink)",
              }}
            >
              {isEn ? "Sign In" : "Giriş Yap"}
            </Link>
            <Link
              href="/register"
              className="hidden rounded-xl px-4 py-2 text-xs font-bold transition-opacity hover:opacity-90 sm:inline-flex"
              style={{ background: "var(--lp-ink)", color: "var(--lp-canvas)" }}
            >
              {isEn ? "Start Free" : "Ücretsiz Başla"}
            </Link>

            <button
              id="lp-mobile-menu-toggle"
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={isEn ? "Toggle navigation menu" : "Navigasyon menüsünü aç/kapat"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border md:hidden"
              style={{
                background: "var(--lp-surface)",
                borderColor: "var(--lp-border-strong)",
                color: "var(--lp-ink)",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path d="M6 6l12 12M18 6l-12 12" strokeLinecap="round" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t px-6 py-4 md:hidden" style={{ borderColor: "var(--lp-border)", background: "var(--lp-surface)" }}>
            <div className="flex flex-col gap-3 text-sm font-semibold">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1"
                  style={{ color: "var(--lp-ink)" }}
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex gap-2 pt-2 border-t" style={{ borderColor: "var(--lp-border)" }}>
                <Link href="/login" className="lp-btn-secondary flex-1 text-center text-xs">
                  {isEn ? "Sign In" : "Giriş Yap"}
                </Link>
                <Link href="/register" className="lp-btn-primary flex-1 text-center text-xs">
                  {isEn ? "Start Free" : "Ücretsiz Başla"}
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-[1]">
        {/* Section 1: Asymmetrical Architectural Studio Hero */}
        <section className="mx-auto max-w-7xl px-6 pb-16 pt-12 sm:pb-24 sm:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="lp-kicker">
                {isEn
                  ? "ADSEEQ GLOBAL v2.0 · COMMERCE INTELLIGENCE"
                  : "ADSEEQ GLOBAL v2.0 · REKLAM & MAĞAZA İSTİHBARATI"}
              </div>

              <h1 className="lp-display mt-5 text-[2.35rem] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-[3.35rem] lg:text-[3.75rem]">
                {isEn
                  ? "See what scales. Inspect the store. Ship the next creative."
                  : "Ölçeklenen reklamı yakala. Mağazayı X-Ray ile çöz. Çekime hazır brifing üret."}
              </h1>

              <p
                className="mt-5 max-w-xl text-base leading-relaxed sm:text-[1.0625rem]"
                style={{ color: "var(--lp-ink-soft)" }}
              >
                {isEn
                  ? "Built for modern growth teams and performance agencies: combine 5-network ad discovery, live Storefront X-Ray, Landers diffs, VOC review mining, 6-scene UGC briefs, unit math and a 12-tool AI MCP server in one workspace."
                  : "Büyüme ekipleri ve performans ajansları için tasarlandı: 5 ağlı reklam keşfi, canlı Mağaza X-Ray, Landers teklif farkları, VOC yorum madenciliği, 6 sahneli UGC senaryo stüdyosu, kâr matematiği ve 12 araçlı AI MCP sunucusu tek merkezde."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register" className="lp-btn-primary">
                  <span>{isEn ? "Create Free Workspace" : "Ücretsiz Hesap Oluştur"}</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link href="/dashboard/ads" className="lp-btn-secondary">
                  {isEn ? "Open Live Dashboard" : "Canlı Paneli İncele"}
                </Link>
                <a
                  href="#ozellik-turu"
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold tracking-wide transition-opacity hover:opacity-75"
                  style={{ color: "var(--lp-ink)" }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color: "var(--lp-terracotta)" }}>
                    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                  </svg>
                  <span>{isEn ? "5-Min Tour" : "5 Dk Video Tur"}</span>
                </a>
              </div>

              {/* Crisp 4-column Architectural Spec Strip */}
              <div
                className="mt-10 grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-4"
                style={{ borderColor: "var(--lp-border)" }}
              >
                {metricsStrip.map((item) => (
                  <div key={item.k}>
                    <div className="lp-mono text-[10px] font-semibold tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                      {item.k}
                    </div>
                    <div className="mt-1 text-xs font-bold leading-snug">{item.v}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <Hero3DStage lang={lang} />
            </div>
          </div>
        </section>

        {/* Section 2: Flowing Dual Marquee Signal & Visual Stream */}
        <SignalMarquee lang={lang} />

        {/* Section 3: Interactive 6-Module Workbench */}
        <WorkbenchPreview lang={lang} />

        {/* Section 4: Asymmetrical Feature Boxes (All v2.0 + Core Capabilities) */}
        <FeatureBoxes lang={lang} />

        {/* Section 5: Existing Interactive Chaptered Product Tour */}
        <div className="border-t" style={{ borderColor: "var(--lp-border)" }}>
          {tourSection}
        </div>

        {/* Section 6: Clean Global Plans Strip */}
        <section
          aria-labelledby="plans-snapshot-heading"
          className="border-y py-16 sm:py-20"
          style={{ borderColor: "var(--lp-border)", background: "var(--lp-surface-muted)" }}
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="lp-kicker">
                  {isEn ? "TRANSPARENT GLOBAL TIERS" : "ŞEFFAF PAKETLER · YILLIK %40 İNDİRİM"}
                </div>
                <h2 id="plans-snapshot-heading" className="lp-display mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {isEn ? "Start free, upgrade only when scaling." : "Ücretsiz başlayın, ölçekledikçe büyütün."}
                </h2>
              </div>
              <Link href="/pricing" className="lp-btn-secondary text-xs">
                {isEn ? "Full Plan Comparison →" : "Tüm Planları & Para Birimlerini Gör →"}
              </Link>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PLAN_SNAPSHOT.map((plan) => (
                <div
                  key={plan.code}
                  className="lp-card flex flex-col justify-between rounded-2xl p-6"
                  style={
                    plan.featured
                      ? {
                          borderColor: "var(--lp-ink)",
                          boxShadow: "0 20px 45px -24px rgba(18, 19, 22, 0.28)",
                        }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="lp-mono text-xs font-bold tracking-wider">{plan.name.toUpperCase()}</span>
                      {plan.featured && (
                        <span
                          className="lp-mono rounded-md px-2 py-0.5 text-[10px] font-bold"
                          style={{ background: "var(--lp-emerald-soft)", color: "var(--lp-emerald)" }}
                        >
                          {isEn ? "MOST POPULAR" : "ÖNERİLEN"}
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="lp-display text-3xl font-extrabold">{plan.yearlyEur}</span>
                      <span className="text-xs" style={{ color: "var(--lp-ink-muted)" }}>
                        {isEn ? "/ mo (yearly)" : "/ ay (yıllık)"}
                      </span>
                    </div>
                    <div className="lp-mono mt-0.5 text-[11px]" style={{ color: "var(--lp-ink-muted)" }}>
                      {isEn ? `Monthly billing: ${plan.monthlyEur}/mo` : `Aylık ödemede: ${plan.monthlyEur}/ay`}
                    </div>
                    <p className="mt-4 text-xs leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
                      {pickText(lang, plan.highlight)}
                    </p>
                  </div>

                  <Link
                    href={plan.code === "FREE" ? "/register" : "/pricing"}
                    className={`mt-6 text-center text-xs ${plan.featured ? "lp-btn-primary" : "lp-btn-secondary"}`}
                  >
                    {plan.code === "FREE"
                      ? isEn
                        ? "Start Free"
                        : "Ücretsiz Aç"
                      : isEn
                      ? "Choose Plan"
                      : "Planı İncele"}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7: Two-Column Editorial FAQ */}
        <section aria-labelledby="faq-heading" className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lp-kicker">{isEn ? "FREQUENTLY ASKED" : "SIK SORULAN SORULAR"}</div>
              <h2 id="faq-heading" className="lp-display mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {isEn ? "Clear answers on live scans, MCP & plans." : "Canlı tarama, MCP ve planlar hakkında net yanıtlar."}
              </h2>
              <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
                {isEn
                  ? "Have another question or want custom agency seats? Sign in or test everything directly on the Free workspace."
                  : "Kredi kartı gerektirmeyen ücretsiz çalışma alanıyla tüm özellikleri dakikalar içinde doğrulayabilirsiniz."}
              </p>
            </div>

            <div className="space-y-3 lg:col-span-8">
              {LANDING_FAQS.map((item) => (
                <details
                  key={item.q.en}
                  className="lp-card group rounded-2xl p-5 open:shadow-md"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold sm:text-base">
                    <span>{pickText(lang, item.q)}</span>
                    <span
                      className="lp-mono inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs transition-transform group-open:rotate-45"
                      style={{ borderColor: "var(--lp-border)" }}
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
                    {pickText(lang, item.a)}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Architectural Studio Footer */}
      <footer className="border-t py-14" style={{ borderColor: "var(--lp-border)", background: "var(--lp-surface)" }}>
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandLogo />
              <p className="mt-4 max-w-sm text-xs leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
                {isEn
                  ? "Global ad & storefront intelligence workspace connecting 5-network ad discovery, live Shopify/Woo X-Ray, Landers diffs, AI Creative Briefs, ROAS math and 12 MCP tools."
                  : "5 ağlı reklam istihbaratı, canlı Mağaza X-Ray, Landers fark takibi, AI Brifing Stüdyosu, birim ekonomi ve 12 araçlı MCP sunucusunu tek platformda birleştirir."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/register" className="lp-btn-primary text-xs">
                  {isEn ? "Launch Free Workspace" : "Ücretsiz Başla"}
                </Link>
                <Link href="/pricing" className="lp-btn-secondary text-xs">
                  {isEn ? "Pricing" : "Fiyatlandırma"}
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-3 md:col-span-7">
              <div>
                <div className="lp-mono font-bold tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                  {isEn ? "DISCOVER" : "KEŞFET"}
                </div>
                <ul className="mt-3 space-y-2.5 font-medium" style={{ color: "var(--lp-ink-soft)" }}>
                  <li><Link href="/dashboard/ads" className="hover:text-[color:var(--lp-ink)]">5-Platform Ads</Link></li>
                  <li><Link href="/dashboard/winners" className="hover:text-[color:var(--lp-ink)]">Winners</Link></li>
                  <li><Link href="/dashboard/xray" className="hover:text-[color:var(--lp-ink)]">Storefront X-Ray</Link></li>
                  <li><Link href="/dashboard/landers" className="hover:text-[color:var(--lp-ink)]">Landers & Diffs</Link></li>
                </ul>
              </div>

              <div>
                <div className="lp-mono font-bold tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                  {isEn ? "CREATE & SCALE" : "ÜRET & ÖLÇEKLE"}
                </div>
                <ul className="mt-3 space-y-2.5 font-medium" style={{ color: "var(--lp-ink-soft)" }}>
                  <li><Link href="/dashboard/briefs" className="hover:text-[color:var(--lp-ink)]">Creative Briefs</Link></li>
                  <li><Link href="/dashboard/magic-ai" className="hover:text-[color:var(--lp-ink)]">Magic AI · VOC</Link></li>
                  <li><Link href="/dashboard/launcher" className="hover:text-[color:var(--lp-ink)]">ROAS & Ad Launcher</Link></li>
                  <li><Link href="/dashboard/brand-tracker" className="hover:text-[color:var(--lp-ink)]">Brand Tracker</Link></li>
                </ul>
              </div>

              <div>
                <div className="lp-mono font-bold tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                  {isEn ? "PLATFORM" : "PLATFORM"}
                </div>
                <ul className="mt-3 space-y-2.5 font-medium" style={{ color: "var(--lp-ink-soft)" }}>
                  <li><Link href="/dashboard/connect-ai" className="hover:text-[color:var(--lp-ink)]">Connect AI · MCP</Link></li>
                  <li><Link href="/dashboard/tiktok-shop" className="hover:text-[color:var(--lp-ink)]">TikTok Shop</Link></li>
                  <li><Link href="/pricing" className="hover:text-[color:var(--lp-ink)]">{isEn ? "Pricing" : "Fiyatlandırma"}</Link></li>
                  <li><Link href="/login" className="hover:text-[color:var(--lp-ink)]">{isEn ? "Sign In" : "Giriş Yap"}</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div
            className="lp-mono mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-[11px]"
            style={{ borderColor: "var(--lp-border)", color: "var(--lp-ink-muted)" }}
          >
            <span>© {new Date().getFullYear()} AdSeeQ · Global Ad & Storefront Intelligence</span>
            <span>EN / TR · EUR / USD / GBP / TRY · REST v1 & MCP JSON-RPC 2.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
