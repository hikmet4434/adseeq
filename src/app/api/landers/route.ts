import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const pageType = url.searchParams.get("pageType")?.toUpperCase();
  const niche = url.searchParams.get("niche")?.trim();
  const country = url.searchParams.get("country")?.toUpperCase();
  const minAds = Math.max(0, Number(url.searchParams.get("minAds") || 0));
  const sort = url.searchParams.get("sort") || "ads_desc";

  const where: Prisma.LanderWhereInput = {};
  if (pageType && pageType !== "ALL") where.pageType = pageType;
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (country && country !== "ALL") where.countries = { has: country };
  if (minAds > 0) where.activeAdsCount = { gte: minAds };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { domain: { contains: q, mode: "insensitive" } },
      { url: { contains: q, mode: "insensitive" } }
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

  const data = await prisma.lander.findMany({
    where,
    orderBy,
    include: {
      store: { select: { id: true, name: true, domain: true, estRevenue30dMax: true } },
      snapshots: { orderBy: { capturedAt: "desc" }, take: 5 },
      savedBy: { where: { userId: user.id }, select: { id: true } }
    },
    take: 60
  });

  return NextResponse.json({ data });
}
