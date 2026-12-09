import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { StoresClient } from "./stores-client";

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;

  const q = resolved.q?.trim() || "";
  const niche = resolved.niche?.trim() || "";
  const country = resolved.country?.toUpperCase() || "ALL";
  const currency = resolved.currency?.toUpperCase() || "ALL";
  const platform = resolved.platform?.toUpperCase() || "ALL";
  const minVisits = Math.max(0, Number(resolved.minVisits || 0) || 0);
  const minRevenue = Math.max(0, Number(resolved.minRevenue || 0) || 0);
  const app = resolved.app?.trim() || "";
  const pixel = resolved.pixel?.trim() || "";
  const sort = resolved.sort || "revenue_desc";
  const view = resolved.view === "table" ? "table" : "tiles";

  const where: Prisma.StoreWhereInput = {};
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (country && country !== "ALL") where.country = country;
  if (currency && currency !== "ALL") where.currency = currency;
  if (platform && platform !== "ALL") where.platform = platform as never;
  if (minVisits > 0) where.monthlyVisits = { gte: minVisits };
  if (minRevenue > 0) where.estRevenue30dMax = { gte: minRevenue };
  if (app) where.apps = { some: { name: { contains: app, mode: "insensitive" } } };
  if (pixel) where.pixels = { some: { type: { contains: pixel, mode: "insensitive" } } };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { domain: { contains: q, mode: "insensitive" } },
      { niche: { contains: q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.StoreOrderByWithRelationInput =
    sort === "traffic_desc"
      ? { monthlyVisits: "desc" }
      : sort === "growth_desc"
      ? { monthlyVisitGrowth: "desc" }
      : { estRevenue30dMax: "desc" };

  const [stores, totalCount, trackedRows] = await Promise.all([
    prisma.store.findMany({
      where,
      orderBy,
      take: 60,
      include: {
        products: { where: { isBestSeller: true }, take: 3 },
        apps: { select: { id: true, name: true, category: true } },
        pixels: { select: { id: true, type: true } },
        brandPages: { include: { _count: { select: { ads: true } } }, take: 1 },
      },
    }),
    prisma.store.count({ where }),
    prisma.trackedStore.findMany({
      where: { userId: user.id },
      select: { id: true, storeId: true },
    }),
  ]);

  const trackedMap: Record<string, string> = {};
  for (const row of trackedRows) trackedMap[row.storeId] = row.id;

  const serialized = stores.map((s) => ({
    id: s.id,
    name: s.name,
    domain: s.domain,
    logoUrl: s.logoUrl,
    platform: s.platform,
    country: s.country,
    currency: s.currency,
    niche: s.niche,
    shopifyTheme: s.shopifyTheme,
    productCount: s.productCount,
    monthlyVisits: s.monthlyVisits,
    monthlyVisitGrowth: s.monthlyVisitGrowth,
    estRevenue30dMin: s.estRevenue30dMin,
    estRevenue30dMax: s.estRevenue30dMax,
    trustpilotScore: s.trustpilotScore,
    activeAdsCount: s.brandPages[0]?._count.ads ?? 0,
    apps: s.apps,
    pixels: s.pixels,
    bestSellers: s.products.map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      currency: p.currency,
      imageUrl: p.imageUrl,
    })),
  }));

  return (
    <StoresClient
      q={q}
      niche={niche}
      country={country}
      currencyFilter={currency}
      platform={platform}
      minVisits={minVisits}
      minRevenue={minRevenue}
      app={app}
      pixel={pixel}
      sort={sort}
      initialView={view}
      totalCount={totalCount}
      stores={serialized}
      initialTrackedMap={trackedMap}
    />
  );
}
