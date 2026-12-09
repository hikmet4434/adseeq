import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticateApiRequest } from "@/lib/api-key-auth";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request, 1);
  if (!auth.ok) return auth.response;

  const data = await prisma.trackedBrand.findMany({
    where: { userId: auth.user.id },
    include: {
      brandPage: { include: { _count: { select: { ads: true } } } },
      alerts: { orderBy: { createdAt: "desc" }, take: 5 }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ data, count: data.length });
}
