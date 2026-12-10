"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { AdCreativeMedia } from "@/components/ad-creative-media";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type FolderItem = {
  id: string;
  name: string;
  color: string;
  shareToken: string | null;
  isPublic: boolean;
  count: number;
};

type SavedAdItem = {
  id: string;
  adId: string;
  folderId: string | null;
  note: string | null;
  createdAt: string;
  folder: { id: string; name: string; color: string | null } | null;
  ad: {
    id: string;
    headline: string | null;
    primaryText: string | null;
    source: string;
    mediaType: string;
    status: string;
    daysRunning: number | null;
    estimatedSpendMin: number | null;
    estimatedSpendMax: number | null;
    landingUrl: string | null;
    productUrl: string | null;
    externalAdId: string | null;
    countries: string[];
    brandPage: {
      id: string;
      name: string;
      websiteDomain: string | null;
      store: { id: string; name: string } | null;
    } | null;
    creative: any;
  };
};

type SavedLanderRow = {
  id: string;
  landerId: string;
  createdAt: string;
  lander: {
    id: string;
    url: string;
    domain: string;
    title: string | null;
    pageType: string;
    activeAdsCount: number;
    daysRunningMax: number;
  };
};

const COLORS = ["#4f46e5", "#059669", "#d97706", "#e11d48", "#0284c7", "#475569"];

