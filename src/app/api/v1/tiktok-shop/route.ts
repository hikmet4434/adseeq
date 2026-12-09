import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";
import { tiktokOpportunityScore } from "@/lib/tiktok-score";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const region = url.searchParams.get("region")?.toUpperCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));

  const where: Prisma.TikTokProductWhereInput = {};
  if (region) where.region = region;
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { shopName: { contains: q, mode: "insensitive" } }, { category: { contains: q, mode: "insensitive" } }];

  const rows = await prisma.tikTokProduct.findMany({ where, orderBy: { soldCount: "desc" }, take: limit });
  const data = rows.map((p) => ({
    ...p,
    opportunityScore: tiktokOpportunityScore(p),
    estGmv: p.price && p.soldCount ? Math.round(p.price * p.soldCount) : null
  }));
  return NextResponse.json({ data, count: data.length });
}
