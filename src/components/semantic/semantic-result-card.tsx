"use client";
import Link from "next/link";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import type { SemanticResult } from "@/lib/semantic/search";

const BADGE_STYLES: Record<SemanticResult["type"], string> = {
  ad: "bg-violet-50 text-violet-700",
  tiktok_product: "bg-fuchsia-50 text-fuchsia-700",
  store_product: "bg-sky-50 text-sky-700"
};

const TIER_STYLES: Record<string, string> = {
  KAZANAN: "bg-emerald-100 text-emerald-800",
  POTANSIYEL: "bg-amber-100 text-amber-800",
  TEST: "bg-slate-100 text-slate-700"
};

const TIER_LABELS: Record<string, { tr: string; en: string }> = {
  KAZANAN: { tr: "Kazanan", en: "Winner" },
  POTANSIYEL: { tr: "Potansiyel", en: "Potential" },
  TEST: { tr: "Test aşamasında", en: "Testing" }
};

function fmt(value: number | null | undefined) {
  return typeof value === "number" ? value.toLocaleString("tr-TR") : "—";
}

export function similarHref(row: Pick<SemanticResult, "type" | "id">) {
  return `/dashboard/similar?type=${row.type}&id=${encodeURIComponent(row.id)}`;
}

export function SemanticResultCard({ row, onFindSimilar, compact = false }: { row: SemanticResult; onFindSimilar?: (row: SemanticResult) => void; compact?: boolean }) {
  const t = useT();
  const [lang] = useLang();
  const m = row.metrics;
  const scorePct = row.score === null ? null : Math.max(0, Math.min(100, Math.round(row.score * 100)));
  const media = row.type === "ad"
    ? <AdCreativeMedia creative={row.creative as never} adLibraryUrl={row.adLibraryUrl} className={compact ? "h-24 w-24 shrink-0 rounded-2xl object-cover" : "h-44 w-full rounded-2xl object-cover"} />
    : row.imageUrl
      ? <img src={row.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className={compact ? "h-24 w-24 shrink-0 rounded-2xl object-cover" : "h-44 w-full rounded-2xl object-cover"} />
      : <div className={`${compact ? "h-24 w-24 shrink-0" : "h-44 w-full"} grid place-items-center rounded-2xl bg-slate-100 text-xs font-semibold text-slate-400`}>{t("ads.noCreative")}</div>;

  return (
    <Card className={`relative overflow-hidden ${compact ? "p-3" : ""}`}>
      {row.locked && <div className="absolute inset-0 z-10 grid place-items-center bg-white/70 backdrop-blur-[2px]"><Link href="/pricing" className="rounded-2xl bg-violet-700 px-5 py-3 text-sm font-black text-white">{t("semantic.locked")}</Link></div>}
      <div className={row.locked ? "locked-blur" : ""}>
        <div className={compact ? "flex gap-3" : ""}>
          {media}
          <div className={compact ? "min-w-0 flex-1" : "mt-4"}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${BADGE_STYLES[row.type]}`}>{t(`semantic.badge.${row.type}`)}</span>
              {m.tier && <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${TIER_STYLES[m.tier]}`}>{TIER_LABELS[m.tier]?.[lang] || m.tier}</span>}
              {m.isBestSeller && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800">{t("semantic.metric.bestSeller")}</span>}
              {scorePct !== null && <span className="ml-auto rounded-full bg-slate-950 px-2.5 py-0.5 text-xs font-black text-white" title={row.matched ? t(`semantic.matched.${row.matched}`) : undefined}>%{scorePct} {t("semantic.similarity")}</span>}
            </div>
            <div className="mt-2 truncate font-black text-slate-900">{row.title}</div>
            {row.subtitle && <div className="truncate text-sm font-semibold text-slate-500">{row.subtitle}{row.countries.length ? ` · ${row.countries.slice(0, 4).join(", ")}` : ""}</div>}
          </div>
        </div>

        {!compact && row.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{row.description}</p>}

        <div className={`mt-3 grid gap-2 text-center text-xs ${compact ? "grid-cols-3" : "grid-cols-3"}`}>
          {row.type === "ad" ? (
            <>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{m.winnerScore ?? "—"}</b><span className="text-slate-400">/100</span><br />{t("semantic.metric.score")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{m.daysRunning ?? "—"}</b><br />{t("semantic.metric.days")} · {m.status === "ACTIVE" ? t("semantic.metric.active") : t("semantic.metric.inactive")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{m.variantCount ?? 1}</b><br />{t("semantic.metric.variants")}</div>
            </>
          ) : row.type === "tiktok_product" ? (
            <>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{m.price != null ? `${m.price} ${m.currency || ""}` : "—"}</b><br />{t("semantic.metric.price")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{fmt(m.soldCount)}</b><br />{t("semantic.metric.sales")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{row.performance}</b><br />{t("semantic.metric.opportunity")}</div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{m.price != null ? `${m.price} ${m.currency || ""}` : "—"}</b><br />{t("semantic.metric.price")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{fmt(m.storeRevenue30dMax)}</b><br />{t("semantic.metric.storeRevenue")}</div>
              <div className="rounded-xl bg-slate-50 p-2"><b className="text-base">{row.performance}</b><br />{t("semantic.metric.performance")}</div>
            </>
          )}
        </div>

        {!compact && m.reasons && m.reasons.length > 0 && <ul className="mt-3 space-y-1 text-xs text-slate-600">{m.reasons.slice(0, 3).map((reason) => <li key={reason}>• {reason}</li>)}</ul>}

        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          {onFindSimilar
            ? <button type="button" onClick={() => onFindSimilar(row)} className="rounded-lg bg-violet-100 px-2 py-1 text-violet-800">{t("semantic.findSimilar")}</button>
            : <Link href={similarHref(row)} className="rounded-lg bg-violet-100 px-2 py-1 text-violet-800">{t("semantic.findSimilar")}</Link>}
          {row.type === "ad" && row.externalUrl && <a href={row.externalUrl} target="_blank" rel="noreferrer noopener" className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">{t("semantic.openLanding")}</a>}
          {row.type === "ad" && row.adLibraryUrl && <a href={row.adLibraryUrl} target="_blank" rel="noreferrer noopener" className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">{t("semantic.openLibrary")}</a>}
          {row.type !== "ad" && row.externalUrl && <a href={row.externalUrl} target="_blank" rel="noreferrer noopener" className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">{t("semantic.openProduct")}</a>}
          {row.detailHref && <Link href={row.detailHref} className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">{t("semantic.openStore")}</Link>}
        </div>
      </div>
    </Card>
  );
}
