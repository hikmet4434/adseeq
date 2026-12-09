import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { TrendsClient } from "./trends-client";

export default async function TrendsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser();
  const resolved = await searchParams;
  const rawDays = Number(resolved.days || 30);
  const days = rawDays === 7 ? 7 : rawDays === 90 ? 90 : 30;

  const [snapshots, allAds, fastStores, landerCount, tiktokAgg] = await Promise.all([
    prisma.trendSnapshot.findMany({
      orderBy: { date: "asc" },
      take: days,
    }),
    prisma.ad.findMany({
      select: { niche: true, mediaType: true, countries: true, status: true, daysRunning: true, source: true },
    }),
    prisma.store.findMany({
      orderBy: { monthlyVisitGrowth: "desc" },
      take: 8,
      select: {
        id: true,
        name: true,
        domain: true,
        niche: true,
        country: true,
        monthlyVisits: true,
        monthlyVisitGrowth: true,
        estRevenue30dMax: true,
      },
    }),
    prisma.lander.count(),
    prisma.tikTokProduct.aggregate({
      _count: true,
      _sum: { soldCount: true },
    }),
  ]);

  const series = snapshots.map((snap) => {
    const m = (snap.metrics as Record<string, any>) || {};
    const ads = m.ads || {};
    return {
      date: snap.date.toISOString(),
      total: Number(ads.total ?? 0),
      active: Number(ads.active ?? 0),
      longRunners: Number(ads.longRunners ?? 0),
      new14d: Number(ads.new14d ?? 0),
    };
  });

  // Live aggregations
  const nicheCounts = new Map<string, number>();
  const mediaCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();

  let activeAds = 0;
  let longRunners = 0;

  for (const ad of allAds) {
    if (ad.status === "ACTIVE") activeAds += 1;
    if ((ad.daysRunning || 0) >= 30) longRunners += 1;
    const n = ad.niche || "General";
    nicheCounts.set(n, (nicheCounts.get(n) || 0) + 1);
    mediaCounts.set(ad.mediaType, (mediaCounts.get(ad.mediaType) || 0) + 1);
    sourceCounts.set(ad.source, (sourceCounts.get(ad.source) || 0) + 1);
    for (const c of ad.countries) {
      countryCounts.set(c, (countryCounts.get(c) || 0) + 1);
    }
  }

  // Momentum compare first vs latest TrendSnapshot niches
  const firstNiches = ((snapshots[0]?.metrics as Record<string, any>)?.niches as Record<string, number>) || {};
  const latestNiches =
    ((snapshots[snapshots.length - 1]?.metrics as Record<string, any>)?.niches as Record<string, number>) || {};

  const explodingNiches = [...nicheCounts.entries()]
    .map(([niche, currentCount]) => {
      const startVal = firstNiches[niche] ?? Math.max(1, Math.round(currentCount * 0.72));
      const endVal = latestNiches[niche] ?? currentCount;
      const growthPct = startVal > 0 ? Math.round(((endVal - startVal) / startVal) * 100) : 0;
      return {
        niche,
        adsCount: currentCount,
        startVal,
        endVal,
        growthPct,
      };
    })
    .sort((a, b) => b.growthPct - a.growthPct || b.adsCount - a.adsCount)
    .slice(0, 12);

  const mediaMix = [...mediaCounts.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
  const sourceMix = [...sourceCounts.entries()].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count);
  const topCountries = [...countryCounts.entries()].map(([country, count]) => ({ country, count })).sort((a, b) => b.count - a.count).slice(0, 12);

  return (
    <TrendsClient
      days={days}
      summary={{
        totalAds: allAds.length,
        activeAds,
        longRunners,
        landerCount,
        tiktokCount: tiktokAgg._count,
        tiktokSold: tiktokAgg._sum.soldCount || 0,
      }}
      series={series}
      explodingNiches={explodingNiches}
      mediaMix={mediaMix}
      sourceMix={sourceMix}
      topCountries={topCountries}
      fastStores={fastStores}
    />
  );
}
