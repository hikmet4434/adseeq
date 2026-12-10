import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { hasPaidPlan } from "@/lib/plans";

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!hasPaidPlan(user as never)) {
    return NextResponse.json({ error: "UPGRADE_REQUIRED" }, { status: 403 });
  }

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const exclude = url.searchParams.get("exclude")?.trim();
  const source = url.searchParams.get("source")?.toUpperCase();
  const country = url.searchParams.get("country")?.toUpperCase();
  const status = url.searchParams.get("status")?.toUpperCase();
  const mediaType = url.searchParams.get("mediaType")?.toUpperCase();
  const niche = url.searchParams.get("niche")?.trim();
  const language = url.searchParams.get("language")?.trim();
  const minDays = Math.max(0, Number(url.searchParams.get("minDays") || 0));
  const minSpend = Math.max(0, Number(url.searchParams.get("minSpend") || 0));

  const where: Prisma.AdWhereInput = {};
  if (source && source !== "ALL") where.source = source as never;
  if (country && country !== "ALL") where.countries = { has: country };
  if (status && status !== "ALL") where.status = status as never;
  if (mediaType && mediaType !== "ALL") where.mediaType = mediaType as never;
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (language) where.language = { contains: language, mode: "insensitive" };
  if (minDays > 0) where.daysRunning = { gte: minDays };
  if (minSpend > 0) where.estimatedSpendMin = { gte: minSpend };
  const andConds: Prisma.AdWhereInput[] = [];
  if (q) {
    andConds.push({
      OR: [
        { headline: { contains: q, mode: "insensitive" } },
        { primaryText: { contains: q, mode: "insensitive" } },
        { brandPage: { name: { contains: q, mode: "insensitive" } } }
      ]
    });
  }
  if (exclude) {
    andConds.push({
      NOT: {
        OR: [
          { headline: { contains: exclude, mode: "insensitive" } },
          { primaryText: { contains: exclude, mode: "insensitive" } },
          { brandPage: { name: { contains: exclude, mode: "insensitive" } } }
        ]
      }
    });
  }
  if (andConds.length) where.AND = andConds;

  const realAdsWhere: Prisma.AdWhereInput = { externalAdId: { not: { startsWith: "demo_" } } };
  if (source && source !== "ALL") realAdsWhere.source = source as never;
  const realAdsExist = (await prisma.ad.count({ where: realAdsWhere })) > 0;
  if (realAdsExist) where.externalAdId = { not: { startsWith: "demo_" } };

  const ads = await prisma.ad.findMany({
    where,
    include: { brandPage: true },
    orderBy: { daysRunning: "desc" },
    take: 250
  });

  await prisma.exportJob.create({
    data: {
      userId: user.id,
      module: "ads",
      filters: { q, source, country, status },
      status: "COMPLETED"
    }
  }).catch(() => undefined);

  const header = ["ID", "Platform", "Brand", "Headline", "Primary Text", "Media", "Status", "Days Running", "Countries", "Min Spend EUR", "Min Reach", "Landing URL", "Library URL"];
  const lines = ads.map((ad) =>
    [
      ad.id,
      ad.source,
      ad.brandPage?.name || "",
      ad.headline || "",
      ad.primaryText || "",
      ad.mediaType,
      ad.status,
      ad.daysRunning ?? "",
      ad.countries.join("|"),
      ad.estimatedSpendMin ?? "",
      ad.estimatedReachMin ?? "",
      ad.landingUrl || "",
      ad.productUrl || ""
    ]
      .map(csvCell)
      .join(",")
  );
  const csv = `\uFEFF${header.join(",")}\n${lines.join("\n")}`;

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="adseeq-ads-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
