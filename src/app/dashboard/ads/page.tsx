import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { maskAdForPlan } from "@/lib/locked-response";
import { planFromUser } from "@/lib/plans";
import { AdSearchMatchMode, adSearchDatabaseTerms, adSearchRelevance } from "@/lib/ad-search";
import { AdsClient } from "./ads-client";

export default async function AdsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const plan = planFromUser(user as never);
  const resolved = await searchParams;

  const q = resolved.q?.trim();
  const exclude = resolved.exclude?.trim();
  const scope = (["all", "brand", "headline", "copy", "domain"].includes(resolved.scope || "") ? resolved.scope : "all") as "all" | "brand" | "headline" | "copy" | "domain";
  const source = (["ALL", "META", "TIKTOK", "PINTEREST", "GOOGLE", "FACEBOOK_POST"].includes((resolved.source || "").toUpperCase())
    ? resolved.source!.toUpperCase()
    : "ALL") as "ALL" | "META" | "TIKTOK" | "PINTEREST" | "GOOGLE" | "FACEBOOK_POST";
  const niche = resolved.niche;
  const mediaType = resolved.mediaType;
  const country = resolved.country?.toUpperCase();
  const status = (["ACTIVE", "INACTIVE", "ALL"] as const).includes(resolved.status as never) ? (resolved.status as "ACTIVE" | "INACTIVE" | "ALL") : "ACTIVE";
  const matchMode: AdSearchMatchMode = resolved.matchMode === "EXACT_PHRASE" ? "EXACT_PHRASE" : "ALL_WORDS";
  const minDays = Math.max(0, Math.min(3650, Number(resolved.minDays) || 0));
  const minSpend = Math.max(0, Number(resolved.minSpend) || 0);
  const language = resolved.language?.trim();
  const sort = (["relevance", "newest", "longest", "spend", "rank"] as const).includes(resolved.sort as never)
    ? (resolved.sort as "relevance" | "newest" | "longest" | "spend" | "rank")
    : "relevance";

  const displayableCreativeWhere: Prisma.AdCreativeWhereInput = { url: { not: "" } };
  const where: Prisma.AdWhereInput = { creatives: { some: displayableCreativeWhere } };
  const andConditions: Prisma.AdWhereInput[] = [];

  if (q) {
    const terms = adSearchDatabaseTerms(q, matchMode);
    for (const variants of terms) {
      andConditions.push({
        OR: variants.flatMap((term): Prisma.AdWhereInput[] => {
          if (scope === "brand") return [{ brandPage: { name: { contains: term, mode: "insensitive" as const } } }];
          if (scope === "headline") return [{ headline: { contains: term, mode: "insensitive" as const } }];
          if (scope === "copy") return [{ primaryText: { contains: term, mode: "insensitive" as const } }];
          if (scope === "domain") return [{ landingUrl: { contains: term, mode: "insensitive" as const } }, { brandPage: { websiteDomain: { contains: term, mode: "insensitive" as const } } }];
          return [
            { primaryText: { contains: term, mode: "insensitive" as const } },
            { headline: { contains: term, mode: "insensitive" as const } },
            { description: { contains: term, mode: "insensitive" as const } },
            { brandPage: { name: { contains: term, mode: "insensitive" as const } } }
          ];
        })
      });
    }
  }
  if (exclude) {
    andConditions.push({
      NOT: {
        OR: [
          { headline: { contains: exclude, mode: "insensitive" } },
          { primaryText: { contains: exclude, mode: "insensitive" } },
          { brandPage: { name: { contains: exclude, mode: "insensitive" } } }
        ]
      }
    });
  }
  if (andConditions.length) where.AND = andConditions;

  if (source !== "ALL") where.source = source as never;
  if (niche) where.niche = { contains: niche, mode: "insensitive" };
  if (mediaType) where.mediaType = mediaType as never;
  if (country && country !== "ALL") where.countries = { has: country };
  if (status !== "ALL") where.status = status;
  if (minDays > 0) where.daysRunning = { gte: minDays };
  if (minSpend > 0) where.estimatedSpendMin = { gte: minSpend };
  if (language) where.language = { contains: language, mode: "insensitive" };

  const realAdsWhere: Prisma.AdWhereInput = { externalAdId: { not: { startsWith: "demo_" } } };
  if (source !== "ALL") realAdsWhere.source = source as never;
  const realAdsExist = (await prisma.ad.count({ where: realAdsWhere })) > 0;
  if (realAdsExist) where.externalAdId = { not: { startsWith: "demo_" } };

  const [ads, presets, folders] = await Promise.all([
    prisma.ad.findMany({
      where,
      include: {
        brandPage: { include: { store: { select: { id: true, domain: true, estRevenue30dMax: true, monthlyVisits: true } } } },
        creatives: { where: displayableCreativeWhere, orderBy: { position: "asc" }, take: 3 },
        aiTags: true,
        savedBy: { where: { userId: user.id } }
      },
      orderBy:
        sort === "longest"
          ? { daysRunning: "desc" }
          : sort === "newest"
          ? { firstSeenAt: "desc" }
          : sort === "spend"
          ? { estimatedSpendMin: "desc" }
          : { rankPercentile: "asc" },
      take: q ? 240 : 48
    }),
    prisma.filterPreset.findMany({ where: { userId: user.id, module: "ads" }, orderBy: { createdAt: "desc" } }),
    prisma.savedFolder.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } })
  ]);

  const isAdmin = user.role === "ADMIN";
  const apifyPlanLimit = isAdmin || plan?.code === "PREMIUM" ? 100 : plan?.code === "STANDARD" ? 50 : plan?.code === "BASIC" ? 25 : 0;

  const relevantAds = q && scope === "all"
    ? ads
        .map((ad) => ({ ad, relevance: adSearchRelevance({ ...ad, brandName: ad.brandPage?.name }, q, matchMode) }))
        .filter((item) => item.relevance > 0)
        .sort((left, right) => (sort === "relevance" ? right.relevance - left.relevance : 0))
        .slice(0, 48)
        .map((item) => item.ad)
    : ads.slice(0, 48);

  const masked = relevantAds.map((ad) =>
    maskAdForPlan(
      {
        ...ad,
        isSaved: ad.savedBy.length > 0,
        savedFolderId: ad.savedBy[0]?.folderId || null
      },
      plan?.code,
      isAdmin
    )
  );

  return (
    <AdsClient
      plan={plan}
      isPaid={isAdmin || Boolean(plan?.code && plan.code !== "FREE")}
      q={q}
      exclude={exclude}
      scope={scope}
      source={source}
      niche={niche}
      mediaType={mediaType}
      country={country}
      status={status}
      matchMode={matchMode}
      minDays={minDays}
      minSpend={minSpend}
      language={language}
      sort={sort}
      ads={masked}
      presets={presets.map((p) => ({ id: p.id, name: p.name, filters: p.filters as Record<string, string> }))}
      folders={folders.map((f) => ({ id: f.id, name: f.name }))}
      apifyPlanLimit={apifyPlanLimit}
    />
  );
}
