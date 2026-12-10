"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/use-lang";

const PRESET_COUNTRY = "TR";

export function ConversionScanPanel({ initialCountry = PRESET_COUNTRY }: { initialCountry?: string } = {}) {
  const [lang] = useLang();
  const router = useRouter();
  const [country, setCountry] = useState(initialCountry || PRESET_COUNTRY);
  const [termsText, setTermsText] = useState("serum, kolajen, kahve, masaj, elbise");
  const [perTerm, setPerTerm] = useState(25);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (initialCountry) setCountry(initialCountry);
  }, [initialCountry]);

  async function onScan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (running) return;
    setRunning(true);
    setStatus(null);
    const terms = termsText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, 10);

    try {
      const res = await fetch("/api/conversion-finder/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          country,
          terms: terms.length ? terms : undefined,
          perTerm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus(
          json.error === "UPGRADE_REQUIRED"
            ? lang === "en"
              ? "Live market scanning requires a paid plan."
              : "Canlı pazar taraması için ücretli plan gerekir."
            : json.error || (lang === "en" ? "Scan could not be completed." : "Tarama tamamlanamadı.")
        );
        return;
      }
      form.dataset.lastScan = country;
      const count = json.imported ?? json.delivered ?? 0;
      setStatus(
        lang === "en"
          ? `Scan finished — ${count} live ads indexed.`
          : `Tarama tamamlandı — ${count} yeni reklam indekslendi.`
      );
      router.refresh();
    } finally {
      setRunning(false);
    }
  }

  return (
    <form onSubmit={onScan} className="grid gap-3 md:grid-cols-[120px_1fr_140px_auto]">
      <select
        value={country}
        onChange={(e) => setCountry(e.target.value)}
        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black"
      >
        {["TR", "US", "GB", "DE", "FR", "NL", "AE", "SA"].map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        value={termsText}
        onChange={(e) => setTermsText(e.target.value)}
        placeholder={lang === "en" ? "Comma-separated keywords (max 10)..." : "Virgülle ayrılmış kelimeler..."}
        className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-indigo-500"
      />
      <select
        value={String(perTerm)}
        onChange={(e) => setPerTerm(Number(e.target.value))}
        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
      >
        <option value="10">10 / term</option>
        <option value="25">25 / term</option>
        <option value="50">50 / term</option>
      </select>
      <button
        type="submit"
        disabled={running}
        className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {running
          ? lang === "en"
            ? "Scanning Meta..."
            : "Taranıyor..."
          : lang === "en"
          ? "Scan Live Market"
          : "Canlı Pazarı Tara"}
      </button>
      {status && <p className="md:col-span-4 text-xs font-bold text-indigo-700">{status}</p>}
    </form>
  );
}
