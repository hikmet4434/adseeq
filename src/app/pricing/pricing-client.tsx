"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckoutButton } from "@/components/checkout-button";
import { BrandLogo } from "@/components/brand-logo";
import { LangSwitch } from "@/components/LangSwitch";
import { Card } from "@/components/ui/card";
import { useLang } from "@/lib/use-lang";
import { CURRENCIES, formatMoney, useCurrency, type CurrencyCode } from "@/lib/use-currency";

type PlanItem = {
  id?: string;
  code: string;
  name: string;
  monthlyPriceEur: number;
  quarterlyPriceEur?: number | null;
  yearlyPriceEur?: number | null;
  limits?: Record<string, any> | null;
};

export function PricingClient({ plans }: { plans: PlanItem[] }) {
  const [lang] = useLang();
  const [currency, setCurrency] = useCurrency();
  const [cycle, setCycle] = useState<"monthly" | "quarterly" | "yearly">("yearly");

  function effectiveMonthlyEur(plan: PlanItem) {
    if (cycle === "yearly") {
      if (plan.yearlyPriceEur && plan.yearlyPriceEur > 0) return Math.round(plan.yearlyPriceEur / 12);
      return Math.round(plan.monthlyPriceEur * 0.6);
    }
    if (cycle === "quarterly") {
      if (plan.quarterlyPriceEur && plan.quarterlyPriceEur > 0) return Math.round(plan.quarterlyPriceEur / 3);
      return Math.round(plan.monthlyPriceEur * 0.85);
    }
    return plan.monthlyPriceEur;
  }

  const matrix = [
    {
      feature: lang === "en" ? "Meta, TikTok, Pinterest, Google & FB Ads" : "5 Platform Reklam Keşfi",
      free: "5 / day",
      basic: "200 / day",
      standard: "Unlimited",
      premium: "Unlimited",
    },
    {
      feature: lang === "en" ? "Winning Landers & Snapshot Diffs" : "Landers & Huni Değişim Takibi",
      free: "Preview",
      basic: "✓",
      standard: "✓ + Alerts",
      premium: "✓ + Priority",
    },
    {
      feature: lang === "en" ? "Live Storefront X-Ray Scanner" : "Canlı Mağaza X-Ray Tarayıcı",
      free: "3 / day",
      basic: "50 / mo",
      standard: "250 / mo",
      premium: "Unlimited",
    },
    {
      feature: lang === "en" ? "AI Creative Brief & Storyboard Studio" : "AI Kreatif Brifing & Senaryo",
      free: "2 briefs",
      basic: "25 / mo",
      standard: "100 / mo",
      premium: "Unlimited",
    },
    {
      feature: lang === "en" ? "Profit, ROAS & Meta Bulk CSV Suite" : "ROAS / Kâr & Toplu Meta CSV",
      free: "✓",
      basic: "✓",
      standard: "✓",
      premium: "✓",
    },
    {
      feature: lang === "en" ? "Public Swipe Boards & Share Briefs" : "Paylaşılabilir Pano & Brifing",
      free: "1 board",
      basic: "10 boards",
      standard: "Unlimited",
      premium: "Unlimited",
    },
    {
      feature: lang === "en" ? "MCP Server (12 Tools) & REST API v1" : "MCP Sunucusu (12 Araç) & REST API",
      free: "—",
      basic: "500 credits",
      standard: "2,500 credits",
      premium: "10,000 credits",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Top nav */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo />
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-xs font-black">
            <LangSwitch />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c} ({{ EUR: "€", USD: "$", GBP: "£", TRY: "₺" }[c]})
                </option>
              ))}
            </select>
            <Link href="/login" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-slate-700">
              {lang === "en" ? "Sign In" : "Giriş Yap"}
            </Link>
            <Link href="/register" className="rounded-xl bg-slate-950 px-4 py-2 text-white">
              {lang === "en" ? "Start Free" : "Ücretsiz Başla"}
            </Link>
          </div>
        </div>

        {/* Title & Billing Toggle */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-black text-indigo-700">
            ⚡ AdSeeQ Global v2.0 Pricing
          </span>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            {lang === "en"
              ? "Replace 4 Spy Tools with One Research-to-Launch Engine"
              : "4 Ayrı Casus Aracı Yerine Tek Uçtan Uca Reklam Motoru"}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-500">
            {lang === "en"
              ? "Switch billing interval or display currency anytime. Upgrade or cancel in one click."
              : "İstediğiniz fatura dönemini ve para birimini seçin. Tek tıkla yükseltin veya iptal edin."}
          </p>

          <div className="mt-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 text-xs font-black">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`rounded-xl px-4 py-2 transition ${
                cycle === "monthly" ? "bg-slate-950 text-white" : "text-slate-600"
              }`}
            >
              {lang === "en" ? "Monthly" : "Aylık"}
            </button>
            <button
              type="button"
              onClick={() => setCycle("quarterly")}
              className={`rounded-xl px-4 py-2 transition ${
                cycle === "quarterly" ? "bg-slate-950 text-white" : "text-slate-600"
              }`}
            >
              {lang === "en" ? "Quarterly" : "3 Aylık"}{" "}
              <span className="ml-1 text-emerald-500">-15%</span>
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`rounded-xl px-4 py-2 transition ${
                cycle === "yearly" ? "bg-slate-950 text-white" : "text-slate-600"
              }`}
            >
              {lang === "en" ? "Yearly" : "Yıllık"}{" "}
              <span className="ml-1 text-emerald-400">-40%</span>
            </button>
          </div>
        </div>

        {/* Plan Cards */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isPopular = plan.code === "STANDARD";
            const isFree = plan.code === "FREE";
            const perMonthEur = effectiveMonthlyEur(plan);
            const codeUpper = plan.code.toUpperCase() as "BASIC" | "STANDARD" | "PREMIUM";

            return (
              <Card
                key={plan.code}
                className={`relative flex flex-col justify-between p-6 ${
                  isPopular ? "border-2 border-indigo-600 shadow-lg" : ""
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-indigo-600 px-3 py-0.5 text-[11px] font-black text-white">
                    {lang === "en" ? "Most Popular" : "En Popüler"}
                  </span>
                )}
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black">{plan.name}</h2>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">
                      {plan.code}
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black tracking-tight">
                      {formatMoney(perMonthEur, currency)}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ {lang === "en" ? "mo" : "ay"}</span>
                  </div>
                  {isFree ? (
                    <div className="mt-1 text-xs font-semibold text-slate-500">
                      {lang === "en" ? "Free forever" : "Sonsuza dek ücretsiz"}
                    </div>
                  ) : cycle !== "monthly" ? (
                    <div className="mt-1 text-xs font-semibold text-emerald-700">
                      {cycle === "yearly"
                        ? lang === "en"
                          ? "Billed annually (save 40%)"
                          : "Yıllık faturalandırılır (%40 indirim)"
                        : lang === "en"
                        ? "Billed quarterly (save 15%)"
                        : "3 aylık faturalandırılır (%15 indirim)"}
                    </div>
                  ) : null}

                  <ul className="mt-5 space-y-2 text-xs text-slate-700">
                    <li>✓ {lang === "en" ? "5-platform ad database (Meta, TikTok, Google, Pinterest)" : "5 platformda kazanan reklam keşfi"}</li>
                    <li>✓ {lang === "en" ? "Live Storefront X-Ray & Funnel Diffs" : "Canlı Mağaza X-Ray & Huni takibi"}</li>
                    <li>✓ {lang === "en" ? "AI Creative Brief & UGC Script Studio" : "AI Kreatif Brifing & UGC Senaryoları"}</li>
                    <li>✓ {lang === "en" ? "Profit, ROAS & Meta Bulk CSV Suite" : "Kâr / ROAS & Meta Toplu CSV"}</li>
                    <li>
                      ✓{" "}
                      {plan.code === "PREMIUM"
                        ? lang === "en"
                          ? "10,000 MCP & REST API v1 credits + Team"
                          : "10.000 MCP & API kredisi + Ekip"
                        : plan.code === "STANDARD"
                        ? lang === "en"
                          ? "2,500 MCP & REST API v1 credits"
                          : "2.500 MCP & API kredisi"
                        : isFree
                        ? lang === "en"
                          ? "Daily free ad preview credits"
                          : "Günlük ücretsiz reklam önizleme"
                        : lang === "en"
                        ? "500 MCP & REST API v1 credits"
                        : "500 MCP & API kredisi"}
                    </li>
                  </ul>
                </div>

                {isFree ? (
                  <Link
                    href="/register"
                    className="mt-5 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-xs font-black text-slate-900 transition hover:bg-slate-50"
                  >
                    {lang === "en" ? "Start Free" : "Ücretsiz Başla"}
                  </Link>
                ) : (
                  <CheckoutButton
                    planCode={codeUpper}
                    interval={cycle === "yearly" ? "yearly" : "monthly"}
                  />
                )}
              </Card>
            );
          })}
        </div>

        {/* Comparison Matrix */}
        <Card className="overflow-x-auto p-0">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-lg font-black">
              {lang === "en" ? "Full Capability Matrix" : "Tam Özellik Karşılaştırması"}
            </h2>
          </div>
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-black uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">{lang === "en" ? "Capability" : "Özellik"}</th>
                <th className="px-4 py-3">Free</th>
                <th className="px-4 py-3">Basic</th>
                <th className="px-4 py-3 text-indigo-700">Standard</th>
                <th className="px-4 py-3">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-bold text-slate-900">{row.feature}</td>
                  <td className="px-4 py-3 text-slate-500">{row.free}</td>
                  <td className="px-4 py-3 font-semibold">{row.basic}</td>
                  <td className="px-4 py-3 font-black text-indigo-700">{row.standard}</td>
                  <td className="px-4 py-3 font-black text-emerald-700">{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}