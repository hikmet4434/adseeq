"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import {
  calculateProfitMargin,
  calculateRoasBreakeven,
  calculateTargetCpa,
  exportMetaBulkCsv,
  simulateScalingBudget,
} from "@/lib/calculators";
import { useLang } from "@/lib/use-lang";
import { formatMoney, useCurrency } from "@/lib/use-currency";

type LaunchPlanRow = {
  id: string;
  name: string;
  platform: string;
  objective: string;
  dailyBudgetEur: number;
  targetCpaEur: number | null;
  targetRoas: number | null;
  countries: string[];
  campaigns: Array<{ name: string; adSetName: string; budgetPct: number; targeting: string }>;
  creatives: Array<{ title: string; headline: string; primaryText: string; landingUrl: string; cta?: string }>;
  status: string;
  createdAt: string;
};

type SavedCalcRow = {
  id: string;
  type: string;
  name: string;
  inputs: Record<string, any>;
  outputs: Record<string, any>;
  createdAt: string;
};

export function LauncherClient({
  initialPlans,
  initialCalculations,
}: {
  initialPlans: LaunchPlanRow[];
  initialCalculations: SavedCalcRow[];
}) {
  const [lang] = useLang();
  const [currency] = useCurrency();
  const [tab, setTab] = useState<"economics" | "simulator" | "blueprint">("economics");

  // Saved state
  const [plans, setPlans] = useState<LaunchPlanRow[]>(initialPlans);
  const [calculations, setCalculations] = useState<SavedCalcRow[]>(initialCalculations);

  // Calculator state
  const [calcName, setCalcName] = useState("Serum Winner Economics");
  const [sellingPrice, setSellingPrice] = useState(49);
  const [cogs, setCogs] = useState(11);
  const [shippingCost, setShippingCost] = useState(4.5);
  const [adCpa, setAdCpa] = useState(16);
  const [paymentFeePct, setPaymentFeePct] = useState(3.2);
  const [returnRatePct, setReturnRatePct] = useState(4);
  const [desiredProfitPct, setDesiredProfitPct] = useState(20);
  const [savingCalc, setSavingCalc] = useState(false);

  const profitRes = calculateProfitMargin({
    sellingPrice,
    cogs,
    shippingCost,
    adCpa,
    paymentFeePct,
    returnRatePct,
  });
  const roasRes = calculateRoasBreakeven({ sellingPrice, cogs, shippingCost, paymentFeePct });
  const cpaRes = calculateTargetCpa({
    sellingPrice,
    cogs,
    shippingCost,
    paymentFeePct,
    desiredProfitMarginPct: desiredProfitPct,
  });

  // Scaling Simulator state
  const [simDailyBudget, setSimDailyBudget] = useState(150);
  const [simDays, setSimDays] = useState(30);
  const [simCpc, setSimCpc] = useState(0.75);
  const [simCvrPct, setSimCvrPct] = useState(2.6);
  const [simAov, setSimAov] = useState(54);
  const [simCogsPct, setSimCogsPct] = useState(32);

  const simRows = simulateScalingBudget({
    dailyBudget: simDailyBudget,
    days: simDays,
    cpc: simCpc,
    cvrPct: simCvrPct,
    aov: simAov,
    cogsRatioPct: simCogsPct,
  });
  const finalSim = simRows[simRows.length - 1];

  // Blueprint builder state
  const [planName, setPlanName] = useState("Q4 US Broad Scaling");
  const [platform, setPlatform] = useState("META");
  const [objective, setObjective] = useState("CONVERSIONS");
  const [dailyBudgetEur, setDailyBudgetEur] = useState(120);
  const [countriesStr, setCountriesStr] = useState("US, GB, CA");
  const [adSetName, setAdSetName] = useState("Broad 18-65+ Open");
  const [targeting, setTargeting] = useState("Broad · Advantage+ Shopping");
  const [creativeHeadline, setCreativeHeadline] = useState("Save 30% Today — Dermatologist Backed Glow");
  const [creativePrimary, setCreativePrimary] = useState("Over 14,000+ 5-star reviews. Free express shipping & 60-day guarantee.");
  const [creativeUrl, setCreativeUrl] = useState("https://example.com/products/hero-serum");
  const [savingPlan, setSavingPlan] = useState(false);

  async function saveCalculation(type: "PROFIT" | "SCALING") {
    if (savingCalc) return;
    setSavingCalc(true);
    try {
      const payload =
        type === "PROFIT"
          ? {
              type,
              name: calcName.trim() || "Profit Margin Calculation",
              inputs: { sellingPrice, cogs, shippingCost, adCpa, paymentFeePct, returnRatePct, desiredProfitPct },
              outputs: {
                netProfitPerOrder: profitRes.netProfitPerOrder,
                netMarginPct: profitRes.netMarginPct,
                breakEvenRoas: profitRes.breakEvenRoas,
                breakEvenCpa: profitRes.breakEvenCpa,
                maxAllowedCpa: cpaRes.maxAllowedCpa,
              },
            }
          : {
              type,
              name: `${simDays}d Scale @ ${simDailyBudget}/day`,
              inputs: { simDailyBudget, simDays, simCpc, simCvrPct, simAov, simCogsPct },
              outputs: {
                cumSpend: finalSim?.cumSpend ?? 0,
                cumRevenue: finalSim?.cumRevenue ?? 0,
                cumNetProfit: finalSim?.cumNetProfit ?? 0,
              },
            };

      const res = await fetch("/api/calculations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setCalculations((prev) => [
          { ...json.data, createdAt: new Date(json.data.createdAt).toISOString() },
          ...prev,
        ]);
      }
    } finally {
      setSavingCalc(false);
    }
  }

  async function deleteCalculation(id: string) {
    const res = await fetch(`/api/calculations?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setCalculations((prev) => prev.filter((c) => c.id !== id));
  }

  async function saveLaunchPlan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!planName.trim() || savingPlan) return;
    setSavingPlan(true);
    try {
      const countries = countriesStr
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
      const res = await fetch("/api/launcher", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: planName.trim(),
          platform,
          objective,
          dailyBudgetEur: Number(dailyBudgetEur) || 50,
          targetCpaEur: cpaRes.maxAllowedCpa,
          targetRoas: roasRes.breakEvenRoas,
          countries: countries.length ? countries : ["US"],
          campaigns: [{ name: planName.trim(), adSetName, budgetPct: 100, targeting }],
          creatives: [
            {
              title: "Hook A · Broad",
              headline: creativeHeadline,
              primaryText: creativePrimary,
              landingUrl: creativeUrl,
              cta: "SHOP_NOW",
            },
          ],
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setPlans((prev) => [
          { ...json.data, createdAt: new Date(json.data.createdAt).toISOString() },
          ...prev,
        ]);
      }
    } finally {
      setSavingPlan(false);
    }
  }

  async function deleteLaunchPlan(id: string) {
    const res = await fetch(`/api/launcher?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setPlans((prev) => prev.filter((p) => p.id !== id));
  }

  function downloadCsvForPlan(plan: {
    name: string;
    platform: string;
    objective: string;
    dailyBudgetEur: number;
    countries: string[];
    campaigns: Array<{ name: string; adSetName: string; budgetPct: number; targeting: string }>;
    creatives: Array<{ title: string; headline: string; primaryText: string; landingUrl: string; cta?: string }>;
  }) {
    const csv = exportMetaBulkCsv(plan);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "launch-plan"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // SVG chart bounds for scaling simulator
  const chartW = 660;
  const chartH = 210;
  const padX = 28;
  const padY = 20;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;
  const maxSimVal = Math.max(100, ...simRows.map((r) => Math.max(r.cumRevenue, r.cumSpend)));
  const minSimVal = Math.min(0, ...simRows.map((r) => r.cumNetProfit));
  const simSpan = Math.max(100, maxSimVal - minSimVal);

  function mapSimY(val: number) {
    return padY + usableH - ((val - minSimVal) / simSpan) * usableH;
  }
  function mapSimX(idx: number) {
    if (simRows.length <= 1) return padX + usableW / 2;
    return padX + (idx / (simRows.length - 1)) * usableW;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">
          📐 {lang === "en" ? "Media Buying & Finance Suite" : "Medya Planlama & Kâr Paketi"}
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight">
          {lang === "en" ? "Ad Launcher & Profit Margin Suite" : "Reklam Başlatıcı & Kâr Hesaplayıcı"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {lang === "en"
            ? "Calculate break-even ROAS & max CPA, model 30-day scaling cashflow, and export ready Meta Ads Manager Bulk CSV sheets."
            : "Başabaş ROAS ve maksimum CPA hesaplayın, 30 günlük bütçe ölçekleme simülasyonu yapın ve Meta Ads Manager toplu CSV çıktısı alın."}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["economics", lang === "en" ? "1. Profit, ROAS & Target CPA" : "1. Kâr, ROAS & Hedef CPA"],
            ["simulator", lang === "en" ? "2. Scaling Budget Simulator" : "2. Ölçekleme Simülatörü"],
            ["blueprint", lang === "en" ? "3. Campaign Builder & Bulk CSV" : "3. Kampanya Planı & Toplu CSV"],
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

      {/* TAB 1: Unit Economics Calculators */}
      {tab === "economics" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h2 className="text-base font-black">
              {lang === "en" ? "Order Economics Inputs" : "Sipariş Ekonomisi Girdileri"}
            </h2>
            <input
              value={calcName}
              onChange={(e) => setCalcName(e.target.value)}
              placeholder="Calculation label..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold"
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Selling Price (AOV)" : "Satış Fiyatı (AOV)"}</span>
                <input
                  type="number"
                  step="0.5"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Product Cost (COGS)" : "Ürün Maliyeti (COGS)"}</span>
                <input
                  type="number"
                  step="0.5"
                  value={cogs}
                  onChange={(e) => setCogs(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Shipping & Pick/Pack" : "Kargo & Paketleme"}</span>
                <input
                  type="number"
                  step="0.5"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Expected Ad CPA" : "Beklenen Reklam CPA"}</span>
                <input
                  type="number"
                  step="0.5"
                  value={adCpa}
                  onChange={(e) => setAdCpa(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Gateway Fee %" : "Ödeme Komisyonu %"}</span>
                <input
                  type="number"
                  step="0.1"
                  value={paymentFeePct}
                  onChange={(e) => setPaymentFeePct(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Return / Refund %" : "İade Oranı %"}</span>
                <input
                  type="number"
                  step="0.5"
                  value={returnRatePct}
                  onChange={(e) => setReturnRatePct(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-500">
                {lang === "en" ? "Target Net Margin % (for Max CPA goal)" : "Hedef Net Kâr Marjı %"}
              </span>
              <input
                type="number"
                step="1"
                value={desiredProfitPct}
                onChange={(e) => setDesiredProfitPct(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
              />
            </label>
            <button
              type="button"
              disabled={savingCalc}
              onClick={() => saveCalculation("PROFIT")}
              className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white hover:bg-slate-800"
            >
              {savingCalc ? "..." : lang === "en" ? "💾 Save Snapshot to History" : "💾 Hesabı Kaydet"}
            </button>
          </Card>

          <div className="space-y-4">
            <Card className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Net Profit / Order" : "Sipariş Başı Net Kâr"}
                </div>
                <div
                  className={`mt-1 text-2xl font-black ${
                    profitRes.netProfitPerOrder >= 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {formatMoney(profitRes.netProfitPerOrder, currency)} ({profitRes.netMarginPct}%)
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Break-Even ROAS" : "Başabaş ROAS"}
                </div>
                <div className="mt-1 text-2xl font-black text-indigo-700">
                  {roasRes.breakEvenRoas ? `${roasRes.breakEvenRoas}x` : "—"}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? "Max Break-Even CPA" : "Maksimum Başabaş CPA"}
                </div>
                <div className="mt-1 text-2xl font-black">{formatMoney(profitRes.breakEvenCpa, currency)}</div>
              </div>
              <div className="rounded-2xl bg-indigo-50 p-4">
                <div className="text-xs font-bold uppercase text-indigo-600">
                  {lang === "en" ? `Target CPA (@ ${desiredProfitPct}% net)` : `Hedef CPA (%${desiredProfitPct} kâr)`}
                </div>
                <div className="mt-1 text-2xl font-black text-indigo-900">
                  {formatMoney(cpaRes.maxAllowedCpa, currency)}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-indigo-700">
                  Target ROAS: {cpaRes.targetRoas ? `${cpaRes.targetRoas}x` : "—"}
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                {lang === "en" ? "Saved Calculations" : "Kayıtlı Hesaplamalar"} ({calculations.length})
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {calculations.length === 0 ? (
                  <p className="text-slate-500">{lang === "en" ? "No saved calculations yet." : "Henüz kayıtlı hesap yok."}</p>
                ) : (
                  calculations.slice(0, 6).map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5">
                      <div>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-black">{c.type}</span>{" "}
                        <span className="font-black text-slate-900">{c.name}</span>
                        <div className="mt-0.5 text-slate-500">
                          {c.type === "PROFIT"
                            ? `Margin ${c.outputs.netMarginPct}% · BE ROAS ${c.outputs.breakEvenRoas}x`
                            : `Rev ${c.outputs.cumRevenue} · Net ${c.outputs.cumNetProfit}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCalculation(c.id)}
                        className="font-bold text-rose-600 hover:underline"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: Scaling Simulator */}
      {tab === "simulator" && (
        <div className="space-y-6">
          <Card>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Daily Ad Spend" : "Günlük Bütçe"}</span>
                <input
                  type="number"
                  value={simDailyBudget}
                  onChange={(e) => setSimDailyBudget(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">{lang === "en" ? "Days" : "Gün Sayısı"}</span>
                <input
                  type="number"
                  min="7"
                  max="90"
                  value={simDays}
                  onChange={(e) => setSimDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">CPC</span>
                <input
                  type="number"
                  step="0.05"
                  value={simCpc}
                  onChange={(e) => setSimCpc(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">CVR %</span>
                <input
                  type="number"
                  step="0.1"
                  value={simCvrPct}
                  onChange={(e) => setSimCvrPct(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">AOV</span>
                <input
                  type="number"
                  value={simAov}
                  onChange={(e) => setSimAov(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-500">COGS %</span>
                <input
                  type="number"
                  value={simCogsPct}
                  onChange={(e) => setSimCogsPct(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-black"
                />
              </label>
            </div>
          </Card>

          {finalSim && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? `${simDays}d Total Ad Spend` : `${simDays}g Toplam Reklam`}
                </div>
                <div className="mt-1 text-2xl font-black">{formatMoney(finalSim.cumSpend, currency)}</div>
              </Card>
              <Card>
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? `${simDays}d Projected Revenue` : `${simDays}g Tahmini Ciro`}
                </div>
                <div className="mt-1 text-2xl font-black text-indigo-700">
                  {formatMoney(finalSim.cumRevenue, currency)}
                </div>
              </Card>
              <Card>
                <div className="text-xs font-bold uppercase text-slate-400">
                  {lang === "en" ? `${simDays}d Cumulative Net Profit` : `${simDays}g Net Kâr`}
                </div>
                <div
                  className={`mt-1 text-2xl font-black ${
                    finalSim.cumNetProfit >= 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {formatMoney(finalSim.cumNetProfit, currency)}
                </div>
              </Card>
            </div>
          )}

          {/* Pure SVG Cumulative Curve */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black">
                {lang === "en" ? "Cumulative Cashflow Curve" : "Kümülatif Nakit Akışı Eğrisi"}
              </h2>
              <button
                type="button"
                disabled={savingCalc}
                onClick={() => saveCalculation("SCALING")}
                className="rounded-xl bg-slate-950 px-3.5 py-1.5 text-xs font-black text-white"
              >
                💾 {lang === "en" ? "Save Scenario" : "Senaryoyu Kaydet"}
              </button>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-4 w-full">
              <polyline
                fill="none"
                stroke="#4f46e5"
                strokeWidth="3"
                points={simRows.map((r, i) => `${mapSimX(i)},${mapSimY(r.cumRevenue)}`).join(" ")}
              />
              <polyline
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="4 4"
                points={simRows.map((r, i) => `${mapSimX(i)},${mapSimY(r.cumSpend)}`).join(" ")}
              />
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                points={simRows.map((r, i) => `${mapSimX(i)},${mapSimY(r.cumNetProfit)}`).join(" ")}
              />
            </svg>
            <div className="mt-2 flex flex-wrap gap-6 text-xs font-bold">
              <span className="text-indigo-600">━━ Revenue</span>
              <span className="text-emerald-600">━━ Net Profit</span>
              <span className="text-slate-500">┄┄ Ad Spend</span>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: Campaign Blueprint & Bulk CSV */}
      {tab === "blueprint" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-base font-black">
              {lang === "en" ? "Create Campaign Blueprint & Bulk CSV" : "Kampanya Planı & Meta Toplu CSV"}
            </h2>
            <form onSubmit={saveLaunchPlan} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  required
                  placeholder="Campaign name"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                />
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                >
                  <option value="META">META ADS</option>
                  <option value="TIKTOK">TIKTOK ADS</option>
                  <option value="GOOGLE">GOOGLE ADS</option>
                </select>
                <input
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="CONVERSIONS"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                />
                <input
                  type="number"
                  value={dailyBudgetEur}
                  onChange={(e) => setDailyBudgetEur(Number(e.target.value))}
                  placeholder="Daily budget EUR"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  value={countriesStr}
                  onChange={(e) => setCountriesStr(e.target.value)}
                  placeholder="US, GB, DE"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                />
                <input
                  value={adSetName}
                  onChange={(e) => setAdSetName(e.target.value)}
                  placeholder="Ad Set Name"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                />
              </div>

              <input
                value={targeting}
                onChange={(e) => setTargeting(e.target.value)}
                placeholder="Targeting summary"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
              />
              <input
                value={creativeHeadline}
                onChange={(e) => setCreativeHeadline(e.target.value)}
                placeholder="Ad Headline"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
              />
              <textarea
                value={creativePrimary}
                onChange={(e) => setCreativePrimary(e.target.value)}
                rows={2}
                placeholder="Primary ad text..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
              <input
                value={creativeUrl}
                onChange={(e) => setCreativeUrl(e.target.value)}
                placeholder="Landing URL"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="rounded-xl bg-slate-950 px-4 py-2 font-black text-white hover:bg-slate-800"
                >
                  {savingPlan ? "..." : lang === "en" ? "Save Launch Plan" : "Planı Kaydet"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvForPlan({
                      name: planName,
                      platform,
                      objective,
                      dailyBudgetEur,
                      countries: countriesStr.split(",").map((c) => c.trim().toUpperCase()).filter(Boolean),
                      campaigns: [{ name: planName, adSetName, budgetPct: 100, targeting }],
                      creatives: [
                        {
                          title: "Hook A",
                          headline: creativeHeadline,
                          primaryText: creativePrimary,
                          landingUrl: creativeUrl,
                          cta: "SHOP_NOW",
                        },
                      ],
                    })
                  }
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-black text-white hover:bg-indigo-700"
                >
                  ↓ {lang === "en" ? "Export Meta Bulk CSV" : "Meta Toplu CSV İndir"}
                </button>
              </div>
            </form>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-black">
              {lang === "en" ? "Saved Campaign Plans" : "Kayıtlı Kampanya Planları"} ({plans.length})
            </h2>
            {plans.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                {lang === "en" ? "No campaign plans saved yet." : "Henüz kampanya planı kaydedilmedi."}
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {plans.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                          {p.platform} · {p.objective}
                        </span>
                        <h3 className="mt-1 text-sm font-black text-slate-900">{p.name}</h3>
                        <p className="text-slate-500">
                          {formatMoney(p.dailyBudgetEur, currency)}/day · {p.countries.join(", ")}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => downloadCsvForPlan(p)}
                          className="rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-black text-white"
                        >
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLaunchPlan(p.id)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-rose-600"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
