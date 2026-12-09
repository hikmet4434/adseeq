"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import type { AD_COUNTRIES } from "@/lib/countries";
import { useLang } from "@/lib/use-lang";

export function StoppedAdvertisersClient({
  q = "",
  country = "ALL",
  countries = [],
  rows: initialRows = [],
  isPaid = true,
  brandCount = 0,
}: {
  q?: string;
  country?: string;
  countries?: typeof AD_COUNTRIES | readonly any[];
  rows?: any[];
  isPaid?: boolean;
  brandCount?: number;
}) {
  const [lang] = useLang();
  const [rows, setRows] = useState<any[]>(initialRows);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function lookupContacts(brandPageId: string) {
    setLoadingId(brandPageId);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/stopped-advertisers/contacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brandPageIds: [brandPageId], force: false }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json.error === "PLAN_REQUIRED"
            ? lang === "en"
              ? "Contact lookup requires a paid plan."
              : "İletişim bilgisi bulma için ücretli plan gerekir."
            : json.error || "Lookup failed"
        );
        return;
      }
      const match = json.data?.[0];
      if (match) {
        setRows((prev) =>
          prev.map((r) =>
            (r.brandPageId || r.id) === brandPageId
              ? {
                  ...r,
                  website: match.website || r.website || r.websiteDomain,
                  websiteDomain: match.website || r.websiteDomain || r.website,
                  emails: match.emails || [],
                  contactEmails: match.emails || [],
                  phones: match.phones || [],
                  contactPhones: match.phones || [],
                  socials: match.socials || [],
                  contactSocials: match.socials || [],
                }
              : r
          )
        );
      }
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
          ⏸️ {lang === "en" ? "Agency Lead Intelligence" : "Ajans Lead İstihbaratı"}
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight">
          {lang === "en" ? "Stopped Advertisers Lead Finder" : "Reklamı Durmuş Markalar"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {lang === "en"
            ? `Scanned ${brandCount.toLocaleString()} advertiser pages to surface brands that paused active ads — extract verified emails, phones & socials.`
            : `${brandCount.toLocaleString()} marka arasından aktif reklamını durdurmuş olanları keşfedin ve iletişim bilgilerini çıkarın.`}
        </p>
      </div>

      {/* Filters */}
      <Card>
        <form method="GET" action="/dashboard/stopped-advertisers" className="grid gap-3 sm:grid-cols-[1fr_220px_auto]">
          <input
            name="q"
            defaultValue={q}
            placeholder={lang === "en" ? "Brand name or domain..." : "Marka adı veya domain..."}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <select
            name="country"
            defaultValue={country}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            {(countries as readonly [string, string][]).map(([code, label]) => (
              <option key={code} value={code}>
                {lang === "en" && code === "ALL" ? "All Countries" : label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-slate-950 px-5 py-2 text-xs font-black text-white hover:bg-slate-800"
          >
            {lang === "en" ? "Filter Leads" : "Lead Filtrele"}
          </button>
        </form>
      </Card>

      {!isPaid && (
        <Card className="border-amber-200 bg-amber-50">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-amber-900">
              {lang === "en"
                ? "Contact extraction (5 credits per lookup) requires a paid plan."
                : "İletişim bilgisi çıkarma (sorgu başı 5 kredi) ücretli plan gerektirir."}
            </span>
            <Link href="/pricing" className="rounded-xl bg-slate-950 px-4 py-2 font-black text-white">
              {lang === "en" ? "Upgrade Plan →" : "Planı Yükselt →"}
            </Link>
          </div>
        </Card>
      )}

      {errorMsg && <p className="text-xs font-bold text-rose-600">{errorMsg}</p>}

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{lang === "en" ? "Brand / Domain" : "Marka / Domain"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Paused Ads" : "Durdurulan"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Contacts Extracted" : "İletişim"}</th>
              <th className="px-4 py-3 text-right">{lang === "en" ? "Action" : "İşlem"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  {lang === "en"
                    ? "No stopped advertisers matching current filters."
                    : "Filtrelere uygun reklamı durmuş marka bulunamadı."}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const id = r.brandPageId || r.id;
                const website = r.website || r.websiteDomain || r.domain || "—";
                const emails: string[] = r.emails || r.contactEmails || [];
                const phones: string[] = r.phones || r.contactPhones || [];
                const totalPaused = r.totalAds ?? r.inactiveCount ?? r.inactiveAds ?? 0;
                const histDays = r.maxDaysRunning ?? r.maxDays ?? 0;
                return (
                  <tr key={id || idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-black text-slate-900">{r.brandName || r.name || "Brand"}</div>
                      <div className="text-[11px] text-slate-500">{website}</div>
                    </td>
                    <td className="px-4 py-3 font-bold">
                      {totalPaused} inactive · {histDays}d hist
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {emails.length > 0 ? emails.join(", ") : "—"}
                      {phones.length > 0 ? ` · ${phones[0]}` : ""}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.isLocked ? (
                        <span className="text-slate-400">🔒</span>
                      ) : (
                        <button
                          type="button"
                          disabled={loadingId === id}
                          onClick={() => lookupContacts(id)}
                          className="rounded-xl bg-slate-950 px-3 py-1.5 text-[11px] font-black text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {loadingId === id
                            ? "..."
                            : lang === "en"
                            ? "Extract Contacts"
                            : "İletişim Bul"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
