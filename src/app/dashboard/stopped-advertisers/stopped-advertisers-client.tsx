"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import type { AD_COUNTRIES } from "@/lib/countries";
import { outreachMessage, stoppedAdvertisersCsv, type StoppedAdvertiser } from "@/lib/stopped-advertisers";
import { useLang } from "@/lib/use-lang";

type ContactResult = {
  brandPageId: string;
  website: string | null;
  emails: string[];
  phones: string[];
  socials: string[];
  source: string | null;
};

function downloadCsv(rows: any[]) {
  const normalized: StoppedAdvertiser[] = rows
    .filter((r) => !r.isLocked)
    .map((r) => ({
      brandPageId: r.brandPageId || r.id,
      brandName: r.brandName || r.name || "Brand",
      brandLogoUrl: r.brandLogoUrl || null,
      brandPageUrl: r.brandPageUrl || null,
      website: r.website || r.websiteDomain || null,
      totalAds: r.totalAds ?? 0,
      longestRunDays: r.longestRunDays ?? r.maxDaysRunning ?? 0,
      lastAdEndedAt: r.lastAdEndedAt ? new Date(r.lastAdEndedAt) : null,
      daysSinceStopped: r.daysSinceStopped ?? null,
      countries: r.countries || [],
      sampleHeadline: r.sampleHeadline || null,
      emails: r.emails || r.contactEmails || [],
      phones: r.phones || r.contactPhones || [],
      socials: r.socials || r.contactSocials || [],
      contactCheckedAt: r.contactCheckedAt ? new Date(r.contactCheckedAt) : null,
      leadScore: r.leadScore ?? 0,
    }));
  const csv = stoppedAdvertisersCsv(normalized);
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `stopped-advertisers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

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
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openOutreachId, setOpenOutreachId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function lookupContacts(brandPageId: string, force = false): Promise<boolean> {
    setLoadingId(brandPageId);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/stopped-advertisers/contacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brandPageIds: [brandPageId], force }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msgMap: Record<string, string> = {
          PLAN_REQUIRED: lang === "en" ? "Contact lookup requires a paid plan." : "İletişim bilgisi bulma için ücretli plan gerekir.",
          API_CREDITS_EXCEEDED: lang === "en" ? "Monthly API credit limit reached." : "Aylık API kredi limitine ulaşıldı.",
          RATE_LIMITED: lang === "en" ? "Rate limited, please retry shortly." : "Çok fazla istek gönderildi, biraz bekleyin.",
        };
        setErrorMsg(msgMap[json.error] || json.error || "Lookup failed");
        return false;
      }
      const match = (json.data as ContactResult[])?.[0];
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
                  contactCheckedAt: new Date().toISOString(),
                }
              : r
          )
        );
      }
      return true;
    } finally {
      setLoadingId(null);
    }
  }

  async function findAllContacts() {
    setErrorMsg(null);
    const targets = rows.filter((r) => !r.isLocked && !r.contactCheckedAt).slice(0, 20);
    setBulk({ done: 0, total: targets.length });
    for (const [idx, row] of targets.entries()) {
      const keepGoing = await lookupContacts(row.brandPageId || row.id);
      setBulk({ done: idx + 1, total: targets.length });
      if (!keepGoing) break;
    }
    setBulk(null);
  }

  function copyOutreach(row: any) {
    const text = outreachMessage({
      brandName: row.brandName || "Brand",
      totalAds: row.totalAds ?? 1,
      daysSinceStopped: row.daysSinceStopped ?? null,
    });
    navigator.clipboard?.writeText(text).then(() => {
      const id = row.brandPageId || row.id;
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => undefined);
  }

  const unchecked = rows.filter((r) => !r.isLocked && !r.contactCheckedAt).length;
  const withEmail = rows.filter((r) => (r.emails?.length || r.contactEmails?.length || 0) > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            ⏸️ {lang === "en" ? "Agency Lead Intelligence" : "Ajans Lead İstihbaratı"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Stopped Advertisers Lead Finder" : "Reklamı Durmuş Markalar"}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            {lang === "en"
              ? `Scanned ${brandCount.toLocaleString()} advertiser pages to surface brands that paused active ads — extract verified emails, phones, socials & export CSV.`
              : `${brandCount.toLocaleString()} marka arasından aktif reklamını durdurmuş olanları keşfedin, iletişim bilgilerini toplu çıkarın ve CSV indirin.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isPaid && (
            <button
              type="button"
              disabled={Boolean(bulk) || unchecked === 0}
              onClick={findAllContacts}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              {bulk
                ? `${lang === "en" ? "Finding" : "Aranıyor"} ${bulk.done}/${bulk.total}`
                : lang === "en"
                ? `Bulk Extract Contacts (${Math.min(unchecked, 20)})`
                : `Toplu İletişim Bul (${Math.min(unchecked, 20)})`}
            </button>
          )}
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => downloadCsv(rows)}
            className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-40"
          >
            ⬇ {lang === "en" ? "Download CSV" : "CSV İndir"}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <div className="text-xs font-bold text-slate-400">{lang === "en" ? "Brands Checked" : "İncelenen Marka"}</div>
          <div className="mt-1 text-2xl font-black">{brandCount}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold text-slate-400">{lang === "en" ? "Paused Advertisers" : "Durdurulmuş"}</div>
          <div className="mt-1 text-2xl font-black text-indigo-700">{rows.length}</div>
        </Card>
        <Card>
          <div className="text-xs font-bold text-slate-400">{lang === "en" ? "Paused ≤30d" : "Son 30 Günde Durmuş"}</div>
          <div className="mt-1 text-2xl font-black text-emerald-600">
            {rows.filter((r) => r.daysSinceStopped !== null && r.daysSinceStopped <= 30).length}
          </div>
        </Card>
        <Card>
          <div className="text-xs font-bold text-slate-400">{lang === "en" ? "With Emails" : "E-postası Bulunan"}</div>
          <div className="mt-1 text-2xl font-black text-sky-600">{withEmail}</div>
        </Card>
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
                ? "Contact extraction (5 credits per lookup) & full CSV require a paid plan."
                : "İletişim bilgisi çıkarma (sorgu başı 5 kredi) ve tam CSV ücretli plan gerektirir."}
            </span>
            <Link href="/pricing" className="rounded-xl bg-slate-950 px-4 py-2 font-black text-white">
              {lang === "en" ? "Upgrade Plan →" : "Planı Yükselt →"}
            </Link>
          </div>
        </Card>
      )}

      {errorMsg && <p className="text-xs font-bold text-rose-600">{errorMsg}</p>}

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{lang === "en" ? "Brand / Domain" : "Marka / Domain"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Paused Ads & Score" : "Durdurulan & Skor"}</th>
              <th className="px-4 py-3">{lang === "en" ? "Contacts Extracted" : "İletişim Bilgileri"}</th>
              <th className="px-4 py-3 text-right">{lang === "en" ? "Actions" : "İşlemler"}</th>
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
                const website = r.website || r.websiteDomain || r.domain || "";
                const emails: string[] = r.emails || r.contactEmails || [];
                const phones: string[] = r.phones || r.contactPhones || [];
                const socials: string[] = r.socials || r.contactSocials || [];
                const totalPaused = r.totalAds ?? r.inactiveCount ?? 0;
                const histDays = r.longestRunDays ?? r.maxDaysRunning ?? 0;
                const msgOpen = openOutreachId === id;

                return (
                  <tr key={id || idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top">
                      <div className="font-black text-slate-900">{r.brandName || r.name || "Brand"}</div>
                      {website ? (
                        <a
                          href={/^https?:\/\//.test(website) ? website : `https://${website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          {website} ↗
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top font-bold">
                      <div>
                        {totalPaused} inactive · {histDays}d hist
                      </div>
                      <div className="mt-0.5 text-[11px] text-indigo-700">
                        {lang === "en" ? "Lead Score:" : "Lead Skoru:"} {r.leadScore ?? 0}/100
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-slate-600">
                      <div className="flex flex-wrap gap-1.5">
                        {emails.map((email) => (
                          <a
                            key={email}
                            href={`mailto:${email}`}
                            className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800 hover:underline"
                          >
                            {email}
                          </a>
                        ))}
                        {phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone}`}
                            className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-700"
                          >
                            {phone}
                          </a>
                        ))}
                        {socials.slice(0, 2).map((s) => (
                          <a
                            key={s}
                            href={s}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 hover:underline"
                          >
                            Social ↗
                          </a>
                        ))}
                        {emails.length === 0 && phones.length === 0 && socials.length === 0 && "—"}
                      </div>
                      {msgOpen && (
                        <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-100 p-2.5 text-[11px] text-slate-700">
                          {outreachMessage({
                            brandName: r.brandName || "Brand",
                            totalAds: totalPaused,
                            daysSinceStopped: r.daysSinceStopped ?? null,
                          })}
                        </pre>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      {r.isLocked ? (
                        <span className="text-slate-400">🔒</span>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={loadingId === id}
                            onClick={() => lookupContacts(id)}
                            className="rounded-xl bg-slate-950 px-3 py-1.5 text-[11px] font-black text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            {loadingId === id ? "..." : lang === "en" ? "Extract Contacts" : "İletişim Bul"}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyOutreach(r)}
                            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                          >
                            {copiedId === id ? "Copied ✓" : lang === "en" ? "Outreach" : "Teklif"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenOutreachId(msgOpen ? null : id)}
                            className="rounded-xl border border-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-500"
                            title={lang === "en" ? "Preview template" : "Şablonu önizle"}
                          >
                            {msgOpen ? "▲" : "▼"}
                          </button>
                        </div>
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
