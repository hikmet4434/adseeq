"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const RESULT_LIMIT = 10;
const RESULT_OPTIONS = [10, 25, 50, 100];

export function ApifyEmptySearch({ query, country, mediaType, matchMode, status, planLimit, existingCount = 0 }: { query: string; country: string; mediaType: string; matchMode: "ALL_WORDS" | "EXACT_PHRASE"; status: "ACTIVE" | "INACTIVE" | "ALL"; planLimit: number; existingCount?: number }) {
  const router = useRouter();
  const t = useT();
  const [lang] = useLang();
  const [maxResults, setMaxResults] = useState(RESULT_LIMIT);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  useEffect(() => {
    if (!busy) { setWaitSeconds(0); return; }
    const startedAt = Date.now();
    const interval = window.setInterval(() => setWaitSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(interval);
  }, [busy]);

  function formatProviderIssue(code: string, isEn: boolean, maxAllowed?: number) {
    if (code === "UPGRADE_REQUIRED") {
      return isEn ? "Live Meta scanning requires a paid plan (UPGRADE_REQUIRED)." : "Canlı Meta taraması ücretli plan gerektirir (UPGRADE_REQUIRED).";
    }
    if (code === "PLAN_LIMIT_EXCEEDED") {
      return isEn
        ? `Plan scan result limit exceeded${maxAllowed ? ` (max ${maxAllowed})` : ""}.`
        : `Plan sonuç sınırı aşıldı${maxAllowed ? ` (en fazla ${maxAllowed})` : ""}.`;
    }
    if (code === "DAILY_QUOTA_EXCEEDED") {
      return isEn ? "Daily live search quota exhausted (DAILY_QUOTA_EXCEEDED)." : "Günlük canlı arama kotanız doldu (DAILY_QUOTA_EXCEEDED).";
    }
    if (code === "API_CREDITS_EXCEEDED") {
      return isEn ? "Monthly API credits exhausted (API_CREDITS_EXCEEDED)." : "Aylık API krediniz doldu (API_CREDITS_EXCEEDED).";
    }
    if (code === "APIFY_USAGE_LIMIT") {
      return isEn
        ? "Apify monthly credit limit exceeded — text ads may still be fetched without videos (APIFY_USAGE_LIMIT)."
        : "Apify aylık kredi limiti dolmuş (APIFY_USAGE_LIMIT). Apify kredisi eklenene kadar videolar çekilemez.";
    }
    if (code === "APIFY_INVALID_TOKEN" || code === "APIFY_FORBIDDEN") {
      return isEn
        ? `Apify API token invalid or unauthorized (${code}).`
        : `Apify API anahtarı geçersiz veya yetkisiz (${code}).`;
    }
    if (code === "APIFY_ACTOR_NOT_FOUND" || code === "APIFY_ACTOR_INVALID") {
      return isEn
        ? `Apify scraper actor unavailable (${code}).`
        : `Apify tarama aktörü bulunamadı (${code}).`;
    }
    if (code === "APIFY_NOT_CONFIGURED" || code === "META_NOT_CONFIGURED") {
      return isEn
        ? `Live scan provider API key missing (${code}).`
        : `Canlı tarama sağlayıcı API anahtarı eksik (${code}).`;
    }
    if (code === "APIFY_TIMEOUT" || code === "META_TIMEOUT") {
      return isEn
        ? `Live scan timed out; please retry with fewer results (${code}).`
        : `Canlı tarama zaman aşımına uğradı; daha az sonuçla tekrar deneyin (${code}).`;
    }
    if (code.startsWith("META_API_")) {
      return isEn
        ? `Meta Ad Library token/API error (${code}).`
        : `Meta Reklam Kütüphanesi API/token hatası (${code}).`;
    }
    return isEn ? `Live ad scan failed (${code}).` : `${t("apifyEmpty.scanFailed")} (${code})`;
  }

  async function importFromApify() {
    setBusy(true);
    setMessage("");
    const isEn = lang === "en";
    try {
      const response = await fetch("/api/ads/import-apify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          searchTerm: query,
          country,
          mediaType,
          matchMode,
          status,
          maxResults
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const codes = [data.apifyError, data.metaError].filter((v): v is string => typeof v === "string" && v.length > 0);
        const primaryCode = String(data.error || codes[0] || `HTTP_${response.status}`);
        const detail = formatProviderIssue(primaryCode, isEn, data.maxResults);
        const extra = codes.filter((c) => c !== primaryCode);
        throw new Error(extra.length ? `${detail} [${extra.join(", ")}]` : detail);
      }

      setError(false);
      const prepared = data.mediaEnriched ?? data.imported ?? 0;
      const baseMsg = prepared > 0
        ? t("apifyEmpty.successPrepared", { received: data.received, relevant: data.relevant, prepared })
        : t("apifyEmpty.successNoCreative", { received: data.received, relevant: data.relevant });
      const warningCode = data.mediaWarning || data.metaWarning;
      setMessage(
        warningCode
          ? `${baseMsg} ⚠️ ${formatProviderIssue(String(warningCode), isEn)}`
          : baseMsg
      );
      router.refresh();
    } catch (caught) {
      setError(true);
      setMessage(caught instanceof Error && caught.message ? caught.message : t("apifyEmpty.scanFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/60 p-8 text-center md:col-span-2 xl:col-span-3">
      <h2 className="text-xl font-black">{existingCount > 0 ? t("apifyEmpty.bringMore", { query }) : t("apifyEmpty.noneFound", { query })}</h2>
      <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
        {existingCount > 0
          ? t("apifyEmpty.showingExisting", { count: existingCount })
          : t("apifyEmpty.dbFirst")}
      </p>
      <div className="mx-auto mt-5 flex max-w-sm gap-2">
        <label className="sr-only" htmlFor="apify-result-count">{t("apifyEmpty.resultCount")}</label>
        <select
          id="apify-result-count"
          value={maxResults}
          disabled={busy}
          onChange={(event) => setMaxResults(Number(event.target.value))}
          className="min-w-0 flex-1 rounded-2xl border border-violet-200 bg-white px-4 py-3 font-bold"
        >
          {RESULT_OPTIONS.filter((count) => count <= planLimit).map((count) => <option key={count} value={count}>{t("apifyEmpty.adsCount", { count })}</option>)}
        </select>
        <button
          type="button"
          disabled={busy || planLimit === 0}
          onClick={importFromApify}
          className="rounded-2xl bg-violet-700 px-5 py-3 font-black text-white disabled:cursor-wait disabled:opacity-50"
        >
          {busy ? (waitSeconds >= 8 ? t("apifyEmpty.preparingVideos") : t("apifyEmpty.scanningMeta")) : planLimit === 0 ? t("apifyEmpty.upgradePlan") : existingCount > 0 ? t("apifyEmpty.bringMoreBtn") : t("apifyEmpty.bring")}
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">{t("apifyEmpty.liveMeta")} · {country === "ALL" ? t("apifyEmpty.allWorld") : country} · {mediaType === "ALL" ? t("apifyEmpty.allMedia") : mediaType} · {matchMode === "EXACT_PHRASE" ? t("apifyEmpty.exactPhrase") : t("apifyEmpty.allWords")} · {t("apifyEmpty.planLimit")}: {planLimit || t("apifyEmpty.noAccess")} </p>
      {busy && <p className="mt-2 text-xs font-semibold text-violet-700">{t("apifyEmpty.busyNote")}</p>}
      {message && (
        <p
          className={`mt-3 text-sm font-semibold ${
            error
              ? "text-rose-600"
              : message.includes("⚠️")
              ? "text-amber-700"
              : "text-emerald-700"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
