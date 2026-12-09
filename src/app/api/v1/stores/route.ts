import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const niche = url.searchParams.get("niche")?.trim();
  const country = url.searchParams.get("country")?.toUpperCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));

  const where: Prisma.StoreWhereInput = {};
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (country) where.country = country;
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { domain: { contains: q, mode: "insensitive" } }];

  const data = await prisma.store.findMany({
    where,
    include: { products: { where: { isBestSeller: true }, take: 3 }, apps: true, pixels: true },
    orderBy: { estRevenue30dMax: "desc" },
    take: limit
  });

  return NextResponse.json({ data, count: data.length });
}
