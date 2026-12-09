import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const pageType = url.searchParams.get("pageType")?.toUpperCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));

  const where: Prisma.LanderWhereInput = {};
  if (pageType && pageType !== "ALL") where.pageType = pageType;
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { domain: { contains: q, mode: "insensitive" } }];

  const data = await prisma.lander.findMany({
    where,
    orderBy: { activeAdsCount: "desc" },
    include: { snapshots: { orderBy: { capturedAt: "desc" }, take: 3 } },
    take: limit
  });

  return NextResponse.json({ data, count: data.length });
}
