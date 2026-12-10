import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { planFromUser } from "@/lib/plans";
import { rankWinners } from "@/lib/winner-score";
import { DashboardHomeClient } from "./home-client";

export default async function DashboardHomePage() {
  const user = await requireUser();
  const plan = planFromUser(user as never);

  const realAdsExist = (await prisma.ad.count({ where: { externalAdId: { not: { startsWith: "demo_" } } } })) > 0;

  const [
    adsCount,
    storesCount,
    landersCount,
    briefsCount,
    trackedBrandsCount,
    savedAdsCount,
    candidateAds,
    fastStores,
    recentAlerts
  ] = await Promise.all([
    prisma.ad.count(realAdsExist ? { where: { externalAdId: { not: { startsWith: "demo_" } } } } : undefined),
    prisma.store.count(),
    prisma.lander.count(),
    prisma.creativeBrief.count({ where: { userId: user.id } }),
    prisma.trackedBrand.count({ where: { userId: user.id } }),
    prisma.savedAd.count({ where: { userId: user.id } }),
    prisma.ad.findMany({
      where: realAdsExist ? { externalAdId: { not: { startsWith: "demo_" } } } : undefined,
      include: { brandPage: { select: { name: true } }, creatives: { take: 1 } },
      orderBy: [{ daysRunning: "desc" }, { updatedAt: "desc" }],
      take: 24
    }),
    prisma.store.findMany({
      orderBy: [{ monthlyVisitGrowth: "desc" }, { estRevenue30dMax: "desc" }],
      take: 5
    }),
    prisma.brandAlert.findMany({
      where: { userId: user.id },
      include: { trackedBrand: { include: { brandPage: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 5
    })
  ]);

  const ranked = rankWinners(candidateAds).slice(0, 4).map(({ ad, winner }) => ({
    id: ad.id,
    externalAdId: ad.externalAdId,
    headline: ad.headline,
    daysRunning: ad.daysRunning,
    source: ad.source,
    mediaType: ad.mediaType,
    brandName: ad.brandPage?.name || null,
    productUrl: ad.productUrl || ad.landingUrl || null,
    score: winner.score,
    creative: ad.creatives[0] || null
  }));

  return (
    <DashboardHomeClient
      userName={user.name || user.email.split("@")[0] || "User"}
      planName={plan.name}
      counts={{
        ads: adsCount,
        stores: storesCount,
        landers: landersCount,
        briefs: briefsCount,
        trackedBrands: trackedBrandsCount,
        savedAds: savedAdsCount
      }}
      topWinners={ranked}
      fastStores={fastStores.map((s) => ({
        id: s.id,
        name: s.name,
        domain: s.domain,
        niche: s.niche,
        country: s.country,
        monthlyVisits: s.monthlyVisits,
        monthlyVisitGrowth: s.monthlyVisitGrowth,
        estRevenue30dMax: s.estRevenue30dMax
      }))}
      recentAlerts={recentAlerts.map((a) => ({
        id: a.id,
        title: a.title,
        brandName: a.trackedBrand.brandPage.name,
        createdAt: a.createdAt.toISOString()
      }))}
    />
  );
}
