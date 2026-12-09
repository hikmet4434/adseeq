"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

export function MagicAiRunner() {
  const [lang] = useLang();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function onRun(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setLoading(true);
    setStatus(null);
    const res = await fetch("/api/magic-ai/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: query.trim() || undefined }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setStatus(
        data.error === "PLAN_REQUIRED"
          ? lang === "en"
            ? "Paid plan required."
            : "Ücretli plan gereklidir."
          : data.error || "Analysis failed"
      );
      return;
    }
    form.reset();
    setQuery("");
    setStatus(
      lang === "en"
        ? "Analysis completed — added below."
        : "Analiz tamamlandı — aşağıda listelendi."
    );
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <form onSubmit={onRun} className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === "en" ? "Niche, product, or brand focus (e.g. skincare)" : "Niş veya marka odağı (ör. cilt bakımı)"}
          className="min-w-[240px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
        />
        <button
          disabled={loading}
          className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          {loading
            ? lang === "en"
              ? "Running AI (5 credits)..."
              : "Analiz Ediliyor (5 kredi)..."
            : lang === "en"
            ? "Run Creative Analysis"
            : "AI Analizi Başlat"}
        </button>
      </form>
      {status && <p className="text-xs font-bold text-indigo-700">{status}</p>}
    </div>
  );
}
