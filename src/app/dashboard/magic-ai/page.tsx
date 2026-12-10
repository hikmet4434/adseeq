import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { hasPaidPlan } from "@/lib/plans";
import { computeSaturationMetrics } from "@/lib/saturation";
import { MagicAiClient } from "./magic-ai-client";

export default async function MagicAiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const isPaid = hasPaidPlan(user as never);
  const initialTab = resolved.tab === "voc" ? "voc" : resolved.tab === "strategist" ? "strategist" : "saturation";
  const initialQuery = resolved.q?.trim() || "";
  const initialUrl = resolved.url?.trim() || "";

  const realAdsExist = (await prisma.ad.count({ where: { externalAdId: { not: { startsWith: "demo_" } } } })) > 0;

  const [analyses, sampleAds] = await Promise.all([
    prisma.aiAnalysis.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.ad.findMany({
      where: realAdsExist ? { externalAdId: { not: { startsWith: "demo_" } } } : undefined,
      take: 30,
      orderBy: [{ daysRunning: "desc" }, { updatedAt: "desc" }],
      include: { brandPage: { select: { name: true, logoUrl: true } }, creatives: { take: 1 } },
    }),
  ]);

  const initialMetrics = computeSaturationMetrics(sampleAds);

  return (
    <MagicAiClient
      isPaid={isPaid}
      initialTab={initialTab}
      initialQuery={initialQuery}
      initialUrl={initialUrl}
      initialSaturation={{
        query: "All Active Winners",
        mode: "keyword",
        metrics: initialMetrics,
        ads: sampleAds.slice(0, 12).map((ad) => ({
          id: ad.id,
          headline: ad.headline,
          primaryText: ad.primaryText,
          status: ad.status,
          daysRunning: ad.daysRunning,
          mediaType: ad.mediaType,
          countries: ad.countries,
          landingUrl: ad.landingUrl,
          productUrl: ad.productUrl,
          externalAdId: ad.externalAdId,
          source: ad.source,
          brandPage: ad.brandPage,
          creatives: ad.creatives.map((c) => ({
            id: c.id,
            type: c.type,
            url: c.url,
            thumbnailUrl: c.thumbnailUrl,
          })),
        })),
      }}
      analyses={analyses.map((a) => ({
        id: a.id,
        query: a.query,
        provider: a.provider,
        model: a.model,
        summary: a.summary,
        insights: a.insights,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
