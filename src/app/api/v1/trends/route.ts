import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const [snapshots, stores] = await Promise.all([
    prisma.trendSnapshot.findMany({ orderBy: { date: "desc" }, take: 14 }),
    prisma.store.findMany({ orderBy: { monthlyVisitGrowth: "desc" }, take: 10, select: { id: true, name: true, domain: true, niche: true, country: true, monthlyVisitGrowth: true, estRevenue30dMax: true } })
  ]);

  return NextResponse.json({ data: { snapshots, topGrowingStores: stores } });
}
