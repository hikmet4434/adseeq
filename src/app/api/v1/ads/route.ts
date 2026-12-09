import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const source = url.searchParams.get("source")?.toUpperCase();
  const country = url.searchParams.get("country")?.toUpperCase();
  const status = url.searchParams.get("status")?.toUpperCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 20)));

  const where: Prisma.AdWhereInput = {};
  if (source && source !== "ALL") where.source = source as never;
  if (country && country !== "ALL") where.countries = { has: country };
  if (status && status !== "ALL") where.status = status as never;
  if (q) {
    where.OR = [
      { headline: { contains: q, mode: "insensitive" } },
      { primaryText: { contains: q, mode: "insensitive" } },
      { brandPage: { name: { contains: q, mode: "insensitive" } } }
    ];
  }

  const data = await prisma.ad.findMany({
    where,
    include: { brandPage: { select: { id: true, name: true, websiteDomain: true } }, creatives: { take: 1 } },
    orderBy: { daysRunning: "desc" },
    take: limit
  });

  return NextResponse.json({ data, count: data.length });
}
