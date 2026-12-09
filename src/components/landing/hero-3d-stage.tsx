"use client";

import { useState } from "react";
import type { Lang } from "@/lib/use-lang";

export function Hero3DStage({ lang }: { lang: Lang }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const isEn = lang === "en";

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 7).toFixed(2)),
      ry: Number((px * 8.5).toFixed(2)),
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <div
      className="lp-stage-perspective relative mx-auto w-full max-w-[600px] select-none py-4"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div
        className="lp-stage-frame relative rounded-[28px] border p-3 sm:p-4"
        style={{
          background: "var(--lp-surface)",
          borderColor: "var(--lp-border-strong)",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          boxShadow:
            "0 28px 65px -28px rgba(18, 19, 22, 0.25), 0 2px 6px rgba(18, 19, 22, 0.06)",
        }}
      >
        <div className="relative overflow-hidden rounded-[20px] border" style={{ borderColor: "var(--lp-border)" }}>
          <img
            src="/images/landing/hero-3d-radar.png"
            alt={isEn ? "AdSeeQ 3D intelligence dial and layered ad signal planes" : "AdSeeQ 3D istihbarat kadranı ve katmanlı reklam sinyalleri"}
            width={1200}
            height={900}
            loading="eager"
            className="block h-auto w-full object-cover"
          />

          {/* Top-left floating telemetry card */}
          <div
            className="lp-stage-float lp-card absolute left-3 top-3 rounded-2xl px-3.5 py-2.5 backdrop-blur-md sm:left-4 sm:top-4"
            style={{ background: "rgba(255,255,255,0.92)", color: "#121316" }}
          >
            <div className="lp-mono text-[10px] font-semibold tracking-wider text-[#0F766E]">
              {isEn ? "WINNER SIGNAL · 42D ACTIVE" : "KAZANAN SİNYAL · 42 GÜN"}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs font-extrabold">
              <span>LED Facial Sculptor</span>
              <span className="lp-mono rounded bg-[#121316] px-1.5 py-0.5 text-[10px] text-[#F6F4EF]">
                94/100
              </span>
            </div>
          </div>

          {/* Right-middle floating X-Ray stack chip */}
          <div
            className="lp-stage-float hidden rounded-2xl border px-3.5 py-2.5 sm:block sm:absolute sm:right-4 sm:top-1/2 sm:-translate-y-1/2"
            style={{
              background: "#141518",
              borderColor: "rgba(255,255,255,0.14)",
              color: "#F6F4EF",
            }}
          >
            <div className="lp-mono text-[10px] tracking-wider text-[#2DD4BF]">
              STOREFRONT X-RAY
            </div>
            <div className="mt-1 text-xs font-bold">Shopify · Dawn 14</div>
            <div className="lp-mono mt-0.5 text-[11px] text-[#B8BDC7]">
              Klaviyo · Loox · Triple Whale
            </div>
          </div>

          {/* Bottom-left brief & ROAS card */}
          <div
            className="lp-stage-float lp-card absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 backdrop-blur-md sm:bottom-4 sm:left-4 sm:right-4"
            style={{ background: "rgba(255,255,255,0.94)", color: "#121316" }}
          >
            <div>
              <div className="lp-mono text-[10px] font-semibold tracking-wider text-[#C84B26]">
                {isEn ? "AUTO BRIEF + UNIT MATH" : "OTOMATİK BRİFİNG + ROAS"}
              </div>
              <div className="text-xs font-bold">
                {isEn ? "5 Hooks · 6 UGC Scenes · /brief/live" : "5 Kanca · 6 UGC Sahne · /brief/live"}
              </div>
            </div>
            <div className="lp-mono rounded-lg border border-[#121316]/15 bg-[#F6F4EF] px-2.5 py-1 text-[11px] font-bold">
              BE-ROAS 1.68x
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
