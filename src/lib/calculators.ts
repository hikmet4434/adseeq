export type ProfitMarginInput = {
  sellingPrice: number;
  cogs: number;
  shippingCost: number;
  adCpa: number;
  paymentFeePct: number;
  returnRatePct?: number;
};

export type ProfitMarginResult = {
  grossRevenue: number;
  paymentFee: number;
  refundAllowance: number;
  totalCostPerOrder: number;
  netProfitPerOrder: number;
  netMarginPct: number;
  grossMarginPct: number;
  roas: number | null;
  breakEvenRoas: number | null;
  breakEvenCpa: number;
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function calculateProfitMargin(input: ProfitMarginInput): ProfitMarginResult {
  const price = Math.max(0, Number(input.sellingPrice) || 0);
  const cogs = Math.max(0, Number(input.cogs) || 0);
  const shipping = Math.max(0, Number(input.shippingCost) || 0);
  const adCpa = Math.max(0, Number(input.adCpa) || 0);
  const feePct = Math.min(30, Math.max(0, Number(input.paymentFeePct) || 0));
  const returnPct = Math.min(50, Math.max(0, Number(input.returnRatePct) || 0));

  const paymentFee = round2(price * (feePct / 100));
  const refundAllowance = round2(price * (returnPct / 100));
  const marginBeforeAds = price - cogs - shipping - paymentFee - refundAllowance;
  const totalCostPerOrder = round2(cogs + shipping + paymentFee + refundAllowance + adCpa);
  const netProfitPerOrder = round2(price - totalCostPerOrder);
  const netMarginPct = price > 0 ? round2((netProfitPerOrder / price) * 100) : 0;
  const grossMarginPct = price > 0 ? round2((marginBeforeAds / price) * 100) : 0;
  const roas = adCpa > 0 ? round2(price / adCpa) : null;
  const breakEvenRoas = marginBeforeAds > 0 && price > 0 ? round2(price / marginBeforeAds) : null;
  const breakEvenCpa = round2(Math.max(0, marginBeforeAds));

  return {
    grossRevenue: round2(price),
    paymentFee,
    refundAllowance,
    totalCostPerOrder,
    netProfitPerOrder,
    netMarginPct,
    grossMarginPct,
    roas,
    breakEvenRoas,
    breakEvenCpa
  };
}

export function calculateRoasBreakeven(params: {
  sellingPrice: number;
  cogs: number;
  shippingCost: number;
  paymentFeePct: number;
}) {
  const res = calculateProfitMargin({ ...params, adCpa: 0, returnRatePct: 0 });
  return {
    contributionMargin: res.breakEvenCpa,
    grossMarginPct: res.grossMarginPct,
    breakEvenRoas: res.breakEvenRoas
  };
}

export function calculateTargetCpa(params: {
  sellingPrice: number;
  cogs: number;
  shippingCost: number;
  paymentFeePct: number;
  desiredProfitMarginPct: number;
}) {
  const res = calculateProfitMargin({ ...params, adCpa: 0, returnRatePct: 0 });
  const desiredProfit = Math.max(0, params.sellingPrice * (Math.max(0, params.desiredProfitMarginPct) / 100));
  const maxAllowedCpa = round2(Math.max(0, res.breakEvenCpa - desiredProfit));
  const targetRoas = maxAllowedCpa > 0 ? round2(params.sellingPrice / maxAllowedCpa) : null;
  return { maxAllowedCpa, targetRoas, desiredProfit: round2(desiredProfit) };
}

export type ScalingSimulationDay = {
  day: number;
  dailySpend: number;
  cumSpend: number;
  estClicks: number;
  estOrders: number;
  cumRevenue: number;
  cumNetProfit: number;
};

export function simulateScalingBudget(params: {
  dailyBudget: number;
  days: number;
  cpc: number;
  cvrPct: number;
  aov: number;
  cogsRatioPct: number;
}): ScalingSimulationDay[] {
  const days = Math.min(90, Math.max(1, Math.round(params.days || 30)));
  const dailyBudget = Math.max(1, params.dailyBudget || 50);
  const cpc = Math.max(0.05, params.cpc || 0.8);
  const cvr = Math.min(25, Math.max(0.1, params.cvrPct || 2.2)) / 100;
  const aov = Math.max(1, params.aov || 49);
  const cogsRatio = Math.min(90, Math.max(0, params.cogsRatioPct || 35)) / 100;

  const rows: ScalingSimulationDay[] = [];
  let cumSpend = 0;
  let cumRevenue = 0;
  let cumNetProfit = 0;

  for (let day = 1; day <= days; day += 1) {
    // Gentle 20% ramp every 7 days when profitable simulation is modeled
    const clicks = dailyBudget / cpc;
    const orders = clicks * cvr;
    const revenue = orders * aov;
    const productCosts = revenue * cogsRatio;
    const dayProfit = revenue - productCosts - dailyBudget;
    cumSpend += dailyBudget;
    cumRevenue += revenue;
    cumNetProfit += dayProfit;
    rows.push({
      day,
      dailySpend: round2(dailyBudget),
      cumSpend: round2(cumSpend),
      estClicks: Math.round(clicks),
      estOrders: round2(orders),
      cumRevenue: round2(cumRevenue),
      cumNetProfit: round2(cumNetProfit)
    });
  }
  return rows;
}

function csvEscape(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export type LaunchPlanExportInput = {
  name: string;
  platform: string;
  objective: string;
  dailyBudgetEur: number;
  countries: string[];
  campaigns: Array<{ name: string; adSetName: string; budgetPct: number; targeting: string }>;
  creatives: Array<{ title: string; headline: string; primaryText: string; landingUrl: string; cta?: string }>;
};

export function exportMetaBulkCsv(plan: LaunchPlanExportInput): string {
  const headers = [
    "Campaign Name",
    "Campaign Objective",
    "Campaign Daily Budget",
    "Ad Set Name",
    "Countries",
    "Targeting Summary",
    "Ad Name",
    "Headline",
    "Primary Text",
    "Website URL",
    "Call to Action",
    "URL Tags"
  ];
  const lines: string[] = [headers.join(",")];
  const countries = plan.countries.length ? plan.countries.join("|") : "US";
  const campaigns = plan.campaigns.length
    ? plan.campaigns
    : [{ name: plan.name, adSetName: "Broad 18-65+", budgetPct: 100, targeting: "Open Broad" }];
  const creatives = plan.creatives.length
    ? plan.creatives
    : [{ title: "Creative 01", headline: plan.name, primaryText: "Primary ad copy placeholder", landingUrl: "https://example.com", cta: "SHOP_NOW" }];

  for (const camp of campaigns) {
    const budget = round2((plan.dailyBudgetEur * (camp.budgetPct || 100)) / 100);
    for (const cr of creatives) {
      const utm = `utm_source=${plan.platform.toLowerCase()}&utm_medium=paid&utm_campaign=${encodeURIComponent(camp.name)}&utm_content=${encodeURIComponent(cr.title)}`;
      lines.push(
        [
          camp.name,
          plan.objective,
          budget,
          camp.adSetName,
          countries,
          camp.targeting,
          cr.title,
          cr.headline,
          cr.primaryText,
          cr.landingUrl,
          cr.cta || "SHOP_NOW",
          utm
        ]
          .map(csvEscape)
          .join(",")
      );
    }
  }
  return lines.join("\n");
}