export function SavedAdsClient({
  initialFolderId,
  initialFolders,
  initialItems,
  initialLanders,
}: {
  initialFolderId: string;
  initialFolders: FolderItem[];
  initialItems: SavedAdItem[];
  initialLanders: SavedLanderRow[];
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const router = useRouter();

  const [tab, setTab] = useState<"ads" | "landers">("ads");
  const [folders, setFolders] = useState<FolderItem[]>(initialFolders);
  const [items, setItems] = useState<SavedAdItem[]>(initialItems);
  const [landers, setLanders] = useState<SavedLanderRow[]>(initialLanders);
  const [activeFolder, setActiveFolder] = useState<string>(initialFolderId);
  const [query, setQuery] = useState("");

  // Folder create/edit state
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState(COLORS[0]);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // Ad note editing state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteValue, setNoteValue] = useState("");
  const [copiedBoardId, setCopiedBoardId] = useState<string | null>(null);
  const [briefBusyId, setBriefBusyId] = useState<string | null>(null);

  async function createFolder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!newFolderName.trim() || creatingFolder) return;
    setCreatingFolder(true);
    try {
      const res = await fetch("/api/saved-folders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: newFolderName.trim(), color: newFolderColor }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setFolders((prev) => [
          ...prev,
          {
            id: json.data.id,
            name: json.data.name,
            color: json.data.color || newFolderColor,
            shareToken: json.data.shareToken ?? null,
            isPublic: Boolean(json.data.isPublic),
            count: 0,
          },
        ]);
        form.reset();
        setNewFolderName("");
      }
    } finally {
      setCreatingFolder(false);
    }
  }

  async function renameFolder(id: string) {
    if (!renameValue.trim()) return;
    const res = await fetch(`/api/saved-folders/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: renameValue.trim() }),
    });
    if (res.ok) {
      setFolders((prev) => prev.map((f) => (f.id === id ? { ...f, name: renameValue.trim() } : f)));
      setRenamingFolderId(null);
    }
  }

  async function deleteFolder(id: string) {
    const res = await fetch(`/api/saved-folders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFolders((prev) => prev.filter((f) => f.id !== id));
      setItems((prev) => prev.map((i) => (i.folderId === id ? { ...i, folderId: null, folder: null } : i)));
      if (activeFolder === id) setActiveFolder("ALL");
    }
  }

  async function toggleShareFolder(folder: FolderItem) {
    const res = await fetch(`/api/saved-folders/${folder.id}/share`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPublic: !folder.isPublic }),
    });
    const json = await res.json();
    if (res.ok && json.data) {
      setFolders((prev) =>
        prev.map((f) =>
          f.id === folder.id
            ? { ...f, isPublic: Boolean(json.data.isPublic), shareToken: json.data.shareToken }
            : f
        )
      );
      if (json.data.isPublic && json.data.shareToken) {
        const shareUrl = `${window.location.origin}/board/${json.data.shareToken}`;
        await navigator.clipboard?.writeText(shareUrl).catch(() => {});
        setCopiedBoardId(folder.id);
        setTimeout(() => setCopiedBoardId(null), 2500);
      }
    }
  }

  async function moveFolder(savedAdId: string, nextFolderId: string | null) {
    const res = await fetch(`/api/saved-ads/${savedAdId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ folderId: nextFolderId }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((item) => (item.id === savedAdId ? { ...item, folderId: nextFolderId } : item))
      );
    }
  }

  async function saveNote(savedAdId: string) {
    const res = await fetch(`/api/saved-ads/${savedAdId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ note: noteValue.trim() || null }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((item) => (item.id === savedAdId ? { ...item, note: noteValue.trim() || null } : item))
      );
      setEditingNoteId(null);
    }
  }

  async function removeSavedAd(id: string) {
    const res = await fetch(`/api/saved-ads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  }

  async function removeSavedLander(landerId: string) {
    const res = await fetch(`/api/landers/${landerId}/save`, { method: "DELETE" });
    if (res.ok) {
      setLanders((prev) => prev.filter((l) => l.landerId !== landerId));
    }
  }

  async function createBriefFromAd(item: SavedAdItem) {
    setBriefBusyId(item.id);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sourceAdId: item.ad.id,
          brandName: item.ad.brandPage?.name || undefined,
          productUrl: item.ad.landingUrl || item.ad.productUrl || undefined,
          headline: item.ad.headline || undefined,
          primaryText: item.ad.primaryText || undefined,
          format: item.ad.mediaType === "CAROUSEL" ? "CAROUSEL" : item.ad.mediaType === "IMAGE" ? "STATIC" : "UGC_VIDEO",
          targetMarket: item.ad.countries[0] || "US",
          language: lang,
          vocSummary: item.note || undefined,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.id) {
        router.push(`/dashboard/briefs?highlight=${json.data.id}`);
      }
    } finally {
      setBriefBusyId(null);
    }
  }

  const filteredItems = items.filter((item) => {
    if (activeFolder === "UNASSIGNED" && item.folderId) return false;
    if (activeFolder !== "ALL" && activeFolder !== "UNASSIGNED" && item.folderId !== activeFolder) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = [
        item.ad.headline,
        item.ad.primaryText,
        item.ad.brandPage?.name,
        item.note,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeFolderObj = folders.find((f) => f.id === activeFolder);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            📌 {lang === "en" ? "Swipe File & Shareable Boards" : "İlham Arşivi & Paylaşılabilir Panolar"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Saved Ads & Boards" : "Kaydedilen Reklamlar & Panolar"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Organize winning creatives into folders, add strategy notes, share read-only client boards, or turn any ad into a UGC brief."
              : "Kreatifleri klasörlere ayırın, strateji notu ekleyin, müşterilerle salt-okunur pano linki paylaşın veya tek tıkla brifinge dönüştürün."}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("ads")}
            className={`rounded-xl px-4 py-2 text-xs font-black ${
              tab === "ads" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            {lang === "en" ? "Saved Ads" : "Kayıtlı Reklamlar"} ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("landers")}
            className={`rounded-xl px-4 py-2 text-xs font-black ${
              tab === "landers" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            {lang === "en" ? "Saved Landers" : "Kayıtlı Huniler"} ({landers.length})
          </button>
        </div>
      </div>

      {tab === "ads" ? (
        <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
          {/* Left Folder Sidebar */}
          <div className="space-y-4">
            <Card className="space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                {lang === "en" ? "Swipe Folders" : "Klasörler"}
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setActiveFolder("ALL")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                    activeFolder === "ALL" ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{lang === "en" ? "All Saved Ads" : "Tümü"}</span>
                  <span>{items.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFolder("UNASSIGNED")}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                    activeFolder === "UNASSIGNED" ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{lang === "en" ? "Unorganized" : "Klasörsüz"}</span>
                  <span>{items.filter((i) => !i.folderId).length}</span>
                </button>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                {folders.map((folder) => {
                  const count = items.filter((i) => i.folderId === folder.id).length;
                  const active = activeFolder === folder.id;
                  return (
                    <div key={folder.id} className="rounded-xl border border-slate-100 p-2">
                      {renamingFolderId === folder.id ? (
                        <div className="flex gap-1.5">
                          <input
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => renameFolder(folder.id)}
                            className="rounded-lg bg-slate-950 px-2 py-1 text-[11px] font-bold text-white"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveFolder(folder.id)}
                            className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold ${
                              active ? "bg-indigo-50 text-indigo-800" : "text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: folder.color }} />
                              <span className="truncate">{folder.name}</span>
                            </span>
                            <span>{count}</span>
                          </button>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => toggleShareFolder(folder)}
                              className={`rounded-lg px-2 py-0.5 ${
                                folder.isPublic
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              {copiedBoardId === folder.id
                                ? "✓ Copied"
                                : folder.isPublic
                                ? lang === "en"
                                  ? "🔗 Shared"
                                  : "🔗 Paylaşımda"
                                : lang === "en"
                                ? "Share Board"
                                : "Panoyu Paylaş"}
                            </button>
                            {folder.isPublic && folder.shareToken && (
                              <Link
                                href={`/board/${folder.shareToken}`}
                                target="_blank"
                                className="text-indigo-600 hover:underline"
                              >
                                Open ↗
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingFolderId(folder.id);
                                setRenameValue(folder.name);
                              }}
                              className="ml-auto text-slate-400 hover:text-slate-700"
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteFolder(folder.id)}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              ✕
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Create folder */}
              <form onSubmit={createFolder} className="space-y-2 border-t border-slate-100 pt-3">
                <input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder={lang === "en" ? "New folder name..." : "Yeni klasör adı..."}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewFolderColor(c)}
                        className={`h-4 w-4 rounded-full ${newFolderColor === c ? "ring-2 ring-slate-900 ring-offset-1" : ""}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={creatingFolder}
                    className="rounded-xl bg-slate-950 px-3 py-1.5 text-xs font-black text-white"
                  >
                    + {lang === "en" ? "Create" : "Oluştur"}
                  </button>
                </div>
              </form>
            </Card>
          </div>

          {/* Right Ads Grid */}
          <div className="space-y-4">
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === "en" ? "Filter saved creatives or notes..." : "Kayıtlı kreatif veya not ara..."}
                className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
              />
              {activeFolderObj?.isPublic && activeFolderObj.shareToken && (
                <Link
                  href={`/board/${activeFolderObj.shareToken}`}
                  target="_blank"
                  className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-700 hover:bg-emerald-100"
                >
                  🔗 {lang === "en" ? "View Public Board" : "Herkese Açık Panoyu Gör"} ↗
                </Link>
              )}
            </Card>

            {filteredItems.length === 0 ? (
              <Card>
                <div className="py-12 text-center">
                  <p className="text-sm font-bold text-slate-600">
                    {lang === "en" ? "No saved ads in this folder yet." : "Bu klasörde henüz kayıtlı reklam yok."}
                  </p>
                  <Link
                    href="/dashboard/ads"
                    className="mt-3 inline-block rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white"
                  >
                    {lang === "en" ? "Browse Winning Ads →" : "Kazanan Reklamları Keşfet →"}
                  </Link>
                </div>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredItems.map((item) => (
                  <Card key={item.id} className="flex flex-col justify-between space-y-3">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                            {item.ad.source} · {item.ad.mediaType}
                          </span>
                          <div className="mt-1 font-black text-slate-900">
                            {item.ad.brandPage?.name || "Unknown Brand"}
                          </div>
                        </div>
                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">
                          {item.ad.daysRunning ?? 0}d
                        </span>
                      </div>

                      {item.ad.creative && (
                        <AdCreativeMedia
                          creative={item.ad.creative}
                          adLibraryUrl={item.ad.productUrl}
                          externalAdId={item.ad.externalAdId}
                          source={item.ad.source}
                          className="h-48 w-full rounded-2xl object-cover"
                        />
                      )}

                      {item.ad.headline && <h3 className="text-sm font-black text-slate-900">{item.ad.headline}</h3>}
                      {item.ad.primaryText && (
                        <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">{item.ad.primaryText}</p>
                      )}

                      {item.ad.estimatedSpendMax !== null && (
                        <div className="text-xs font-bold text-slate-500">
                          Est. Spend: {formatMoney(item.ad.estimatedSpendMax, currency, { compact: true })}
                        </div>
                      )}

                      {/* Editable Note */}
                      {editingNoteId === item.id ? (
                        <div className="space-y-1.5">
                          <textarea
                            value={noteValue}
                            onChange={(e) => setNoteValue(e.target.value)}
                            rows={2}
                            placeholder={lang === "en" ? "Why is this ad converting?" : "Bu reklam neden kazandırıyor?"}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveNote(item.id)}
                              className="rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-black text-white"
                            >
                              {lang === "en" ? "Save Note" : "Kaydet"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600"
                            >
                              {lang === "en" ? "Cancel" : "İptal"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(item.id);
                            setNoteValue(item.note || "");
                          }}
                          className="w-full rounded-xl bg-slate-50 px-3 py-2 text-left text-xs text-slate-600 hover:bg-slate-100"
                        >
                          {item.note
                            ? `📝 ${item.note}`
                            : lang === "en"
                            ? "+ Add creative strategy note..."
                            : "+ Strateji notu ekle..."}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={item.folderId || ""}
                          onChange={(e) => moveFolder(item.id, e.target.value || null)}
                          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
                        >
                          <option value="">{lang === "en" ? "No folder" : "Klasörsüz"}</option>
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              📁 {f.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={briefBusyId === item.id}
                          onClick={() => createBriefFromAd(item)}
                          className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700"
                        >
                          {briefBusyId === item.id ? "..." : lang === "en" ? "🎬 Brief" : "🎬 Brifing"}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSavedAd(item.id)}
                          className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Saved Landers Tab */
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {landers.length === 0 ? (
            <Card className="md:col-span-2 lg:col-span-3">
              <div className="py-10 text-center text-sm text-slate-500">
                {lang === "en"
                  ? "No saved landing pages yet. Star any funnel in Landers Explorer."
                  : "Henüz kayıtlı huni yok. Landers sayfasından yıldızlayabilirsiniz."}
              </div>
            </Card>
          ) : (
            landers.map((row) => (
              <Card key={row.id} className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 font-black text-indigo-700">
                    {row.lander.pageType}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSavedLander(row.landerId)}
                    className="font-bold text-rose-600 hover:underline"
                  >
                    ✕
                  </button>
                </div>
                <h3 className="text-sm font-black text-slate-900">{row.lander.title || row.lander.domain}</h3>
                <p className="truncate text-xs text-slate-500">{row.lander.domain}</p>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{row.lander.activeAdsCount} ads · {row.lander.daysRunningMax}d</span>
                  <a href={row.lander.url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                    Open ↗
                  </a>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}