"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { SemanticResultCard } from "@/components/semantic/semantic-result-card";
import { useT } from "@/lib/i18n";
import type { CreativeGroup, SemanticResult } from "@/lib/semantic/search";

type EntityType = "ad" | "tiktok_product" | "store_product";
const ALL_TYPES: EntityType[] = ["ad", "tiktok_product", "store_product"];
const MAX_BYTES = 8 * 1024 * 1024;

/** Yüklemeden önce tarayıcıda uzun kenarı 1024 px'e küçültür (hız ve maliyet). */
async function downscale(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("IMAGE_UNREADABLE"));
      el.src = url;
    });
    const scale = Math.min(1, 1024 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("IMAGE_UNREADABLE");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function SimilarClient({ countries, seed: initialSeed, initialQuery }: {
  countries: ReadonlyArray<readonly [string, string]>;
  seed: { type: EntityType; id: string } | null;
  initialQuery: string;
}) {
  const t = useT();
  const [tab, setTab] = useState<"photo" | "text">(initialQuery ? "text" : "photo");
  const [image, setImage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [query, setQuery] = useState(initialQuery);
  const [types, setTypes] = useState<EntityType[]>(ALL_TYPES);
  const [country, setCountry] = useState("ALL");
  const [winnersOnly, setWinnersOnly] = useState(false);
  const [activeOnly, setActiveOnly] = useState(false);
  const [sort, setSort] = useState<"similarity" | "performance">("similarity");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [results, setResults] = useState<SemanticResult[] | null>(null);
  const [seed, setSeed] = useState<{ type: EntityType; id: string; title?: string } | null>(initialSeed);
  const [dragging, setDragging] = useState(false);
  const [groupsBusy, setGroupsBusy] = useState(false);
  const [groups, setGroups] = useState<{ basis: "image" | "text"; analyzed: number; groups: CreativeGroup[] } | null>(null);
  const [groupsError, setGroupsError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const filters = { country: country === "ALL" ? undefined : country, winnersOnly, activeOnly };

  const toggleType = (type: EntityType) => setTypes((current) => current.includes(type) ? (current.length > 1 ? current.filter((item) => item !== type) : current) : [...current, type]);

  async function pickFile(file: File | undefined | null) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError(t("semantic.dropHint")); return; }
    if (file.size > MAX_BYTES) { setError("Görsel en fazla 8 MB olabilir."); return; }
    try {
      setImage(await downscale(file));
      setImageUrl("");
    } catch {
      setError("Görsel okunamadı. JPG, PNG veya WEBP yükleyin.");
    }
  }

  const runSimilar = useCallback(async (target: { type: EntityType; id: string; title?: string }) => {
    setBusy(true); setError(""); setNotice(""); setSeed(target); setGroups(null);
    try {
      const params = new URLSearchParams({ type: target.type, targets: types.join(","), sort, limit: "24" });
      if (filters.country) params.set("country", filters.country);
      if (winnersOnly) params.set("winnersOnly", "1");
      if (activeOnly) params.set("activeOnly", "1");
      const response = await fetch(`/api/semantic/similar/${encodeURIComponent(target.id)}?${params}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || t("semantic.error"));
      if (data.pending) setNotice(t("semantic.pending"));
      setResults(data.results || []);
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("semantic.error"));
    } finally { setBusy(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [types, sort, country, winnersOnly, activeOnly]);

  useEffect(() => {
    if (initialSeed) void runSimilar(initialSeed);
    else if (initialQuery) void runSearch();
    // Yalnız ilk açılışta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runSearch(event?: React.FormEvent) {
    event?.preventDefault();
    const usePhoto = tab === "photo";
    const body: Record<string, unknown> = { types, filters, sort, limit: 24 };
    if (usePhoto) {
      if (image) body.imageBase64 = image;
      else if (imageUrl.trim()) body.imageUrl = imageUrl.trim();
      if (query.trim()) body.query = query.trim();
    } else if (query.trim()) body.query = query.trim();
    if (!body.imageBase64 && !body.imageUrl && !body.query) { setError(t("semantic.start")); return; }
    setBusy(true); setError(""); setNotice(""); setSeed(null); setGroups(null);
    try {
      const response = await fetch("/api/semantic/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || t("semantic.error"));
      if (data.fallback) setNotice(t("semantic.fallback"));
      setResults(data.results || []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("semantic.error"));
    } finally { setBusy(false); }
  }

  async function runGroups() {
    setGroupsBusy(true); setGroupsError("");
    try {
      const adIds = (results || []).filter((row) => row.type === "ad").map((row) => row.id);
      const response = await fetch("/api/semantic/creative-groups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ adIds: adIds.length >= 4 ? adIds : undefined, country: country === "ALL" ? undefined : country })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || t("semantic.error"));
      setGroups(data);
    } catch (caught) {
      setGroupsError(caught instanceof Error ? caught.message : t("semantic.error"));
    } finally { setGroupsBusy(false); }
  }

  const adResultCount = (results || []).filter((row) => row.type === "ad").length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-black">{t("semantic.title")}</h1>
        <p className="mt-1 max-w-3xl text-slate-500">{t("semantic.description")}</p>
      </div>

      <form onSubmit={runSearch} className="mb-5 rounded-3xl bg-white p-4 shadow-soft">
        <div className="mb-4 inline-flex rounded-2xl bg-slate-100 p-1 text-sm font-bold" role="tablist">
          {(["photo", "text"] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 ${tab === key ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}>
              {key === "photo" ? `📷 ${t("semantic.tab.photo")}` : `✍️ ${t("semantic.tab.text")}`}
            </button>
          ))}
        </div>

        {tab === "photo" ? (
          <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") fileRef.current?.click(); }}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); void pickFile(event.dataTransfer.files?.[0]); }}
              className={`grid min-h-40 cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-4 text-center transition ${dragging ? "border-violet-500 bg-violet-50" : "border-slate-200 hover:border-violet-300"}`}
            >
              {image ? (
                <div className="flex flex-col items-center gap-2">
                  <img src={image} alt="" className="max-h-40 rounded-xl object-contain" />
                  <button type="button" onClick={(event) => { event.stopPropagation(); setImage(null); }} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{t("semantic.removeImage")}</button>
                </div>
              ) : (
                <div>
                  <div className="text-3xl">📷</div>
                  <div className="mt-2 text-sm font-bold text-slate-700">{t("semantic.drop")}</div>
                  <div className="mt-1 text-xs text-slate-400">{t("semantic.dropHint")}</div>
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => void pickFile(event.target.files?.[0])} />
            </div>
            <div className="flex flex-col gap-3">
              <input value={imageUrl} onChange={(event) => { setImageUrl(event.target.value); if (event.target.value) setImage(null); }} placeholder={t("semantic.imageUrl")} className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("semantic.textPlaceholder")} className="rounded-2xl border border-slate-200 px-4 py-3" />
            </div>
          </div>
        ) : (
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("semantic.textPlaceholder")} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs font-black uppercase tracking-wide text-slate-500">{t("semantic.sources")}</span>
          {ALL_TYPES.map((type) => (
            <button key={type} type="button" aria-pressed={types.includes(type)} onClick={() => toggleType(type)} className={`rounded-full border px-3 py-1 font-bold ${types.includes(type) ? "border-violet-200 bg-violet-50 text-violet-800" : "border-slate-200 text-slate-500"}`}>
              {t(`semantic.type.${type}`)}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
          <select value={country} onChange={(event) => setCountry(event.target.value)} aria-label={t("semantic.filter.country")} className="rounded-2xl border border-slate-200 px-4 py-3 md:w-48">
            {countries.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={winnersOnly} onChange={(event) => setWinnersOnly(event.target.checked)} />{t("semantic.filter.winnersOnly")}</label>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={activeOnly} onChange={(event) => setActiveOnly(event.target.checked)} />{t("semantic.filter.activeOnly")}</label>
          <select value={sort} onChange={(event) => setSort(event.target.value as "similarity" | "performance")} aria-label={t("semantic.sort")} className="rounded-2xl border border-slate-200 px-4 py-3 md:ml-auto md:w-48">
            <option value="similarity">{t("semantic.sort.similarity")}</option>
            <option value="performance">{t("semantic.sort.performance")}</option>
          </select>
          <button disabled={busy} className="rounded-2xl bg-slate-950 px-6 py-3 font-bold text-white disabled:opacity-50">{busy ? t("semantic.searching") : t("semantic.search")}</button>
        </div>
      </form>

      <div ref={resultsRef} />
      {error && <Card className="mb-5 border-rose-200 bg-rose-50"><p className="text-sm font-semibold text-rose-700">{error}</p></Card>}
      {notice && <Card className="mb-5 border-amber-200 bg-amber-50"><p className="text-sm font-semibold text-amber-800">{notice}</p></Card>}

      {seed && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-black">{t("semantic.resultsFor", { title: seed.title || seed.id })}</h2>
          <button type="button" onClick={() => { setSeed(null); setResults(null); }} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{t("semantic.clearSeed")}</button>
          {seed && <button type="button" onClick={() => void runSimilar(seed)} className="rounded-lg bg-violet-100 px-2 py-1 text-xs font-bold text-violet-800">↻ {t("semantic.search")}</button>}
        </div>
      )}

      {busy && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-3xl bg-white shadow-soft" />)}
        </div>
      )}

      {!busy && results === null && !error && <Card><p className="text-sm text-slate-600">{t("semantic.start")}</p></Card>}
      {!busy && results !== null && results.length === 0 && <Card><p className="text-sm text-slate-600">{t("semantic.empty")}</p></Card>}

      {!busy && results && results.length > 0 && (
        <>
          <div className="mb-3 text-sm font-semibold text-slate-500">{t("semantic.results", { count: results.length })}</div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {results.map((row) => <SemanticResultCard key={`${row.type}-${row.id}`} row={row} onFindSimilar={(target) => void runSimilar({ type: target.type, id: target.id, title: target.title })} />)}
          </div>
        </>
      )}

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black">{t("semantic.groups.title")}</h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-500">{t("semantic.groups.description")}</p>
          </div>
          <button type="button" onClick={runGroups} disabled={groupsBusy} className="rounded-2xl bg-violet-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
            {groupsBusy ? t("semantic.groups.running") : adResultCount >= 4 ? t("semantic.groups.runResults") : t("semantic.groups.run")}
          </button>
        </div>
        {groupsError && <Card className="mb-4 border-rose-200 bg-rose-50"><p className="text-sm font-semibold text-rose-700">{groupsError}</p></Card>}
        {groups && groups.groups.length === 0 && <Card><p className="text-sm text-slate-600">{t("semantic.groups.empty")}</p></Card>}
        {groups && groups.groups.length > 0 && (
          <>
            <p className="mb-3 text-xs font-semibold text-slate-500">{t(groups.basis === "image" ? "semantic.groups.basisImage" : "semantic.groups.basisText", { count: groups.analyzed })}</p>
            <div className="space-y-5">
              {groups.groups.map((group) => (
                <Card key={group.index} className={group.index === 0 ? "border-emerald-200" : ""}>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-black">{t("semantic.groups.group", { n: group.index + 1 })}</h3>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">{t("semantic.groups.size", { count: group.size })}</span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">{t("semantic.groups.avgScore")}: {group.avgWinnerScore}/100</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">{t("semantic.groups.avgDays")}: {group.avgDays}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700">{t("semantic.groups.winnerShare")}: %{group.winnerShare}</span>
                    <span className="text-xs font-semibold text-slate-500">{Object.entries(group.mediaMix).map(([type, count]) => `${type} ${count}`).join(" · ")}</span>
                  </div>
                  {group.keywords.length > 0 && <p className="mt-2 text-sm text-slate-600"><b>{t("semantic.groups.keywords")}:</b> {group.keywords.join(", ")}</p>}
                  {group.index === 0 && <p className="mt-2 text-sm font-semibold text-emerald-700">{t("semantic.groups.best")}</p>}
                  <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                    {group.members.map((member) => (
                      <div key={member.id} className="w-72 shrink-0">
                        <SemanticResultCard row={{ ...member, score: null }} compact onFindSimilar={(target) => void runSimilar({ type: target.type, id: target.id, title: target.title })} />
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
