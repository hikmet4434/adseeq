import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { planFromUser } from "@/lib/plans";
import { tiktokOpportunityScore } from "@/lib/tiktok-score";
import { TikTokShopClient } from "./tiktok-shop-client";

export default async function TikTokShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const plan = planFromUser(user as never);
  const isAdmin = user.role === "ADMIN";
  const planLimit = isAdmin || plan?.code === "PREMIUM" ? 100 : plan?.code === "STANDARD" ? 50 : plan?.code === "BASIC" ? 25 : 0;
  const resolved = await searchParams;

  const q = resolved.q?.trim() || "";
  const category = resolved.category?.trim() || "ALL";
  const region = resolved.region?.toUpperCase() || "ALL";
  const minPrice = Math.max(0, Number(resolved.minPrice || 0) || 0);
  const maxPrice = Math.max(0, Number(resolved.maxPrice || 0) || 0);
  const minSold = Math.max(0, Number(resolved.minSold || 0) || 0);
  const minRating = Math.max(0, Number(resolved.minRating || 0) || 0);
  const sort = resolved.sort || "score";

  const where: Prisma.TikTokProductWhereInput = {};
  if (category && category !== "ALL") where.category = { equals: category, mode: "insensitive" };
  if (region && region !== "ALL") where.region = region;
  if (minPrice > 0 || maxPrice > 0) {
    where.price = {
      ...(minPrice > 0 ? { gte: minPrice } : {}),
      ...(maxPrice > 0 ? { lte: maxPrice } : {}),
    };
  }
  if (minSold > 0) where.soldCount = { gte: minSold };
  if (minRating > 0) where.rating = { gte: minRating };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { shopName: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [rawProducts, allMeta] = await Promise.all([
    prisma.tikTokProduct.findMany({ where, take: 120 }),
    prisma.tikTokProduct.findMany({ select: { category: true, region: true } }),
  ]);

  const categories = Array.from(new Set(allMeta.map((m) => m.category).filter((v): v is string => Boolean(v)))).sort();
  const regions = Array.from(new Set(allMeta.map((m) => m.region).filter((v): v is string => Boolean(v)))).sort();

  const enriched = rawProducts.map((p) => {
    const score = tiktokOpportunityScore({
      soldCount: p.soldCount,
      rating: p.rating,
      reviewCount: p.reviewCount,
      price: p.price,
    });
    const estGmv = Math.round((p.price || 0) * (p.soldCount || 0));
    return {
      id: p.id,
      externalId: p.externalId,
      title: p.title,
      description: p.description,
      productUrl: p.productUrl,
      imageUrl: p.imageUrl,
      shopName: p.shopName || "Unknown Shop",
      region: p.region || "US",
      currency: p.currency || "USD",
      price: p.price,
      originalPrice: p.originalPrice,
      soldCount: p.soldCount || 0,
      rating: p.rating,
      reviewCount: p.reviewCount || 0,
      category: p.category,
      score,
      estGmv,
    };
  });

  enriched.sort((a, b) => {
    if (sort === "gmv") return b.estGmv - a.estGmv;
    if (sort === "sold") return b.soldCount - a.soldCount;
    if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0);
    if (sort === "price_asc") return (a.price ?? 99999) - (b.price ?? 99999);
    return b.score - a.score || b.estGmv - a.estGmv;
  });

  // Aggregate Top Shops
  const shopMap = new Map<
    string,
    {
      shopName: string;
      region: string;
      category: string;
      productCount: number;
      totalSold: number;
      totalGmv: number;
      ratingSum: number;
      ratingCount: number;
    }
  >();

  for (const item of enriched) {
    const key = item.shopName;
    const prev = shopMap.get(key) || {
      shopName: key,
      region: item.region,
      category: item.category || "General",
      productCount: 0,
      totalSold: 0,
      totalGmv: 0,
      ratingSum: 0,
      ratingCount: 0,
    };
    prev.productCount += 1;
    prev.totalSold += item.soldCount;
    prev.totalGmv += item.estGmv;
    if (item.rating !== null) {
      prev.ratingSum += item.rating;
      prev.ratingCount += 1;
    }
    shopMap.set(key, prev);
  }

  const topShops = [...shopMap.values()]
    .map((s) => ({
      shopName: s.shopName,
      region: s.region,
      category: s.category,
      productCount: s.productCount,
      totalSold: s.totalSold,
      totalGmv: s.totalGmv,
      avgRating: s.ratingCount ? Math.round((s.ratingSum / s.ratingCount) * 10) / 10 : null,
    }))
    .sort((a, b) => b.totalGmv - a.totalGmv);

  return (
    <TikTokShopClient
      q={q}
      category={category}
      region={region}
      minPrice={minPrice}
      maxPrice={maxPrice}
      minSold={minSold}
      minRating={minRating}
      sort={sort}
      categories={categories}
      regions={regions}
      products={enriched}
      topShops={topShops}
      planLimit={planLimit}
    />
  );
}
