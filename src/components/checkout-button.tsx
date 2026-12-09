"use client";

import { useState } from "react";
import { useLang } from "@/lib/use-lang";

export function CheckoutButton({
  planCode,
  interval = "monthly",
}: {
  planCode: "BASIC" | "STANDARD" | "PREMIUM";
  interval?: "monthly" | "yearly";
}) {
  const [lang] = useLang();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode, interval: interval === "yearly" ? "yearly" : "monthly" }),
      });
      const data = await res.json();
      if (res.status === 401) {
        window.location.href = `/register?plan=${planCode.toLowerCase()}`;
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      alert(data.error || (lang === "en" ? "Checkout could not be started" : "Ödeme başlatılamadı"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="mt-5 w-full rounded-xl bg-slate-950 px-4 py-3 text-xs font-black text-white transition hover:bg-slate-800 disabled:opacity-50"
    >
      {loading
        ? lang === "en"
          ? "Redirecting..."
          : "Yönlendiriliyor..."
        : lang === "en"
        ? `Choose ${planCode}`
        : `${planCode} Planını Seç`}
    </button>
  );
}
