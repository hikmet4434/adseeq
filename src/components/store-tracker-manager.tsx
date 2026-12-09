"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

export function StoreTrackerManager({
  tracked,
  limit,
}: {
  tracked: Array<{ id: string; store: { id: string; name: string; domain: string } }>;
  limit?: number | null;
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!domain.trim()) return;
    setLoading(true);
    setStatus(null);
    const res = await fetch("/api/tracked-stores", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ domain: domain.trim() }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setStatus(
        data.upgradeRequired
          ? lang === "en"
            ? "Your plan's tracked store limit is full."
            : "Paketinizin takip sınırı doldu."
          : lang === "en"
          ? "Could not scan or reach this domain. Verify spelling and public HTTPS access."
          : "Bu domain taranamadı veya erişilemedi. Adresin herkese açık HTTPS olduğundan emin olun."
      );
      return;
    }
    form.reset();
    setDomain("");
    setStatus(
      lang === "en"
        ? "Store scanned and added to Sales Tracker."
        : "Mağaza canlı tarandı ve Satış Takibine eklendi."
    );
    router.refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/tracked-stores/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onAdd} className="flex flex-wrap gap-2">
        <input
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="gymshark.com / any-store.com"
          className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
        />
        <button
          disabled={loading}
          className="rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {loading
            ? lang === "en"
              ? "Scanning & Adding..."
              : "Taranıyor..."
            : lang === "en"
            ? "Scan & Track Store"
            : "Tara ve Takip Et"}
        </button>
      </form>
      {status && <p className="text-xs font-bold text-indigo-700">{status}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <p>
          {lang === "en"
            ? "Live Auto-Scan enabled: enter any Shopify, WooCommerce or DTC storefront domain — even if not in our database yet."
            : "Canlı Otomatik Tarama aktif: veritabanında olmayan herhangi bir Shopify, WooCommerce veya DTC mağaza domainini girebilirsiniz."}
        </p>
        {limit !== undefined && (
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-black text-slate-700">
            {tracked.length} / {limit ?? "∞"} {lang === "en" ? "slots" : "hak"}
          </span>
        )}
      </div>

      {tracked.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tracked.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => remove(item.id)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              {item.store.domain} ✕
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
