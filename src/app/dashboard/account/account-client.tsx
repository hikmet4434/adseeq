"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import { CURRENCIES, formatMoney, useCurrency, type CurrencyCode } from "@/lib/use-currency";
import { useTheme, type ThemeMode } from "@/lib/use-theme";

type ApiKeyRow = {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  monthlyCreditLimit: number | null;
  usedCreditsThisMonth: number;
  createdAt: string;
};

type UsageRow = {
  metric: string;
  used: number;
  limit: number | null;
  remaining: number | null;
  resetAt: string | null;
};

type PaymentRow = {
  id: string;
  amountCents: number;
  currency: string;
  status: string;
  provider: string;
  description: string | null;
  creditGranted: number;
  paidAt: string | null;
  createdAt: string;
};

const METRIC_LABELS: Record<string, { en: string; tr: string }> = {
  ad_searches_daily: { en: "Daily Ad Searches", tr: "Günlük Reklam Araması" },
  ads_search_daily: { en: "Daily Ad Library Searches", tr: "Günlük Reklam Kütüphanesi Araması" },
  tiktok_search_daily: { en: "Daily TikTok Shop Searches", tr: "Günlük TikTok Shop Araması" },
  trends_search_daily: { en: "Daily Trends Searches", tr: "Günlük Trend Araması" },
  api_credits_monthly: { en: "Monthly AI & API Credits", tr: "Aylık AI & API Kredisi" },
  followed_brands: { en: "Followed Brands", tr: "Takip Edilen Markalar" },
  tracked_stores: { en: "Tracked Stores", tr: "Takip Edilen Mağazalar" },
  exports_monthly: { en: "Monthly Exports", tr: "Aylık Dışa Aktarım" },
};

