import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { LandersClient } from "./landers-client";

const PAGE_TYPES = new Set(["ALL", "ADVERTORIAL", "LISTICLE", "QUIZ", "VSL", "PRODUCT_PAGE", "COLLECTION", "OTHER"]);

export default async function LandersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;

  const q = resolved.q?.trim() || "";
  const rawType = (resolved.pageType || "ALL").toUpperCase();
  const pageType = PAGE_TYPES.has(rawType) ? rawType : "ALL";
  const niche = resolved.niche?.trim() || "";
  const country = resolved.country?.toUpperCase() || "ALL";
  const minAds = Math.max(0, Number(resolved.minAds || 0) || 0);
  const sort = resolved.sort || "ads_desc";
  const savedOnly = resolved.saved === "1";

  const where: Prisma.LanderWhereInput = {};
  if (pageType !== "ALL") where.pageType = pageType;
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (country && country !== "ALL") where.countries = { has: country };
  if (minAds > 0) where.activeAdsCount = { gte: minAds };
  if (savedOnly) where.savedBy = { some: { userId: user.id } };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { domain: { contains: q, mode: "insensitive" } },
      { url: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.LanderOrderByWithRelationInput =
    sort === "growth_desc"
      ? { adsGrowthPct: "desc" }
      : sort === "longest"
      ? { daysRunningMax: "desc" }
      : sort === "newest"
      ? { firstSeenAt: "desc" }
      : { activeAdsCount: "desc" };

  const [rows, totalCount, savedCount] = await Promise.all([
    prisma.lander.findMany({
      where,
      orderBy,
      include: {
        store: {
          select: { id: true, name: true, domain: true, estRevenue30dMax: true },
        },
        snapshots: {
          orderBy: { capturedAt: "desc" },
          take: 8,
        },
        savedBy: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
      take: 60,
    }),
    prisma.lander.count(),
    prisma.savedLander.count({ where: { userId: user.id } }),
  ]);

  const serialized = rows.map((row) => ({
    id: row.id,
    url: row.url,
    domain: row.domain,
    title: row.title,
    pageType: row.pageType,
    niche: row.niche,
    countries: row.countries,
    activeAdsCount: row.activeAdsCount,
    adsGrowthPct: row.adsGrowthPct,
    daysRunningMax: row.daysRunningMax,
    estStoreRevenueMax: row.estStoreRevenueMax,
    headings: row.headings,
    ctas: row.ctas,
    prices: row.prices,
    offers: row.offers,
    trustSignals: row.trustSignals,
    excerpt: row.excerpt,
    firstSeenAt: row.firstSeenAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    isSaved: row.savedBy.length > 0,
    store: row.store,
    snapshots: row.snapshots.map((s) => ({
      id: s.id,
      capturedAt: s.capturedAt.toISOString(),
      title: s.title,
      headlineHash: s.headlineHash,
      priceSummary: s.priceSummary,
      offerSummary: s.offerSummary,
      diffSummary: s.diffSummary,
    })),
  }));

  return (
    <LandersClient
      q={q}
      pageType={pageType}
      niche={niche}
      country={country}
      minAds={minAds}
      sort={sort}
      savedOnly={savedOnly}
      totalCount={totalCount}
      savedCount={savedCount}
      landers={serialized}
    />
  );
}
