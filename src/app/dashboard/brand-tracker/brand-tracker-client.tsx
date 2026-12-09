"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type BrandSummary = {
  id: string;
  name: string;
  source: string;
  websiteDomain: string | null;
  country: string | null;
  niche: string | null;
  fbLikes: number | null;
  igFollowers: number | null;
  adsCount: number;
  imageCount: number;
  videoCount: number;
  carouselCount: number;
  totalSpendMax: number;
  maxDays: number;
  sources: Record<string, number>;
  store: { id: string; name: string; domain: string; estRevenue30dMax: number | null } | null;
};

type TrackedBrandItem = {
  id: string;
  brandPageId: string;
  folderName: string | null;
  notes: string | null;
  createdAt: string;
  brand: BrandSummary;
};

type BrandAlertItem = {
  id: string;
  adId: string;
  type: string;
  title: string;
  readAt: string | null;
  createdAt: string;
  brandName: string;
  brandDomain: string | null;
};

type LanderMini = {
  id: string;
  url: string;
  domain: string;
  title: string | null;
  pageType: string;
  activeAdsCount: number;
};

export function BrandTrackerClient({
  query,
  brands,
  tracked: initialTracked,
  alerts: initialAlerts,
  landers,
  initialTrackedByBrand,
  limit,
}: {
  query: string;
  brands: BrandSummary[];
  tracked: TrackedBrandItem[];
  alerts: BrandAlertItem[];
  landers: LanderMini[];
  initialTrackedByBrand: Record<string, { id: string; folderName: string | null; notes: string | null }>;
  limit: number | null;
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const router = useRouter();

  const [tab, setTab] = useState<"tracked" | "activity" | "leaderboard" | "insights">("tracked");
  const [trackedMap, setTrackedMap] = useState<Record<string, { id: string; folderName: string | null; notes: string | null }>>(
    initialTrackedByBrand
  );
  const [trackedList, setTrackedList] = useState<TrackedBrandItem[]>(initialTracked);
  const [alerts, setAlerts] = useState<BrandAlertItem[]>(initialAlerts);
  const [folderFilter, setFolderFilter] = useState<string>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [folderInput, setFolderInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [busyBrandId, setBusyBrandId] = useState<string | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);

  const trackedCount = trackedList.length;
  const unreadAlerts = alerts.filter((a) => !a.readAt).length;
  const folders = Array.from(
    new Set(trackedList.map((t) => t.folderName).filter((f): f is string => Boolean(f && f.trim())))
  );

  const visibleTracked =
    folderFilter === "ALL"
      ? trackedList
      : folderFilter === "UNASSIGNED"
      ? trackedList.filter((t) => !t.folderName)
      : trackedList.filter((t) => t.folderName === folderFilter);

  async function toggleFollow(brand: BrandSummary) {
    setBusyBrandId(brand.id);
    setLimitError(null);
    const existing = trackedMap[brand.id];
    try {
      if (existing) {
        const res = await fetch(`/api/tracked-brands/${existing.id}`, { method: "DELETE" });
        if (res.ok) {
          setTrackedMap((prev) => {
            const next = { ...prev };
            delete next[brand.id];
            return next;
          });
          setTrackedList((prev) => prev.filter((item) => item.brandPageId !== brand.id));
        }
      } else {
        const res = await fetch("/api/tracked-brands", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ brandPageId: brand.id }),
        });
        const json = await res.json();
        if (!res.ok) {
          if (json.upgradeRequired) {
            setLimitError(
              lang === "en"
                ? "Followed brand limit reached for your plan."
                : "Planınızın marka takip limiti doldu."
            );
          }
          return;
        }
        if (json.data?.id) {
          const entry = { id: json.data.id, folderName: json.data.folderName ?? null, notes: json.data.notes ?? null };
          setTrackedMap((prev) => ({ ...prev, [brand.id]: entry }));
          setTrackedList((prev) => [
            {
              id: json.data.id,
              brandPageId: brand.id,
              folderName: null,
              notes: null,
              createdAt: new Date().toISOString(),
              brand,
            },
            ...prev,
          ]);
        }
      }
      router.refresh();
    } finally {
      setBusyBrandId(null);
    }
  }

  async function saveMetadata(trackedId: string, brandPageId: string) {
    const res = await fetch(`/api/tracked-brands/${trackedId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        folderName: folderInput.trim() || null,
        notes: notesInput.trim() || null,
      }),
    });
    if (res.ok) {
      const fVal = folderInput.trim() || null;
      const nVal = notesInput.trim() || null;
      setTrackedList((prev) =>
        prev.map((item) => (item.id === trackedId ? { ...item, folderName: fVal, notes: nVal } : item))
      );
      setTrackedMap((prev) => ({
        ...prev,
        [brandPageId]: { id: trackedId, folderName: fVal, notes: nVal },
      }));
      setEditingId(null);
    }
  }

  async function markAlertsRead(id?: string) {
    await fetch("/api/brand-alerts", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAllRead: true }),
    });
    const nowIso = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) => (id ? (a.id === id ? { ...a, readAt: a.readAt || nowIso } : a) : { ...a, readAt: a.readAt || nowIso }))
    );
  }

  const leaderboard = [...brands].sort((a, b) => b.adsCount - a.adsCount || b.totalSpendMax - a.totalSpendMax);

  const totalMedia = trackedList.reduce(
    (acc, t) => {
      acc.image += t.brand.imageCount;
      acc.video += t.brand.videoCount;
      acc.carousel += t.brand.carouselCount;
      return acc;
    },
    { image: 0, video: 0, carousel: 0 }
  );
  const mediaDenom = Math.max(1, totalMedia.image + totalMedia.video + totalMedia.carousel);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🏷️ {lang === "en" ? "Brand Intelligence" : "Marka İstihbaratı"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Brand Tracker" : "Marka Takibi"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Organize followed competitors into folders, inspect media mix ratios, and monitor launch alerts."
              : "Takip ettiğiniz rakipleri klasörleyin, kreatif format dağılımını ve yeni reklam alarmlarını izleyin."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-black">
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
            {trackedCount} / {limit ?? "∞"} {lang === "en" ? "Followed" : "Takip"}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">
            {unreadAlerts} {lang === "en" ? "Unread Alerts" : "Okunmamış Alarm"}
          </div>
        </div>
      </div>

      {limitError && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
          {limitError}
        </div>
      )}

      {/* 4 Sub-tabs (WinningHunter structure) */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["tracked", `${lang === "en" ? "Tracked Brands" : "Takip Edilen Markalar"} (${trackedCount})`],
            ["activity", `${lang === "en" ? "Activity Feed" : "Aktivite Akışı"} (${alerts.length})`],
            ["leaderboard", `${lang === "en" ? "Brand Leaderboard" : "Marka Lider Tablosu"} (${leaderboard.length})`],
            ["insights", lang === "en" ? "Creative Mix & Funnel Insights" : "Kreatif & Huni İçgörüleri"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              tab === key
                ? "bg-slate-950 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "tracked" && (
        <div className="space-y-6">
          {/* Folder Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFolderFilter("ALL")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                folderFilter === "ALL" ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {lang === "en" ? "All Folders" : "Tüm Klasörler"}
            </button>
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  folderFilter === f ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                📁 {f}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFolderFilter("UNASSIGNED")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                folderFilter === "UNASSIGNED"
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {lang === "en" ? "Unassigned" : "Klasörsüz"}
            </button>
          </div>

          {visibleTracked.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-sm text-slate-500">
                {lang === "en"
                  ? "No tracked brands in this view yet. Follow any brand below to monitor its ad launches and creative mix."
                  : "Henüz bu klasörde takip edilen marka yok. Aşağıdan marka takibe alın."}
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleTracked.map((item) => {
                const b = item.brand;
                const totalM = Math.max(1, b.imageCount + b.videoCount + b.carouselCount);
                const imgPct = Math.round((b.imageCount / totalM) * 100);
                const vidPct = Math.round((b.videoCount / totalM) * 100);
                const carPct = Math.max(0, 100 - imgPct - vidPct);
                const isEditing = editingId === item.id;

                return (
                  <Card key={item.id} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-black text-slate-900">{b.name}</h3>
                          {item.folderName && (
                            <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-black text-indigo-700">
                              📁 {item.folderName}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {b.websiteDomain || "—"} {b.niche ? `· ${b.niche}` : ""} {b.country ? `· ${b.country}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyBrandId === b.id}
                        onClick={() => toggleFollow(b)}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        {lang === "en" ? "Unfollow" : "Takibi Bırak"}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-xl bg-slate-50 p-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {lang === "en" ? "Ads" : "Reklam"}
                        </div>
                        <div className="font-black">{b.adsCount}</div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {lang === "en" ? "Max Days" : "Maks Gün"}
                        </div>
                        <div className="font-black">{b.maxDays}d</div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {lang === "en" ? "Store Rev" : "Mağaza Ciro"}
                        </div>
                        <div className="font-black">
                          {b.store?.estRevenue30dMax ? formatMoney(b.store.estRevenue30dMax, currency, { compact: true }) : "—"}
                        </div>
                      </div>
                    </div>

                    {/* Media Mix Bar (Video / Image / Carousel) */}
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-500">
                        <span>{lang === "en" ? "Creative Mix" : "Kreatif Dağılım"}</span>
                        <span>
                          Video {vidPct}% · Image {imgPct}% · Carousel {carPct}%
                        </span>
                      </div>
                      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="bg-indigo-600" style={{ width: `${vidPct}%` }} />
                        <div className="bg-emerald-500" style={{ width: `${imgPct}%` }} />
                        <div className="bg-amber-400" style={{ width: `${carPct}%` }} />
                      </div>
                    </div>

                    {item.notes && !isEditing && (
                      <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">{item.notes}</p>
                    )}

                    {isEditing ? (
                      <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <input
                          value={folderInput}
                          onChange={(e) => setFolderInput(e.target.value)}
                          placeholder={lang === "en" ? "Folder name (e.g. Q4 Skincare)" : "Klasör adı (ör. Kozmetik)"}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none"
                        />
                        <textarea
                          value={notesInput}
                          onChange={(e) => setNotesInput(e.target.value)}
                          rows={2}
                          placeholder={lang === "en" ? "Analyst notes..." : "Analiz notları..."}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => saveMetadata(item.id, item.brandPageId)}
                            className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-black text-white"
                          >
                            {lang === "en" ? "Save" : "Kaydet"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600"
                          >
                            {lang === "en" ? "Cancel" : "İptal"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setFolderInput(item.folderName || "");
                            setNotesInput(item.notes || "");
                          }}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                        >
                          📁 {lang === "en" ? "Folder & Notes" : "Klasör & Not"}
                        </button>
                        <Link
                          href={`/dashboard/ads?q=${encodeURIComponent(b.name)}`}
                          className="rounded-xl bg-slate-950 px-3 py-1.5 text-white hover:bg-slate-800"
                        >
                          {lang === "en" ? "View Brand Ads →" : "Marka Reklamları →"}
                        </Link>
                        {b.store && (
                          <Link
                            href={`/dashboard/stores/${b.store.id}`}
                            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-indigo-700"
                          >
                            🏬 Store
                          </Link>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {/* Brand Directory Search to Follow */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-black">
                  {lang === "en" ? "Brand Directory — Follow New Competitors" : "Marka Rehberi — Yeni Rakip Takibe Al"}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === "en"
                    ? "Search indexed advertisers to track their creative cadence."
                    : "Kayıtlı reklamverenleri arayıp tek tıkla takibe alın."}
                </p>
              </div>
              <form method="GET" action="/dashboard/brand-tracker" className="flex gap-2">
                <input
                  name="q"
                  defaultValue={query}
                  placeholder={lang === "en" ? "Brand name or domain..." : "Marka adı veya domain..."}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white"
                >
                  {lang === "en" ? "Search" : "Ara"}
                </button>
              </form>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {brands.map((b) => {
                const isFollowing = Boolean(trackedMap[b.id]);
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-black text-slate-900">{b.name}</div>
                      <div className="truncate text-slate-500">
                        {b.websiteDomain || "—"} · {b.adsCount} ads
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyBrandId === b.id}
                      onClick={() => toggleFollow(b)}
                      className={`shrink-0 rounded-xl px-3 py-1.5 font-black ${
                        isFollowing
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-950 text-white hover:bg-slate-800"
                      }`}
                    >
                      {isFollowing ? "✓" : lang === "en" ? "+ Follow" : "+ Takip Et"}
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === "activity" && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-black">
              {lang === "en" ? "Brand Launch & Scaling Activity" : "Marka Yayın & Ölçekleme Aktiviteleri"}
            </h2>
            {unreadAlerts > 0 && (
              <button
                type="button"
                onClick={() => markAlertsRead()}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                ✓ {lang === "en" ? "Mark all read" : "Tümünü okundu işaretle"}
              </button>
            )}
          </div>
          <div className="mt-4 space-y-2.5">
            {alerts.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                {lang === "en"
                  ? "No activity alerts yet. New ads detected from your tracked brands appear here."
                  : "Henüz alarm kaydı yok. Takip ettiğiniz markaların yeni reklamları burada görünür."}
              </p>
            ) : (
              alerts.map((a) => (
                <div
                  key={a.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
                    a.readAt ? "border-slate-100 bg-white" : "border-indigo-200 bg-indigo-50/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-black text-white">{a.type}</span>
                      <span className="font-black text-slate-900">{a.brandName}</span>
                      <span className="text-slate-400">
                        {new Date(a.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-700">{a.title}</p>
                  </div>
                  {!a.readAt && (
                    <button
                      type="button"
                      onClick={() => markAlertsRead(a.id)}
                      className="rounded-xl bg-white px-3 py-1 font-bold text-indigo-700 shadow-sm"
                    >
                      {lang === "en" ? "Mark read" : "Okundu"}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {tab === "leaderboard" && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">{lang === "en" ? "Brand" : "Marka"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Active Ads" : "Aktif Reklam"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Est. Ad Spend" : "Tahmini Harcama"}</th>
                <th className="px-4 py-3">{lang === "en" ? "Store Est. 30d Rev" : "Mağaza Cirosu"}</th>
                <th className="px-4 py-3 text-right">{lang === "en" ? "Track" : "Takip"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map((b, idx) => {
                const isFollowing = Boolean(trackedMap[b.id]);
                return (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-black text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <div className="font-black text-slate-900">{b.name}</div>
                      <div className="text-[11px] text-slate-500">{b.websiteDomain || b.source}</div>
                    </td>
                    <td className="px-4 py-3 font-black">{b.adsCount}</td>
                    <td className="px-4 py-3 font-bold">
                      {b.totalSpendMax > 0 ? formatMoney(b.totalSpendMax, currency, { compact: true }) : "—"}
                    </td>
                    <td className="px-4 py-3 font-bold">
                      {b.store?.estRevenue30dMax ? formatMoney(b.store.estRevenue30dMax, currency, { compact: true }) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleFollow(b)}
                        className={`rounded-lg px-3 py-1 text-[11px] font-black ${
                          isFollowing ? "bg-emerald-50 text-emerald-700" : "bg-slate-950 text-white"
                        }`}
                      >
                        {isFollowing ? "✓" : "+ Follow"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "insights" && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <h2 className="text-base font-black">
              {lang === "en" ? "Portfolio Creative Mix (Followed Brands)" : "Takip Edilen Markalarda Kreatif Dağılım"}
            </h2>
            <div className="mt-4 space-y-3 text-xs">
              {[
                { label: "Video Creatives", count: totalMedia.video, color: "bg-indigo-600" },
                { label: "Static Image Ads", count: totalMedia.image, color: "bg-emerald-500" },
                { label: "Carousel Ads", count: totalMedia.carousel, color: "bg-amber-400" },
              ].map((row) => {
                const pct = Math.round((row.count / mediaDenom) * 100);
                return (
                  <div key={row.label}>
                    <div className="flex justify-between font-bold">
                      <span>{row.label}</span>
                      <span>
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-black">
              {lang === "en" ? "Top Funnel Landers Used by Leaders" : "Lider Markaların Kullandığı Huni Sayfaları"}
            </h2>
            <div className="mt-4 space-y-2.5">
              {landers.slice(0, 6).map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">{l.pageType}</span>
                    <div className="mt-1 truncate font-bold text-slate-900">{l.title || l.domain}</div>
                  </div>
                  <Link href="/dashboard/landers" className="shrink-0 font-black text-indigo-600">
                    {l.activeAdsCount} ads →
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}