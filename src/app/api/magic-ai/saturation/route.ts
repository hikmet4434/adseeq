import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { computeSaturationMetrics } from "@/lib/saturation";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";
import { semanticSearch } from "@/lib/semantic/search";
import { adSearchDatabaseTerms } from "@/lib/ad-search";

const schema = z.object({
  query: z.string().trim().max(200).optional(),
  productUrl: z.string().trim().max(500).optional(),
  imageBase64: z.string().optional(),
  imageUrl: z.string().trim().max(500).optional(),
  country: z.string().trim().max(10).optional()
});

export async function POST(request: Request) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const { query, productUrl, imageBase64, imageUrl, country } = parsed.data;
  const cleanCountry = country && country !== "ALL" ? country.toUpperCase() : undefined;

  let derivedTerm = query?.trim() || "";
  if (!derivedTerm && productUrl) {
    try {
      const u = new URL(/^https?:\/\//i.test(productUrl) ? productUrl : `https://${productUrl}`);
      const slug = u.pathname.split("/").filter(Boolean).pop() || u.hostname;
      derivedTerm = slug.replace(/[-_]+/g, " ").replace(/\.[a-z]+$/, "").trim();
    } catch {
      derivedTerm = productUrl;
    }
  }

  let matchedAds: Array<{
    id: string;
    brandPageId: string | null;
    status: string;
    daysRunning: number | null;
    mediaType: string;
    countries: string[];
    headline: string | null;
    primaryText: string | null;
    landingUrl: string | null;
    brandPage: { name: string; logoUrl: string | null } | null;
    creatives: Array<{ id: string; type: string; url: string; thumbnailUrl: string | null }>;
  }> = [];
  let mode = "keyword";

  if (isSemanticEnabled() && (derivedTerm || imageBase64 || imageUrl)) {
    try {
      let imageDataUri = imageBase64;
      if (!imageDataUri && imageUrl && /^https:\/\//i.test(imageUrl)) {
        const { imageUrlToDataUri } = await import("@/lib/semantic/image");
        imageDataUri = await imageUrlToDataUri(imageUrl);
      }
      const semResults = await semanticSearch({
        query: derivedTerm || undefined,
        imageDataUri,
        types: ["ad"],
        filters: { country: cleanCountry },
        limit: 40,
        sort: "similarity"
      });
      if (semResults.length) {
        const ids = semResults.map((r) => r.id);
        matchedAds = await prisma.ad.findMany({
          where: { id: { in: ids } },
          include: { brandPage: { select: { name: true, logoUrl: true } }, creatives: { take: 1 } }
        });
        mode = imageDataUri ? "semantic_visual" : "semantic_text";
      }
    } catch {
      // Fallback smoothly to keyword DB search
    }
  }

  if (matchedAds.length === 0) {
    const terms = derivedTerm ? adSearchDatabaseTerms(derivedTerm, "ALL_WORDS") : [];
    const where: Record<string, unknown> = {};
    if (cleanCountry) where.countries = { has: cleanCountry };
    if (terms.length) {
      where.AND = terms.map((variants) => ({
        OR: variants.flatMap((t) => [
          { headline: { contains: t, mode: "insensitive" } },
          { primaryText: { contains: t, mode: "insensitive" } },
          { niche: { contains: t, mode: "insensitive" } },
          { brandPage: { name: { contains: t, mode: "insensitive" } } },
          { landingUrl: { contains: t, mode: "insensitive" } }
        ])
      }));
    }
    matchedAds = await prisma.ad.findMany({
      where: where as never,
      include: { brandPage: { select: { name: true, logoUrl: true } }, creatives: { take: 1 } },
      orderBy: [{ daysRunning: "desc" }, { updatedAt: "desc" }],
      take: 60
    });
  }

  const metrics = computeSaturationMetrics(matchedAds);
  return NextResponse.json({
    data: {
      query: derivedTerm || imageUrl || "Visual Query",
      mode,
      metrics,
      ads: matchedAds.slice(0, 18)
    }
  });
}
