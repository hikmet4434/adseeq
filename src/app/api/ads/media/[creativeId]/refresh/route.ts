import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db";
import { importApifyAds, normalizeApifyAd, resolveMetaAdLibraryUrl, runApifyActor } from "@/lib/apify";
import { cacheMediaFromUrl } from "@/lib/media-cache";
import { planFromUser } from "@/lib/plans";
import { checkAndConsumeQuota, refundQuota } from "@/lib/quota";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { AD_COUNTRY_CODES } from "@/lib/countries";

// Süresi dolmuş Meta video/görsel bağlantısını yeniler: önce doğrudan reklamın
// Ad Library URL'siyle tam eşleşme aranır, gerekirse reklamveren adı üzerinden taranır.
const REFRESH_RESULTS = 30;
const FATAL_APIFY_ERRORS = new Set([
  "APIFY_NOT_CONFIGURED",
  "APIFY_ACTOR_INVALID",
  "APIFY_INVALID_TOKEN",
  "APIFY_USAGE_LIMIT",
  "APIFY_FORBIDDEN",
  "APIFY_ACTOR_NOT_FOUND"
]);

export async function POST(request: Request, context: { params: Promise<{ creativeId: string }> }) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const plan = planFromUser(user as never);
  const isAdmin = user.role === "ADMIN";
  if (!isAdmin && (!plan?.code || plan.code === "FREE")) return NextResponse.json({ error: "UPGRADE_REQUIRED" }, { status: 403 });

  const { creativeId } = await context.params;
  const creative = await prisma.adCreative.findUnique({ where: { id: creativeId }, include: { ad: { include: { brandPage: true } } } });
  const ad = creative?.ad;
  if (!ad?.externalAdId) return NextResponse.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });

  let creditsReserved = false;
  if (!isAdmin) {
    const credits = await checkAndConsumeQuota({ userId: user.id, plan, metric: "api_credits_monthly", amount: 5 });
    if (!credits.allowed) return NextResponse.json({ error: "API_CREDITS_EXCEEDED" }, { status: 403 });
    creditsReserved = true;
  }

  try {
    let match: Record<string, unknown> | undefined;
    const directUrl = resolveMetaAdLibraryUrl(ad);

    // Strateji 1: Doğrudan Ad Library ID / URL ile nokta atışı yenileme
    if (directUrl) {
      try {
        const directRecords = await runApifyActor({
          searchTerms: [directUrl],
          country: "ALL",
          adActiveStatus: "ALL",
          mediaType: "ALL",
          maxResults: 5,
          maxCostUsd: 0.1,
          scrapeAdDetails: true,
          includeAboutPage: false
        });
        match =
          directRecords.find((record) => {
            const norm = normalizeApifyAd(record);
            return norm?.externalAdId === ad.externalAdId && Boolean(norm.creativeUrl);
          }) ||
          (directRecords.length === 1 && normalizeApifyAd(directRecords[0])?.creativeUrl ? directRecords[0] : undefined);
      } catch (strategyErr) {
        const strategyCode = strategyErr instanceof Error ? strategyErr.message : "";
        if (FATAL_APIFY_ERRORS.has(strategyCode)) throw strategyErr;
      }
    }

    // Strateji 2: Doğrudan URL sonuç vermediyse reklamverenin tüm reklamlarında ara
    if (!match && ad.brandPage?.name) {
      const country = ad.countries.find((code) => AD_COUNTRY_CODES.has(code)) || "ALL";
      const records = await runApifyActor({
        searchTerms: [ad.brandPage.name],
        country,
        adActiveStatus: "ALL",
        mediaType: "ALL",
        maxResults: REFRESH_RESULTS,
        maxCostUsd: 0.25,
        scrapeAdDetails: true,
        includeAboutPage: false
      });
      match = records.find((record) => {
        const norm = normalizeApifyAd(record);
        return norm?.externalAdId === ad.externalAdId && Boolean(norm.creativeUrl);
      });
    }

    if (!match || !normalizeApifyAd(match)?.creativeUrl) {
      if (creditsReserved) await refundQuota({ userId: user.id, metric: "api_credits_monthly", amount: 5 });
      return NextResponse.json({ error: "MEDIA_NOT_REFRESHED" }, { status: 404 });
    }

    await importApifyAds([match]);
    const fresh = await prisma.adCreative.findFirst({
      where: { adId: ad.id },
      orderBy: { position: "asc" },
      select: { id: true, type: true, url: true, thumbnailUrl: true }
    });
    if (fresh) {
      await Promise.allSettled([
        fresh.type === "VIDEO"
          ? cacheMediaFromUrl(fresh.id, "video", fresh.url)
          : cacheMediaFromUrl(fresh.id, "poster", fresh.url),
        fresh.thumbnailUrl ? cacheMediaFromUrl(fresh.id, "poster", fresh.thumbnailUrl) : Promise.resolve(false)
      ]);
    }
    return NextResponse.json({ data: fresh });
  } catch (error) {
    if (creditsReserved) await refundQuota({ userId: user.id, metric: "api_credits_monthly", amount: 5 });
    const rawCode = error instanceof Error && /^APIFY_[A-Z0-9_]+$/.test(error.message) ? error.message : "MEDIA_REFRESH_FAILED";
    const code = FATAL_APIFY_ERRORS.has(rawCode) ? rawCode : rawCode;
    console.error("[media-refresh]", creativeId, code);
    return NextResponse.json(
      { error: code },
      { status: code.endsWith("NOT_CONFIGURED") ? 503 : code === "APIFY_USAGE_LIMIT" ? 402 : 502 }
    );
  }
}
