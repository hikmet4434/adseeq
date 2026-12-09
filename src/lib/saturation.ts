export type SaturationTier = "UNTAPPED" | "RISING" | "COMPETITIVE" | "SATURATED";

export type SaturationInputAd = {
  id: string;
  brandPageId: string | null;
  status: string;
  daysRunning: number | null;
  mediaType: string;
  countries: string[];
};

export type SaturationMetrics = {
  score: number;
  tier: SaturationTier;
  totalAds: number;
  activeAds: number;
  uniqueBrands: number;
  avgDaysRunning: number;
  activeRatioPct: number;
  mediaMix: Record<string, number>;
  topCountries: Array<{ country: string; count: number }>;
  recommendationKey: "untapped" | "rising" | "competitive" | "saturated";
};

export function computeSaturationMetrics(ads: SaturationInputAd[]): SaturationMetrics {
  const totalAds = ads.length;
  const activeAds = ads.filter((ad) => ad.status === "ACTIVE").length;
  const uniqueBrands = new Set(ads.map((ad) => ad.brandPageId || ad.id)).size;
  const days = ads.map((ad) => ad.daysRunning || 0);
  const avgDaysRunning = totalAds ? Math.round(days.reduce((sum, d) => sum + d, 0) / totalAds) : 0;
  const activeRatioPct = totalAds ? Math.round((activeAds / totalAds) * 100) : 0;

  const mediaMix: Record<string, number> = {};
  const countryMap = new Map<string, number>();
  for (const ad of ads) {
    mediaMix[ad.mediaType] = (mediaMix[ad.mediaType] || 0) + 1;
    for (const c of ad.countries || []) {
      countryMap.set(c, (countryMap.get(c) || 0) + 1);
    }
  }
  const topCountries = [...countryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([country, count]) => ({ country, count }));

  // Saturation Index 0-100: driven by unique advertiser competition, total ad density, and longevity.
  const brandPressure = Math.min(1, uniqueBrands / 25) * 50;
  const volumePressure = Math.min(1, totalAds / 60) * 30;
  const longevityPressure = Math.min(1, avgDaysRunning / 60) * 20;
  const score = totalAds === 0 ? 0 : Math.min(100, Math.round(brandPressure + volumePressure + longevityPressure));

  const tier: SaturationTier =
    score >= 70 ? "SATURATED" : score >= 45 ? "COMPETITIVE" : score >= 20 ? "RISING" : "UNTAPPED";

  const recommendationKey =
    tier === "SATURATED" ? "saturated" : tier === "COMPETITIVE" ? "competitive" : tier === "RISING" ? "rising" : "untapped";

  return {
    score,
    tier,
    totalAds,
    activeAds,
    uniqueBrands,
    avgDaysRunning,
    activeRatioPct,
    mediaMix,
    topCountries,
    recommendationKey
  };
}
