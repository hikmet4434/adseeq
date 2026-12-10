import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { SavedAdsClient } from "./saved-ads-client";

export default async function SavedAdsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const activeFolderId = resolved.folderId || "ALL";

  const [folders, items, savedLanders] = await Promise.all([
    prisma.savedFolder.findMany({
      where: { userId: user.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { savedAds: true } } },
    }),
    prisma.savedAd.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        folder: { select: { id: true, name: true, color: true } },
        ad: {
          include: {
            brandPage: {
              select: {
                id: true,
                name: true,
                websiteDomain: true,
                store: { select: { id: true, name: true } },
              },
            },
            creatives: { take: 1 },
          },
        },
      },
    }),
    prisma.savedLander.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        lander: {
          select: {
            id: true,
            url: true,
            domain: true,
            title: true,
            pageType: true,
            activeAdsCount: true,
            daysRunningMax: true,
          },
        },
      },
    }),
  ]);

  const serializedFolders = folders.map((f) => ({
    id: f.id,
    name: f.name,
    color: f.color || "#4f46e5",
    shareToken: f.shareToken,
    isPublic: f.isPublic,
    count: f._count.savedAds,
  }));

  const serializedItems = items.map((item) => ({
    id: item.id,
    adId: item.adId,
    folderId: item.folderId,
    note: item.note,
    createdAt: item.createdAt.toISOString(),
    folder: item.folder,
    ad: {
      id: item.ad.id,
      headline: item.ad.headline,
      primaryText: item.ad.primaryText,
      source: item.ad.source,
      mediaType: item.ad.mediaType,
      status: item.ad.status,
      daysRunning: item.ad.daysRunning,
      estimatedSpendMin: item.ad.estimatedSpendMin,
      estimatedSpendMax: item.ad.estimatedSpendMax,
      landingUrl: item.ad.landingUrl,
      productUrl: item.ad.productUrl,
      externalAdId: item.ad.externalAdId,
      countries: item.ad.countries,
      brandPage: item.ad.brandPage,
      creative: item.ad.creatives[0]
        ? {
            id: item.ad.creatives[0].id,
            type: item.ad.creatives[0].type,
            url: item.ad.creatives[0].url,
            thumbnailUrl: item.ad.creatives[0].thumbnailUrl,
            width: item.ad.creatives[0].width,
            height: item.ad.creatives[0].height,
          }
        : null,
    },
  }));

  const serializedLanders = savedLanders.map((sl) => ({
    id: sl.id,
    landerId: sl.landerId,
    createdAt: sl.createdAt.toISOString(),
    lander: sl.lander,
  }));

  return (
    <SavedAdsClient
      initialFolderId={activeFolderId}
      initialFolders={serializedFolders}
      initialItems={serializedItems}
      initialLanders={serializedLanders}
    />
  );
}
