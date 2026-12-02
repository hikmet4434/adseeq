"use client";
import Link from "next/link";
import { useState } from "react";
import { SemanticResultCard, similarHref } from "@/components/semantic/semantic-result-card";
import { useT } from "@/lib/i18n";
import type { SemanticResult } from "@/lib/semantic/search";

/** Kart içinde "Benzer reklamlar / Benzerleri" düğmesi ve açılır benzer kayıt şeridi. */
export function SimilarInline({ type, id, targets, labelKey = "semantic.similarAds" }: { type: SemanticResult["type"]; id: string; targets?: SemanticResult["type"][]; labelKey?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<SemanticResult[] | null>(null);
  const [message, setMessage] = useState("");

  async function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (rows) return;
    setBusy(true); setMessage("");
    try {
      const params = new URLSearchParams({ type, targets: (targets || [type]).join(","), limit: "6" });
      const response = await fetch(`/api/semantic/similar/${encodeURIComponent(id)}?${params}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || t("semantic.error"));
      if (data.pending) setMessage(t("semantic.pending"));
      setRows(data.results || []);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : t("semantic.error"));
    } finally { setBusy(false); }
  }

  return (
    <>
      <button type="button" onClick={toggle} className="rounded-lg bg-violet-100 px-2 py-1 text-violet-800">{open ? t("semantic.hideSimilar") : t(labelKey)}</button>
      {open && (
        <div className="mt-3 w-full basis-full border-t border-slate-100 pt-3">
          {busy && <div className="flex gap-3">{[0, 1, 2].map((key) => <div key={key} className="h-32 w-64 shrink-0 animate-pulse rounded-3xl bg-slate-100" />)}</div>}
          {!busy && message && <p className="text-xs font-semibold text-slate-500">{message}</p>}
          {!busy && rows && rows.length === 0 && !message && <p className="text-xs font-semibold text-slate-500">{t("semantic.empty")}</p>}
          {!busy && rows && rows.length > 0 && (
            <>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {rows.map((row) => <div key={`${row.type}-${row.id}`} className="w-72 shrink-0"><SemanticResultCard row={row} compact /></div>)}
              </div>
              <Link href={similarHref({ type, id })} className="mt-1 inline-block text-xs font-bold text-violet-700">{t("semantic.seeAll")}</Link>
            </>
          )}
        </div>
      )}
    </>
  );
}
