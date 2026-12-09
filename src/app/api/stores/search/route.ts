import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const niche = url.searchParams.get("niche");
  const country = url.searchParams.get("country")?.toUpperCase();
  const currency = url.searchParams.get("currency")?.toUpperCase();
  const platform = url.searchParams.get("platform")?.toUpperCase();
  const minVisits = Math.max(0, Number(url.searchParams.get("minVisits") || 0));
  const minRevenue = Math.max(0, Number(url.searchParams.get("minRevenue") || 0));
  const app = url.searchParams.get("app")?.trim();
  const pixel = url.searchParams.get("pixel")?.trim();
  const sort = url.searchParams.get("sort") || "revenue_desc";
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 25)));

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
      { niche: { contains: q, mode: "insensitive" } }
    ];
  }

  const orderBy: Prisma.StoreOrderByWithRelationInput =
    sort === "traffic_desc"
      ? { monthlyVisits: "desc" }
      : sort === "growth_desc"
      ? { monthlyVisitGrowth: "desc" }
      : { estRevenue30dMax: "desc" };

  const [total, rows] = await Promise.all([
    prisma.store.count({ where }),
    prisma.store.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        products: { where: { isBestSeller: true }, take: 3 },
        apps: true,
        pixels: true,
        brandPages: { include: { _count: { select: { ads: true } } }, take: 1 }
      }
    })
  ]);
  return NextResponse.json({ data: rows, pagination: { page, limit, total } });
}
