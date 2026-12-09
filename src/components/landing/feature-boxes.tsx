"use client";

import Link from "next/link";
import type { Lang } from "@/lib/use-lang";
import { FEATURE_PILLARS, pickText } from "./data";

function BoxIcon({ name }: { name: string }) {
  switch (name) {
    case "radar":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 12L18 6" strokeLinecap="round" />
        </svg>
      );
    case "layers":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 3L3 8l9 5 9-5-9-5Z" strokeLinejoin="round" />
          <path d="M3 12l9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3 16l9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "diff":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M9 9h6M9 13h4M15 15l2 2" strokeLinecap="round" />
        </svg>
      );
    case "clapper":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="6" width="18" height="14" rx="2.5" />
          <path d="M3 10h18M8 6l2 4M14 6l2 4" strokeLinecap="round" />
        </svg>
      );
    case "voc":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
        </svg>
      );
    case "board":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="4" width="8" height="16" rx="2" />
          <rect x="13" y="4" width="8" height="10" rx="2" />
        </svg>
      );
    case "calc":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M4 20V14M10 20V9M16 20V11M22 20V5" strokeLinecap="round" />
        </svg>
      );
    case "rocket":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "brand":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 3v18M3 12h18" strokeLinecap="round" />
          <circle cx="12" cy="12" r="5" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function FeatureBoxes({ lang }: { lang: Lang }) {
  const isEn = lang === "en";

  return (
    <section id="moduller" aria-labelledby="modules-heading" className="py-8">
      <div className="mx-auto max-w-7xl px-6 pb-10">
        <div className="lp-kicker">
          {isEn ? "ARCHITECTURAL FEATURE MODULES · 18 SPECIALIZED VIEWS" : "TÜM ÖZELLİK KUTULARI · 18 UZMAN MODÜL"}
        </div>
        <h2 id="modules-heading" className="lp-display mt-3 max-w-4xl text-3xl font-extrabold tracking-tight sm:text-5xl">
          {isEn
            ? "Every capability built to ship winning campaigns — not padded feature checklists."
            : "Sadece liste doldurmak için değil, reklamdan kâra giden her adımı hızlandırmak için tasarlandı."}
        </h2>
      </div>

      <div className="space-y-12">
        {FEATURE_PILLARS.map((pillar) => {
          const isDark = Boolean(pillar.dark);
          return (
            <div
              key={pillar.id}
              id={pillar.id}
              className={isDark ? "lp-obsidian-band py-20" : "mx-auto max-w-7xl px-6 py-6"}
            >
              <div className={isDark ? "mx-auto max-w-7xl px-6" : ""}>
                <div className="grid items-center gap-10 lg:grid-cols-12">
                  {/* Visual 3D Sculpture Column */}
                  <div
                    className={`lg:col-span-5 ${
                      pillar.reverse ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <div
                      className="lp-tilt-frame overflow-hidden rounded-[26px] border"
                      style={{
                        borderColor: isDark ? "rgba(255,255,255,0.12)" : "var(--lp-border-strong)",
                        background: isDark ? "#1C1E23" : "var(--lp-surface-muted)",
                      }}
                    >
                      <img
                        src={pillar.image}
                        alt={pickText(lang, pillar.imageAlt)}
                        width={1120}
                        height={840}
                        loading="eager"
                        className="block h-auto w-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Narrative + 3 Stacked Crisp Feature Boxes */}
                  <div
                    className={`lg:col-span-7 ${
                      pillar.reverse ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="lp-mono rounded-md px-2.5 py-1 text-xs font-bold"
                        style={
                          isDark
                            ? { background: "rgba(45, 212, 191, 0.14)", color: "#2DD4BF" }
                            : { background: "var(--lp-surface-muted)", color: "var(--lp-ink)" }
                        }
                      >
                        {pillar.number}
                      </span>
                      <span
                        className="lp-mono text-[11px] font-semibold tracking-[0.14em]"
                        style={{ color: isDark ? "#A9B0BC" : "var(--lp-ink-soft)" }}
                      >
                        {pickText(lang, pillar.eyebrow)}
                      </span>
                    </div>

                    <h3 className="lp-display mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
                      {pickText(lang, pillar.title)}
                    </h3>
                    <p
                      className="mt-3 max-w-2xl text-sm leading-relaxed sm:text-base"
                      style={{ color: isDark ? "#B8BDC7" : "var(--lp-ink-soft)" }}
                    >
                      {pickText(lang, pillar.description)}
                    </p>

                    <div className="mt-7 grid gap-3.5 sm:grid-cols-3">
                      {pillar.boxes.map((box) => (
                        <Link
                          key={box.title.en}
                          href={box.href}
                          className={`${
                            isDark ? "lp-obsidian-card hover:border-white/25" : "lp-card hover:-translate-y-0.5"
                          } group flex flex-col justify-between rounded-2xl p-5 transition-all duration-200`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                                style={
                                  isDark
                                    ? {
                                        borderColor: "rgba(255,255,255,0.14)",
                                        color: "#2DD4BF",
                                        background: "rgba(255,255,255,0.04)",
                                      }
                                    : {
                                        borderColor: "var(--lp-border)",
                                        color: "var(--lp-ink)",
                                        background: "var(--lp-surface-muted)",
                                      }
                                }
                              >
                                <BoxIcon name={box.icon} />
                              </span>
                              <span
                                className="lp-mono text-[10px] font-semibold uppercase tracking-wider"
                                style={{ color: isDark ? "#D4A65A" : "var(--lp-terracotta)" }}
                              >
                                {pickText(lang, box.tag)}
                              </span>
                            </div>

                            <h4 className="mt-4 text-base font-bold leading-snug">
                              {pickText(lang, box.title)}
                            </h4>
                            <p
                              className="mt-2 text-xs leading-relaxed"
                              style={{ color: isDark ? "#9CA3AF" : "var(--lp-ink-soft)" }}
                            >
                              {pickText(lang, box.desc)}
                            </p>
                          </div>

                          <div
                            className="lp-mono mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold transition-transform group-hover:translate-x-0.5"
                            style={{ color: isDark ? "#F3F1EB" : "var(--lp-emerald)" }}
                          >
                            <span>{isEn ? "Open module" : "Modüle git"}</span>
                            <span aria-hidden="true">→</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
