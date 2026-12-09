"use client";

import Link from "next/link";
import { useState } from "react";
import type { Lang } from "@/lib/use-lang";
import { WORKBENCH_TABS, pickText, type WorkbenchKey } from "./data";

export function WorkbenchPreview({ lang }: { lang: Lang }) {
  const [activeKey, setActiveKey] = useState<WorkbenchKey>("xray");
  const isEn = lang === "en";
  const current = WORKBENCH_TABS.find((item) => item.key === activeKey) ?? WORKBENCH_TABS[0];

  return (
    <section id="is-akisi" aria-labelledby="workbench-heading" className="mx-auto max-w-7xl px-6 py-20 sm:py-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="lp-kicker">
            {isEn ? "INTERACTIVE MODULE WORKBENCH" : "ETKİLEŞİMLİ ÇALIŞMA TEZGAHI"}
          </div>
          <h2 id="workbench-heading" className="lp-display mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            {isEn
              ? "Inspect every Global v2.0 surface before signing up."
              : "Tüm Global v2.0 modüllerini kayıt olmadan yakından inceleyin."}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed" style={{ color: "var(--lp-ink-soft)" }}>
          {isEn
            ? "Switch tabs to preview live data layouts, structured brief outputs, profit math and MCP JSON-RPC workflows."
            : "Sekmeler arasında geçiş yaparak canlı mağaza X-Ray çıktısını, 6 sahneli senaryo akışını, kâr matematiğini ve MCP uçlarını görün."}
        </p>
      </div>

      {/* Module Selector Tabs */}
      <div
        role="tablist"
        aria-label={isEn ? "AdSeeQ Global v2.0 Modules" : "AdSeeQ Global v2.0 Modülleri"}
        className="mt-10 flex flex-wrap gap-2 border-b pb-4"
        style={{ borderColor: "var(--lp-border)" }}
      >
        {WORKBENCH_TABS.map((tab) => {
          const active = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              id={`lp-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`lp-panel-${tab.key}`}
              onClick={() => setActiveKey(tab.key)}
              className="rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:text-sm"
              style={
                active
                  ? { background: "var(--lp-ink)", color: "var(--lp-canvas)" }
                  : {
                      background: "var(--lp-surface)",
                      color: "var(--lp-ink-soft)",
                      border: "1px solid var(--lp-border)",
                    }
              }
            >
              {pickText(lang, tab.tabLabel)}
            </button>
          );
        })}
      </div>

      {/* Tab Panel */}
      <div
        id={`lp-panel-${current.key}`}
        role="tabpanel"
        aria-labelledby={`lp-tab-${current.key}`}
        className="lp-card mt-8 overflow-hidden rounded-[28px]"
      >
        <div className="grid lg:grid-cols-12">
          {/* Left Copy & Live Telemetry Mock */}
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <div className="lp-mono text-[11px] font-bold tracking-widest" style={{ color: "var(--lp-terracotta)" }}>
                {pickText(lang, current.eyebrow)}
              </div>
              <h3 className="lp-display mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {pickText(lang, current.title)}
              </h3>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: "var(--lp-ink-soft)" }}>
                {pickText(lang, current.summary)}
              </p>

              {/* 3 Metrics Row */}
              <div className="mt-6 grid grid-cols-3 gap-3">
                {current.metrics.map((m) => (
                  <div key={m.value} className="lp-card-muted rounded-xl p-3">
                    <div className="lp-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--lp-ink-muted)" }}>
                      {pickText(lang, m.label)}
                    </div>
                    <div className="lp-mono mt-1 text-sm font-bold sm:text-base">{m.value}</div>
                  </div>
                ))}
              </div>

              {/* Realistic Signal Rows */}
              <div
                className="mt-6 divide-y rounded-2xl border"
                style={{ borderColor: "var(--lp-border)", background: "var(--lp-canvas)" }}
              >
                {current.rows.map((row) => (
                  <div key={row.primary} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold sm:text-sm">{row.primary}</div>
                      <div className="truncate text-xs" style={{ color: "var(--lp-ink-soft)" }}>
                        {row.secondary}
                      </div>
                    </div>
                    <span
                      className="lp-mono shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold"
                      style={{ background: "var(--lp-emerald-soft)", color: "var(--lp-emerald)" }}
                    >
                      {row.tag}
                    </span>
                  </div>
                ))}
              </div>

              {/* Capability bullets */}
              <ul className="mt-6 space-y-2 text-sm" style={{ color: "var(--lp-ink-soft)" }}>
                {current.points.map((pt) => (
                  <li key={pt.en} className="flex items-start gap-2.5">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      className="mt-1 shrink-0"
                      style={{ color: "var(--lp-emerald)" }}
                    >
                      <path
                        d="M3 8.5L6.4 11.8L13 4.5"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{pickText(lang, pt)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 pt-2">
              <Link href={current.href} className="lp-btn-primary">
                <span>{pickText(lang, current.ctaLabel)}</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/register" className="lp-btn-secondary">
                {isEn ? "Try Free Workspace" : "Ücretsiz Başla"}
              </Link>
            </div>
          </div>

          {/* Right Bespoke 3D Showcase — all tab visuals pre-mounted for instant switching */}
          <div
            className="flex items-center justify-center border-t p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0"
            style={{
              borderColor: "var(--lp-border)",
              background: current.key === "mcp" ? "#141518" : "var(--lp-surface-muted)",
            }}
          >
            <div className="lp-tilt-frame w-full overflow-hidden rounded-2xl border" style={{ borderColor: "var(--lp-border)" }}>
              {WORKBENCH_TABS.map((tab) => (
                <img
                  key={tab.key}
                  src={tab.image}
                  alt={pickText(lang, tab.imageAlt)}
                  width={1120}
                  height={840}
                  loading="eager"
                  className={tab.key === activeKey ? "block h-auto w-full object-cover" : "hidden"}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
