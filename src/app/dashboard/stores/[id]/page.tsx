import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { StoreDetailClient } from "./store-detail-client";

export default async function StoreDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      products: { orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }], take: 60 },
      snapshots: { orderBy: { date: "asc" }, take: 30 },
      pixels: true,
      apps: true,
      brandPages: {
        include: {
          ads: {
            take: 12,
            orderBy: { daysRunning: "desc" },
            include: { creatives: { take: 1 } },
          },
        },
      },
    },
  });

  if (!store) notFound();

  const [tracked, landers, similarRows] = await Promise.all([
    prisma.trackedStore.findUnique({
      where: { userId_storeId: { userId: user.id, storeId: store.id } },
      select: { id: true },
    }),
    prisma.lander.findMany({
      where: { OR: [{ storeId: store.id }, { domain: store.domain }] },
      orderBy: { activeAdsCount: "desc" },
      take: 6,
    }),
    prisma.store.findMany({
      where: { id: { not: store.id }, ...(store.niche ? { niche: store.niche } : {}) },
      take: 8,
      orderBy: { monthlyVisits: "desc" },
    }),
  ]);

  const serializedStore = {
    id: store.id,
    name: store.name,
    domain: store.domain,
    logoUrl: store.logoUrl,
    platform: store.platform,
    country: store.country,
    currency: store.currency,
    language: store.language,
    niche: store.niche,
    shopUrl: store.shopUrl,
    shopifyTheme: store.shopifyTheme,
    productCount: store.productCount,
    collectionCount: store.collectionCount,
    trustpilotScore: store.trustpilotScore,
    trustpilotReviewCount: store.trustpilotReviewCount,
    monthlyVisits: store.monthlyVisits,
    monthlyVisitGrowth: store.monthlyVisitGrowth,
    estRevenue24hMin: store.estRevenue24hMin,
    estRevenue24hMax: store.estRevenue24hMax,
    estRevenue30dMin: store.estRevenue30dMin,
    estRevenue30dMax: store.estRevenue30dMax,
    trafficCountries: store.trafficCountries as Record<string, number> | Array<{ country: string; share: number }> | null,
    socials: store.socials as Record<string, any> | null,
    dataSince: store.dataSince ? store.dataSince.toISOString() : null,
    pixels: store.pixels.map((p) => ({ id: p.id, type: p.type, value: p.value })),
    apps: store.apps.map((a) => ({ id: a.id, name: a.name, category: a.category })),
    snapshots: store.snapshots.map((snap) => ({
      id: snap.id,
      date: snap.date.toISOString(),
      monthlyVisits: snap.monthlyVisits,
      estRevenueMin: snap.estRevenueMin,
      estRevenueMax: snap.estRevenueMax,
      activeAdsCount: snap.activeAdsCount,
      productCount: snap.productCount,
    })),
    products: store.products.map((p) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      imageUrl: p.imageUrl,
      productUrl: p.productUrl,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      currency: p.currency,
      isBestSeller: p.isBestSeller,
    })),
    ads: store.brandPages.flatMap((bp) =>
      bp.ads.map((ad) => ({
        id: ad.id,
        headline: ad.headline,
        primaryText: ad.primaryText,
        source: ad.source,
        mediaType: ad.mediaType,
        status: ad.status,
        daysRunning: ad.daysRunning,
        landingUrl: ad.landingUrl,
        productUrl: ad.productUrl,
        externalAdId: ad.externalAdId,
        brandName: bp.name,
        creative: ad.creatives[0]
          ? {
              id: ad.creatives[0].id,
              type: ad.creatives[0].type,
              url: ad.creatives[0].url,
              thumbnailUrl: ad.creatives[0].thumbnailUrl,
              width: ad.creatives[0].width,
              height: ad.creatives[0].height,
            }
          : null,
      }))
    ),
    similarStores: similarRows.map((sim) => ({
      id: sim.id,
      name: sim.name,
      domain: sim.domain,
      country: sim.country,
      estRevenue30dMax: sim.estRevenue30dMax,
      score: 0,
    })),
    landers: landers.map((l) => ({
      id: l.id,
      title: l.title,
      url: l.url,
      pageType: l.pageType,
      activeAdsCount: l.activeAdsCount,
      daysRunningMax: l.daysRunningMax,
    })),
  };

  return <StoreDetailClient store={serializedStore} initialTrackedId={tracked?.id ?? null} />;
}