export function AccountClient({
  user,
  plan,
  isPaid,
  usage,
  payments,
  initialApiKeys,
}: {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    locale: "en" | "tr";
    currency: CurrencyCode;
    theme: ThemeMode;
    createdAt: string;
  };
  plan: { code: string; name: string; monthlyPriceEur: number };
  isPaid: boolean;
  usage: UsageRow[];
  payments: PaymentRow[];
  initialApiKeys: ApiKeyRow[];
}) {
  const [lang, setLang] = useLang();
  const [currency, setCurrency] = useCurrency();
  const [theme, setTheme] = useTheme();

  // Profile form state
  const [name, setName] = useState(user.name);
  const [prefLang, setPrefLang] = useState<"en" | "tr">(user.locale);
  const [prefCurrency, setPrefCurrency] = useState<CurrencyCode>(user.currency);
  const [prefTheme, setPrefTheme] = useState<ThemeMode>(user.theme);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // API keys state
  const [apiKeys, setApiKeys] = useState<ApiKeyRow[]>(initialApiKeys);
  const [keyName, setKeyName] = useState("");
  const [keyLimit, setKeyLimit] = useState("");
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          locale: prefLang,
          currency: prefCurrency,
          theme: prefTheme,
        }),
      });
      if (res.ok) {
        setLang(prefLang);
        setCurrency(prefCurrency);
        setTheme(prefTheme);
        setProfileMsg(prefLang === "en" ? "Preferences saved." : "Tercihler kaydedildi.");
        form.dataset.saved = "1";
      } else {
        setProfileMsg(prefLang === "en" ? "Could not save profile." : "Profil kaydedilemedi.");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  async function createApiKey(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!keyName.trim() || creatingKey) return;
    setCreatingKey(true);
    setKeyError(null);
    setRevealedKey(null);
    try {
      const limitVal = Number(keyLimit);
      const res = await fetch("/api/account/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: keyName.trim(),
          monthlyCreditLimit: limitVal >= 10 ? limitVal : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setKeyError(
          json.error === "PLAN_REQUIRED"
            ? lang === "en"
              ? "API & MCP keys require a Basic, Standard or Premium plan."
              : "API ve MCP anahtarı oluşturmak için ücretli plan gerekir."
            : lang === "en"
            ? "Could not create API key."
            : "API anahtarı oluşturulamadı."
        );
        return;
      }
      if (json.data) {
        setApiKeys((prev) => [
          {
            ...json.data,
            lastUsedAt: null,
            revokedAt: null,
            createdAt: new Date(json.data.createdAt).toISOString(),
          },
          ...prev,
        ]);
        setRevealedKey(json.rawKey || null);
        form.reset();
        setKeyName("");
        setKeyLimit("");
      }
    } finally {
      setCreatingKey(false);
    }
  }

  async function revokeKey(id: string) {
    const res = await fetch(`/api/account/api-keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const nowIso = new Date().toISOString();
      setApiKeys((prev) => prev.map((k) => (k.id === id ? { ...k, revokedAt: nowIso } : k)));
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
            ⚙️ {lang === "en" ? "Workspace & Billing Settings" : "Çalışma Alanı & Faturalandırma"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {lang === "en" ? "Account, Plan & API Keys" : "Hesap, Plan ve API Anahtarları"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user.email} · {user.role}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700 hover:bg-rose-100"
        >
          {lang === "en" ? "Sign Out" : "Çıkış Yap"}
        </button>
      </div>

      {/* Top Row: Profile Form & Plan Quotas */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile & Preferences */}
        <Card>
          <h2 className="text-base font-black">
            {lang === "en" ? "Profile & Global Preferences" : "Profil & Global Tercihler"}
          </h2>
          <form onSubmit={saveProfile} className="mt-4 space-y-4 text-sm">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-400">
                {lang === "en" ? "Full Name" : "Ad Soyad"}
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Language" : "Dil"}
                </label>
                <select
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as "en" | "tr")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                >
                  <option value="en">English (EN)</option>
                  <option value="tr">Türkçe (TR)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Currency" : "Para Birimi"}
                </label>
                <select
                  value={prefCurrency}
                  onChange={(e) => setPrefCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c} ({{ EUR: "€", USD: "$", GBP: "£", TRY: "₺" }[c]})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Theme" : "Tema"}
                </label>
                <select
                  value={prefTheme}
                  onChange={(e) => setPrefTheme(e.target.value as ThemeMode)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
                >
                  <option value="light">{lang === "en" ? "Light" : "Aydınlık"}</option>
                  <option value="dark">{lang === "en" ? "Dark" : "Karanlık"}</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-emerald-700">{profileMsg || ""}</span>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-slate-950 px-5 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {savingProfile
                  ? lang === "en"
                    ? "Saving..."
                    : "Kaydediliyor..."
                  : lang === "en"
                  ? "Save Preferences"
                  : "Tercihleri Kaydet"}
              </button>
            </div>
          </form>
        </Card>

        {/* Active Plan & Usage Meters */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">
                {lang === "en" ? "Current Plan" : "Aktif Plan"}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-2xl font-black">{plan.name}</span>
                <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-700">
                  {formatMoney(plan.monthlyPriceEur, currency)}/mo
                </span>
              </div>
            </div>
            <Link
              href="/pricing"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
            >
              {lang === "en" ? "Manage / Upgrade Plan" : "Planı Yönet / Yükselt"}
            </Link>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-3">
            {usage.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === "en" ? "No metered quotas consumed this period." : "Bu dönemde henüz kota kullanılmadı."}
              </p>
            ) : (
              usage.map((u) => {
                const label = METRIC_LABELS[u.metric]?.[lang] || u.metric;
                const pct = u.limit && u.limit > 0 ? Math.min(100, Math.round((u.used / u.limit) * 100)) : 8;
                return (
                  <div key={u.metric} className="text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{label}</span>
                      <span>
                        {u.used.toLocaleString()} / {u.limit !== null ? u.limit.toLocaleString() : "∞"}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${pct >= 90 ? "bg-rose-500" : "bg-indigo-600"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* API & MCP Key Manager */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black">
              {lang === "en" ? "API & MCP Access Keys" : "API & MCP Erişim Anahtarları"}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === "en"
                ? "Authenticate Claude Desktop, ChatGPT, Cursor, Antigravity IDE MCP or REST API v1 requests."
                : "Claude Desktop, ChatGPT, Cursor, Antigravity IDE MCP ve REST API v1 isteklerini yetkilendirin."}
            </p>
          </div>
          <Link
            href="/dashboard/connect-ai"
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-black text-indigo-700 hover:bg-indigo-100"
          >
            🤖 {lang === "en" ? "Open Connect AI Guide →" : "Connect AI Rehberini Aç →"}
          </Link>
        </div>

        <form onSubmit={createApiKey} className="grid gap-3 md:grid-cols-[1fr_200px_auto]">
          <input
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            required
            placeholder={lang === "en" ? "Key label (e.g. Claude Desktop MCP)" : "Anahtar adı (ör. Claude MCP)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <input
            type="number"
            min="10"
            value={keyLimit}
            onChange={(e) => setKeyLimit(e.target.value)}
            placeholder={lang === "en" ? "Monthly credit cap (opt)" : "Aylık kredi limiti (ops.)"}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={creatingKey || !isPaid}
            className="rounded-xl bg-slate-950 px-5 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {creatingKey
              ? "..."
              : lang === "en"
              ? "+ Generate API Key"
              : "+ API Anahtarı Oluştur"}
          </button>
        </form>

        {!isPaid && (
          <p className="text-xs font-bold text-amber-700">
            {lang === "en"
              ? "API & MCP keys unlock on Basic, Standard, and Premium plans."
              : "API ve MCP anahtarları Basic, Standard ve Premium planlarda aktif olur."}
          </p>
        )}
        {keyError && <p className="text-xs font-bold text-rose-600">{keyError}</p>}

        {revealedKey && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
            <div className="font-black text-emerald-900">
              {lang === "en"
                ? "Copy your new secret key now — it will not be shown again:"
                : "Yeni gizli anahtarınızı şimdi kopyalayın — bir daha gösterilmeyecektir:"}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="flex-1 break-all rounded-xl bg-white px-3 py-2 font-mono text-xs text-slate-900">
                {revealedKey}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(revealedKey).catch(() => {});
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                }}
                className="rounded-xl bg-slate-950 px-3.5 py-2 font-black text-white"
              >
                {copiedKey ? "✓ Copied" : "Copy Key"}
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] font-black uppercase text-slate-400">
              <tr>
                <th className="py-2">{lang === "en" ? "Name" : "Ad"}</th>
                <th className="py-2">{lang === "en" ? "Prefix" : "Önek"}</th>
                <th className="py-2">{lang === "en" ? "Credits Used" : "Kullanım"}</th>
                <th className="py-2">{lang === "en" ? "Status" : "Durum"}</th>
                <th className="py-2 text-right">{lang === "en" ? "Action" : "İşlem"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apiKeys.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    {lang === "en" ? "No API keys generated yet." : "Henüz API anahtarı oluşturulmadı."}
                  </td>
                </tr>
              ) : (
                apiKeys.map((k) => (
                  <tr key={k.id}>
                    <td className="py-2.5 font-black text-slate-900">{k.name}</td>
                    <td className="py-2.5 font-mono text-slate-600">{k.prefix}…</td>
                    <td className="py-2.5 font-bold">
                      {k.usedCreditsThisMonth} / {k.monthlyCreditLimit ?? "∞"}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black ${
                          k.revokedAt ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {k.revokedAt ? "REVOKED" : "ACTIVE"}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {!k.revokedAt && (
                        <button
                          type="button"
                          onClick={() => revokeKey(k.id)}
                          className="font-bold text-rose-600 hover:underline"
                        >
                          {lang === "en" ? "Revoke" : "İptal Et"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Billing & Payment History */}
      <Card>
        <h2 className="text-base font-black">
          {lang === "en" ? "Billing & Payment History" : "Faturalandırma & Ödeme Geçmişi"}
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] font-black uppercase text-slate-400">
              <tr>
                <th className="py-2">{lang === "en" ? "Date" : "Tarih"}</th>
                <th className="py-2">{lang === "en" ? "Description" : "Açıklama"}</th>
                <th className="py-2">{lang === "en" ? "Provider" : "Sağlayıcı"}</th>
                <th className="py-2">{lang === "en" ? "Amount" : "Tutar"}</th>
                <th className="py-2">{lang === "en" ? "Status" : "Durum"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    {lang === "en" ? "No recorded payments yet." : "Henüz ödeme kaydı bulunmuyor."}
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 text-slate-600">
                      {new Date(p.paidAt || p.createdAt).toLocaleDateString(lang === "en" ? "en-US" : "tr-TR")}
                    </td>
                    <td className="py-2.5 font-bold text-slate-900">{p.description || "Subscription"}</td>
                    <td className="py-2.5 uppercase text-slate-500">{p.provider}</td>
                    <td className="py-2.5 font-black">
                      {(p.amountCents / 100).toFixed(2)} {p.currency}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-700">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}