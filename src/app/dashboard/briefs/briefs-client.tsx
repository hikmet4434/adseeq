"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { briefToMarkdown, type CopyAngle, type HookVariation, type StoryboardScene } from "@/lib/creative-brief";
import { useLang } from "@/lib/use-lang";

export type BriefRecord = {
  id: string;
  title: string;
  brandName: string | null;
  productUrl: string | null;
  format: string;
  targetMarket: string | null;
  language: string;
  objective: string | null;
  hookVariations: HookVariation[];
  storyboard: StoryboardScene[];
  copyAngles: CopyAngle[];
  vocInsights: Record<string, any> | null;
  shareToken: string | null;
  isPublic: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export function BriefsClient({
  initialBriefs,
  initialSelectedId,
}: {
  initialBriefs: BriefRecord[];
  initialSelectedId: string | null;
}) {
  const [lang] = useLang();
  const [briefs, setBriefs] = useState<BriefRecord[]>(initialBriefs);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [showGenerator, setShowGenerator] = useState(initialBriefs.length === 0);

  // Generator form state
  const [title, setTitle] = useState("");
  const [brandName, setBrandName] = useState("");
  const [productUrl, setProductUrl] = useState("");
  const [headline, setHeadline] = useState("");
  const [primaryText, setPrimaryText] = useState("");
  const [format, setFormat] = useState<"UGC_VIDEO" | "STATIC" | "CAROUSEL" | "FOUNDER_STORY">("UGC_VIDEO");
  const [targetMarket, setTargetMarket] = useState("US");
  const [briefLang, setBriefLang] = useState<"en" | "tr">(lang);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected = briefs.find((b) => b.id === selectedId) || briefs[0] || null;

  function normalizeBrief(raw: any): BriefRecord {
    return {
      id: raw.id,
      title: raw.title,
      brandName: raw.brandName ?? null,
      productUrl: raw.productUrl ?? null,
      format: raw.format || "UGC_VIDEO",
      targetMarket: raw.targetMarket ?? null,
      language: raw.language || "en",
      objective: raw.objective ?? null,
      hookVariations: Array.isArray(raw.hookVariations) ? raw.hookVariations : [],
      storyboard: Array.isArray(raw.storyboard) ? raw.storyboard : [],
      copyAngles: Array.isArray(raw.copyAngles) ? raw.copyAngles : [],
      vocInsights: raw.vocInsights ?? null,
      shareToken: raw.shareToken ?? null,
      isPublic: Boolean(raw.isPublic),
      status: raw.status || "READY",
      createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: raw.updatedAt ? new Date(raw.updatedAt).toISOString() : new Date().toISOString(),
    };
  }

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch("/api/briefs/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          brandName: brandName.trim() || undefined,
          productUrl: productUrl.trim() || undefined,
          headline: headline.trim() || undefined,
          primaryText: primaryText.trim() || undefined,
          format,
          targetMarket: targetMarket.trim() || "US",
          language: briefLang,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setGenError(lang === "en" ? "Brief generation failed." : "Brifing oluşturulamadı.");
        return;
      }
      if (json.data) {
        const next = normalizeBrief(json.data);
        setBriefs((prev) => [next, ...prev]);
        setSelectedId(next.id);
        setShowGenerator(false);
        form.reset();
        setTitle("");
        setBrandName("");
        setProductUrl("");
        setHeadline("");
        setPrimaryText("");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function updateStatus(brief: BriefRecord, status: "DRAFT" | "READY" | "ARCHIVED") {
    const res = await fetch(`/api/briefs/${brief.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setBriefs((prev) => prev.map((b) => (b.id === brief.id ? { ...b, status } : b)));
    }
  }

  async function toggleShare(brief: BriefRecord) {
    const res = await fetch(`/api/briefs/${brief.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPublic: !brief.isPublic }),
    });
    const json = await res.json();
    if (res.ok && json.data) {
      const updated = normalizeBrief(json.data);
      setBriefs((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (updated.isPublic && updated.shareToken) {
        const shareUrl = `${window.location.origin}/brief/${updated.shareToken}`;
        await navigator.clipboard?.writeText(shareUrl).catch(() => {});
        setCopiedId(updated.id);
        setTimeout(() => setCopiedId(null), 2500);
      }
    }
  }

  async function deleteBrief(id: string) {
    const res = await fetch(`/api/briefs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBriefs((prev) => {
        const next = prev.filter((b) => b.id !== id);
        if (selectedId === id) setSelectedId(next[0]?.id ?? null);
        return next;
      });
    }
  }

  function downloadMarkdown(brief: BriefRecord) {
    const md = briefToMarkdown({
      title: brief.title,
      brandName: brief.brandName,
      productUrl: brief.productUrl,
      format: brief.format,
      targetMarket: brief.targetMarket,
      objective: brief.objective,
      hookVariations: brief.hookVariations,
      storyboard: brief.storyboard,
      copyAngles: brief.copyAngles,
    });
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${brief.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50) || "creative-brief"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const castingList: string[] = Array.isArray(selected?.vocInsights?.castingChecklist)
    ? selected.vocInsights.castingChecklist
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            🎬 {lang === "en" ? "AI Creative Brief Studio" : "AI Kreatif Brifing Stüdyosu"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Creative Brief & Storyboard Studio" : "Kreatif Brifing & Senaryo Stüdyosu"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {lang === "en"
              ? "Turn winning ads, landers or VOC research into ready-to-shoot 5-hook scripts, 6-scene storyboards and shareable creator links."
              : "Kazanan reklam ve huni verilerini 5 kancalı, 6 sahneli çekime hazır UGC brifinglerine ve paylaşılabilir editör linklerine dönüştürün."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGenerator((v) => !v)}
          className="rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-black text-white hover:bg-slate-800"
        >
          {showGenerator
            ? lang === "en"
              ? "Hide Generator"
              : "Üreticiyi Gizle"
            : lang === "en"
            ? "+ New AI Creative Brief"
            : "+ Yeni AI Brifing Üret"}
        </button>
      </div>

      {/* Generator Drawer */}
      {showGenerator && (
        <Card>
          <h2 className="text-base font-black">
            {lang === "en" ? "Generate Production-Ready Creative Brief" : "Çekime Hazır Kreatif Brifing Üret"}
          </h2>
          <form onSubmit={handleGenerate} className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === "en" ? "Brief title / product angle..." : "Brifing başlığı / ürün..."}
              required
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder={lang === "en" ? "Brand name" : "Marka adı"}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <input
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://store.com/products/..."
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as any)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold"
              >
                <option value="UGC_VIDEO">UGC Video</option>
                <option value="STATIC">Static Image</option>
                <option value="CAROUSEL">Carousel</option>
                <option value="FOUNDER_STORY">Founder Story</option>
              </select>
              <input
                value={targetMarket}
                onChange={(e) => setTargetMarket(e.target.value.toUpperCase())}
                placeholder="US"
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold"
              />
              <select
                value={briefLang}
                onChange={(e) => setBriefLang(e.target.value as "en" | "tr")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold"
              >
                <option value="en">EN</option>
                <option value="tr">TR</option>
              </select>
            </div>

            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={lang === "en" ? "Reference hook or core offer..." : "Referans kanca veya ana teklif..."}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 md:col-span-2"
            />
            <input
              value={primaryText}
              onChange={(e) => setPrimaryText(e.target.value)}
              placeholder={lang === "en" ? "Key product benefit or competitor copy..." : "Temel fayda veya rakip reklam metni..."}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 md:col-span-2"
            />

            <div className="flex items-center justify-between md:col-span-2 lg:col-span-4">
              {genError ? <span className="text-xs font-bold text-rose-600">{genError}</span> : <span />}
              <button
                type="submit"
                disabled={generating}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {generating
                  ? lang === "en"
                    ? "Generating Hooks & Storyboard..."
                    : "Kanca & Senaryo Üretiliyor..."
                  : lang === "en"
                  ? "✨ Generate Creative Brief"
                  : "✨ Kreatif Brifing Üret"}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Workspace Split View */}
      <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
        {/* Left List */}
        <Card className="space-y-2">
          <div className="text-xs font-black uppercase tracking-wider text-slate-400">
            {lang === "en" ? "Brief Library" : "Brifing Kütüphanesi"} ({briefs.length})
          </div>
          {briefs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              {lang === "en" ? "No briefs yet. Generate your first brief above." : "Henüz brifing yok. Yukarıdan oluşturun."}
            </p>
          ) : (
            <div className="space-y-2">
              {briefs.map((b) => {
                const active = selected?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/70"
                        : "border-slate-100 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black">
                      <span className="rounded bg-slate-900 px-1.5 py-0.5 text-white">{b.format}</span>
                      <span className="text-slate-400">
                        {b.targetMarket || "Global"} · {b.status}
                      </span>
                    </div>
                    <div className="mt-1.5 line-clamp-2 text-xs font-black text-slate-900">{b.title}</div>
                    {b.brandName && <div className="mt-0.5 truncate text-[11px] text-slate-500">{b.brandName}</div>}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Detail Panel */}
        {selected ? (
          <div className="space-y-5">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-indigo-700">{selected.format}</span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-slate-700">
                      {selected.targetMarket || "US"} · {selected.language.toUpperCase()}
                    </span>
                    {selected.brandName && <span className="text-slate-500">{selected.brandName}</span>}
                  </div>
                  <h2 className="mt-2 text-xl font-black text-slate-900">{selected.title}</h2>
                  {selected.objective && <p className="mt-1 text-xs text-slate-600">{selected.objective}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <select
                    value={selected.status}
                    onChange={(e) => updateStatus(selected, e.target.value as any)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-black"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="READY">READY</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => toggleShare(selected)}
                    className={`rounded-xl px-3 py-1.5 font-black ${
                      selected.isPublic
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {copiedId === selected.id
                      ? "✓ Link Copied"
                      : selected.isPublic
                      ? "🔗 Public"
                      : lang === "en"
                      ? "Share Link"
                      : "Paylaş"}
                  </button>
                  {selected.isPublic && selected.shareToken && (
                    <Link
                      href={`/brief/${selected.shareToken}`}
                      target="_blank"
                      className="rounded-xl bg-indigo-50 px-3 py-1.5 font-black text-indigo-700"
                    >
                      Open ↗
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadMarkdown(selected)}
                    className="rounded-xl bg-slate-950 px-3 py-1.5 font-black text-white"
                  >
                    ↓ .md
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBrief(selected.id)}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* 5 Hook Variations */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "5 Testable Hook Variations (First 3 Seconds)" : "5 Test Edilebilir Kanca (İlk 3 Saniye)"}
                </h3>
                <div className="mt-2.5 grid gap-2.5 md:grid-cols-2">
                  {selected.hookVariations.map((hook, i) => (
                    <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs">
                      <div className="font-black uppercase text-indigo-700">
                        #{i + 1} · {hook.type}
                      </div>
                      <p className="mt-1 font-semibold text-slate-800">{hook.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6-Scene Storyboard Table */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Timecoded Production Storyboard" : "Zaman Kodlu Çekim Senaryosu"}
                </h3>
                <div className="mt-2.5 overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5">{lang === "en" ? "Time" : "Süre"}</th>
                        <th className="px-3 py-2.5">{lang === "en" ? "Scene" : "Sahne"}</th>
                        <th className="px-3 py-2.5">{lang === "en" ? "Visual Direction" : "Görsel Yön"}</th>
                        <th className="px-3 py-2.5">{lang === "en" ? "Voiceover / Text" : "Seslendirme"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selected.storyboard.map((s, i) => (
                        <tr key={i}>
                          <td className="whitespace-nowrap px-3 py-2.5 font-black text-indigo-700">{s.time}</td>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{s.scene}</td>
                          <td className="px-3 py-2.5 text-slate-600">{s.visual}</td>
                          <td className="px-3 py-2.5 font-semibold text-slate-800">{s.voiceover}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Copy Angles */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === "en" ? "Ad Copy Angles" : "Reklam Metin Açıları"}
                </h3>
                <div className="mt-2.5 grid gap-3 md:grid-cols-3">
                  {selected.copyAngles.map((c, i) => (
                    <div key={i} className="rounded-2xl border border-slate-200 p-3 text-xs">
                      <div className="font-black uppercase text-emerald-700">{c.angle}</div>
                      <div className="mt-1 font-black text-slate-900">{c.headline}</div>
                      <p className="mt-1.5 leading-relaxed text-slate-600">{c.primaryText}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Casting Checklist */}
              {castingList.length > 0 && (
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {lang === "en" ? "Creator & Editor Checklist" : "Çekim & Edit Kontrol Listesi"}
                  </h3>
                  <ul className="mt-2 grid gap-2 md:grid-cols-2 text-xs">
                    {castingList.map((line, idx) => (
                      <li key={idx} className="rounded-xl bg-amber-50/70 px-3 py-2 font-semibold text-amber-950">
                        ✓ {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        ) : (
          <Card>
            <div className="py-16 text-center text-sm text-slate-500">
              {lang === "en"
                ? "Select a brief on the left or click '+ New AI Creative Brief' to generate one."
                : "Soldan bir brifing seçin veya yukarıdan yeni bir AI brifing üretin."}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
