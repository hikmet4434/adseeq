import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { getFeatureLimit, planFromUser } from "@/lib/plans";
import { BrandTrackerClient } from "./brand-tracker-client";

export default async function BrandTrackerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const query = resolved.q?.trim() || "";
  const limit = getFeatureLimit(planFromUser(user as any), "followed_brands");

  const [brands, tracked, alerts, landers] = await Promise.all([
    prisma.brandPage.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { websiteDomain: { contains: query, mode: "insensitive" } },
              { niche: { contains: query, mode: "insensitive" } },
            ],
          }
        : {},
      orderBy: [{ ads: { _count: "desc" } }, { name: "asc" }],
      take: 48,
      include: {
        store: { select: { id: true, name: true, domain: true, estRevenue30dMax: true } },
        ads: {
          select: {
            id: true,
            source: true,
            mediaType: true,
            estimatedSpendMax: true,
            daysRunning: true,
            headline: true,
          },
          take: 40,
        },
        _count: { select: { ads: true } },
      },
    }),
    prisma.trackedBrand.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        brandPage: {
          include: {
            store: { select: { id: true, name: true, domain: true, estRevenue30dMax: true } },
            ads: {
              select: {
                id: true,
                source: true,
                mediaType: true,
                estimatedSpendMax: true,
                daysRunning: true,
                headline: true,
              },
              take: 40,
            },
            _count: { select: { ads: true } },
          },
        },
      },
    }),
    prisma.brandAlert.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        trackedBrand: {
          include: { brandPage: { select: { id: true, name: true, websiteDomain: true } } },
        },
      },
    }),
    prisma.lander.findMany({
      orderBy: { activeAdsCount: "desc" },
      take: 16,
      select: {
        id: true,
        url: true,
        domain: true,
        title: true,
        pageType: true,
        activeAdsCount: true,
      },
    }),
  ]);

  const trackedByBrand: Record<string, { id: string; folderName: string | null; notes: string | null }> = {};
  for (const row of tracked) {
    trackedByBrand[row.brandPageId] = {
      id: row.id,
      folderName: row.folderName,
      notes: row.notes,
    };
  }

  function mapBrand(b: (typeof brands)[number]) {
    let imageCount = 0;
    let videoCount = 0;
    let carouselCount = 0;
    let totalSpendMax = 0;
    let maxDays = 0;
    const sources: Record<string, number> = {};

    for (const ad of b.ads) {
      if (ad.mediaType === "VIDEO") videoCount++;
      else if (ad.mediaType === "CAROUSEL") carouselCount++;
      else imageCount++;
      totalSpendMax += ad.estimatedSpendMax ?? 0;
      if ((ad.daysRunning ?? 0) > maxDays) maxDays = ad.daysRunning ?? 0;
      sources[ad.source] = (sources[ad.source] || 0) + 1;
    }

    return {
      id: b.id,
      name: b.name,
      source: b.source,
      websiteDomain: b.websiteDomain,
      country: b.country,
      niche: b.niche,
      fbLikes: b.fbLikes,
      igFollowers: b.igFollowers,
      adsCount: b._count.ads,
      imageCount,
      videoCount,
      carouselCount,
      totalSpendMax,
      maxDays,
      sources,
      store: b.store,
    };
  }

  const serializedBrands = brands.map(mapBrand);
  const serializedTracked = tracked.map((item) => ({
    id: item.id,
    brandPageId: item.brandPageId,
    folderName: item.folderName,
    notes: item.notes,
    createdAt: item.createdAt.toISOString(),
    brand: mapBrand(item.brandPage),
  }));

  const serializedAlerts = alerts.map((a) => ({
    id: a.id,
    adId: a.adId,
    type: a.type,
    title: a.title,
    readAt: a.readAt ? a.readAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
    brandName: a.trackedBrand.brandPage.name,
    brandDomain: a.trackedBrand.brandPage.websiteDomain,
  }));

  return (
    <BrandTrackerClient
      query={query}
      brands={serializedBrands}
      tracked={serializedTracked}
      alerts={serializedAlerts}
      landers={landers}
      initialTrackedByBrand={trackedByBrand}
      limit={limit}
    />
  );
}
