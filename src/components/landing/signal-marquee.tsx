"use client";

import Link from "next/link";
import { useState } from "react";
import type { Lang } from "@/lib/use-lang";
import { AD_STREAM_ITEMS, TELEMETRY_STREAM_ITEMS, pickText } from "./data";

export function SignalMarquee({ lang }: { lang: Lang }) {
  const [paused, setPaused] = useState(false);
  const isEn = lang === "en";

  const accentBadgeStyle = (accent: "emerald" | "terracotta" | "brass") => {
    if (accent === "emerald") {
      return { background: "var(--lp-emerald-soft)", color: "var(--lp-emerald)" };
    }
    if (accent === "terracotta") {
      return { background: "var(--lp-terracotta-soft)", color: "var(--lp-terracotta)" };
    }
    return { background: "rgba(154, 107, 40, 0.12)", color: "var(--lp-brass)" };
  };

  return (
    <section
      id="akis"
      aria-labelledby="akis-heading"
      className={`border-y py-16 sm:py-20 ${paused ? "lp-marquee-paused" : ""}`}
      style={{
        borderColor: "var(--lp-border)",
        background: "var(--lp-surface-muted)",
      }}
    >
      <div className="mx-auto mb-10 flex max-w-7xl flex-col gap-5 px-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="lp-kicker">
            {isEn ? "LIVE SIGNAL STREAM · ZERO STOCK PLACEHOLDERS" : "CANLI SİNYAL AKIŞI · ÖRNEK KAYITLAR"}
          </div>
          <h2 id="akis-heading" className="lp-display mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {isEn
              ? "What is scaling right now across creatives, stores, funnels & AI?"
              : "Şu anda kreatifler, mağazalar ve hunilerde neler ölçekleniyor?"}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed sm:text-base" style={{ color: "var(--lp-ink-soft)" }}>
            {isEn
              ? "Hover any card to inspect metrics or click to jump directly into that AdSeeQ workflow."
              : "İstediğiniz kartın üzerine gelerek akışı durdurun veya doğrudan ilgili modül ekranına geçin."}
          </p>
        </div>

        <button
          id="lp-marquee-toggle"
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="lp-btn-secondary self-start text-xs sm:self-auto"
          aria-pressed={paused}
        >
          <span className="lp-mono text-[11px] font-bold">
            {paused ? (isEn ? "RESUME STREAM" : "AKIŞI OYNAT") : isEn ? "PAUSE STREAM" : "AKIŞI DURAKLAT"}
          </span>
        </button>
      </div>

      {/* Track 1 — Visual Ad & Product Stream (Leftwards) */}
      <div className="lp-marquee-mask">
        <div className="lp-marquee-track-left px-3">
          {[...AD_STREAM_ITEMS, ...AD_STREAM_ITEMS].map((item, idx) => {
            const isDup = idx >= AD_STREAM_ITEMS.length;
            return (
              <Link
                key={`${item.id}-${idx}`}
                href={item.href}
                aria-hidden={isDup ? "true" : undefined}
                tabIndex={isDup ? -1 : undefined}
                className="lp-card group w-[300px] shrink-0 overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-1 sm:w-[330px]"
              >
                <div className="relative aspect-[4/3] overflow-hidden border-b" style={{ borderColor: "var(--lp-border)" }}>
                  <img
                    src={item.image}
                    alt={`${item.title} — ${item.platform}`}
                    width={760}
                    height={570}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span
                      className="lp-mono rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider"
                      style={{ background: "#141518", color: "#F6F4EF" }}
                    >
                      {item.platform}
                    </span>
                    <span
                      className="lp-mono rounded-md px-2 py-0.5 text-[10px] font-bold"
                      style={{ background: "rgba(255,255,255,0.92)", color: "#0F766E" }}
                    >
                      {item.score}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--lp-ink-muted)" }}>
                    <span className="lp-mono">{pickText(lang, item.brand)}</span>
                    <span>{item.country}</span>
                  </div>
                  <div className="mt-1.5 truncate text-base font-bold">{item.title}</div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--lp-ink-soft)" }}>
                    {pickText(lang, item.format)}
                  </div>
                  <div
                    className="mt-3 flex items-center justify-between border-t pt-2.5 text-xs"
                    style={{ borderColor: "var(--lp-border)" }}
                  >
                    <span style={{ color: "var(--lp-ink-muted)" }}>{pickText(lang, item.metricLabel)}</span>
                    <span className="lp-mono font-bold">
                      {pickText(lang, item.metricValue)} · {item.runningDays}
                      {isEn ? "d" : "g"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Track 2 — Module Telemetry Cards (Rightwards) */}
      <div className="lp-marquee-mask mt-5">
        <div className="lp-marquee-track-right px-3">
          {[...TELEMETRY_STREAM_ITEMS, ...TELEMETRY_STREAM_ITEMS].map((card, idx) => {
            const isDup = idx >= TELEMETRY_STREAM_ITEMS.length;
            return (
              <Link
                key={`${card.id}-${idx}`}
                href={card.href}
                aria-hidden={isDup ? "true" : undefined}
                tabIndex={isDup ? -1 : undefined}
                className="lp-card w-[330px] shrink-0 rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-1 sm:w-[370px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="lp-mono text-[11px] font-bold tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                    {card.code} · {pickText(lang, card.module)}
                  </span>
                  <span
                    className="lp-mono rounded-md px-2 py-0.5 text-[10px] font-bold"
                    style={accentBadgeStyle(card.accent)}
                  >
                    {pickText(lang, card.badge)}
                  </span>
                </div>
                <div className="mt-2.5 text-sm font-bold leading-snug">
                  {pickText(lang, card.title)}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
                  {pickText(lang, card.detail)}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
