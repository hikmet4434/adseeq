import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { fetchPublicPage, summarizeLandingPage } from "@/lib/web-page";
import { classifyLanderPage, computeLanderSnapshotDiff, extractHostname, hashHeadlines } from "@/lib/lander-classifier";
import { hizSiniriAsimi } from "@/lib/rate-limit";

const schema = z.object({
  url: z.string().trim().min(4).max(1000),
  niche: z.string().trim().max(80).optional()
});

export async function POST(request: Request) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const rawUrl = /^https?:\/\//i.test(parsed.data.url) ? parsed.data.url : `https://${parsed.data.url}`;
  try {
    const page = await fetchPublicPage(rawUrl);
    const summary = summarizeLandingPage(page);
    const domain = extractHostname(page.url);
    const pageType = classifyLanderPage({ url: page.url, title: summary.title, html: page.html, text: page.text });
    const store = domain ? await prisma.store.findUnique({ where: { domain } }) : null;

    const existing = await prisma.lander.findUnique({
      where: { url: page.url },
      include: { snapshots: { orderBy: { capturedAt: "desc" }, take: 1 } }
    });

    const headlineHash = hashHeadlines(summary.headings);
    const priceSummary = summary.prices.join(", ");
    const offerSummary = summary.offers.join(", ");
    const diffSummary = computeLanderSnapshotDiff(existing?.snapshots[0] ?? null, {
      title: summary.title,
      headlineHash,
      priceSummary,
      offerSummary
    });

    const lander = await prisma.lander.upsert({
      where: { url: page.url },
      create: {
        url: page.url,
        domain,
        title: summary.title || domain,
        pageType,
        niche: parsed.data.niche || store?.niche || null,
        headings: summary.headings,
        ctas: summary.ctas,
        prices: summary.prices,
        offers: summary.offers,
        trustSignals: summary.trustSignals,
        excerpt: summary.excerpt,
        estStoreRevenueMax: store?.estRevenue30dMax ?? null,
        storeId: store?.id ?? null
      },
      update: {
        title: summary.title || domain,
        pageType,
        headings: summary.headings,
        ctas: summary.ctas,
        prices: summary.prices,
        offers: summary.offers,
        trustSignals: summary.trustSignals,
        excerpt: summary.excerpt,
        lastSeenAt: new Date(),
        storeId: store?.id ?? existing?.storeId ?? null
      }
    });

    await prisma.landerSnapshot.create({
      data: {
        landerId: lander.id,
        title: summary.title,
        headlineHash,
        priceSummary,
        offerSummary,
        diffSummary
      }
    });

    const hydrated = await prisma.lander.findUnique({
      where: { id: lander.id },
      include: { store: true, snapshots: { orderBy: { capturedAt: "desc" }, take: 6 } }
    });

    return NextResponse.json({ data: hydrated });
  } catch (error) {
    const code = error instanceof Error ? error.message : "LANDER_SCAN_FAILED";
    return NextResponse.json({ error: code }, { status: code === "UNSAFE_URL" ? 400 : 502 });
  }
}
