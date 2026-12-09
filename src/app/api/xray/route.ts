import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { scanStorefrontUrl } from "@/lib/storefront-xray";
import { getFeatureLimit, planFromUser } from "@/lib/plans";
import { classifyLanderPage } from "@/lib/lander-classifier";

const schema = z.object({
  url: z.string().trim().min(4).max(500),
  saveToStoreTracker: z.boolean().optional(),
  saveToLanders: z.boolean().optional()
});

export async function POST(request: Request) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  try {
    const report = await scanStorefrontUrl(parsed.data.url);
    let savedStoreId: string | null = null;
    let savedLanderId: string | null = null;
    let trackerWarning: string | null = null;

    if (parsed.data.saveToStoreTracker) {
      const plan = planFromUser(user as never);
      const isAdmin = user.role === "ADMIN";
      const limit = getFeatureLimit(plan, "tracked_stores");
      const count = await prisma.trackedStore.count({ where: { userId: user.id } });

      const store = await prisma.store.upsert({
        where: { domain: report.domain },
        create: {
          domain: report.domain,
          name: report.title?.split(/[|\-–—]/)[0]?.trim() || report.domain,
          platform: report.platform,
          shopifyTheme: report.shopifyTheme,
          shopUrl: report.url,
          currency: report.pricingLadder?.currency || "USD",
          productCount: report.pricingLadder?.productCount ?? null,
          dataSince: new Date(),
          socials: report.contacts.socials.length ? { links: report.contacts.socials } : undefined
        },
        update: {
          platform: report.platform,
          shopifyTheme: report.shopifyTheme ?? undefined,
          productCount: report.pricingLadder?.productCount ?? undefined
        }
      });

      for (const px of report.pixels) {
        await prisma.storePixel.upsert({
          where: { storeId_type_value: { storeId: store.id, type: px, value: "" } },
          create: { storeId: store.id, type: px, value: "" },
          update: {}
        });
      }
      for (const app of report.apps) {
        await prisma.storeApp.upsert({
          where: { storeId_name: { storeId: store.id, name: app.name } },
          create: { storeId: store.id, name: app.name, category: app.category },
          update: { category: app.category }
        });
      }

      if (isAdmin || limit === null || count < limit) {
        await prisma.trackedStore.upsert({
          where: { userId_storeId: { userId: user.id, storeId: store.id } },
          create: { userId: user.id, storeId: store.id },
          update: {}
        });
        savedStoreId = store.id;
      } else {
        trackerWarning = "TRACKED_STORE_LIMIT_EXCEEDED";
        savedStoreId = store.id;
      }
    }

    if (parsed.data.saveToLanders) {
      const pageType = classifyLanderPage({
        url: report.url,
        title: report.title,
        text: report.pageSummary.excerpt
      });
      const lander = await prisma.lander.upsert({
        where: { url: report.url },
        create: {
          url: report.url,
          domain: report.domain,
          title: report.title || report.domain,
          pageType,
          headings: report.pageSummary.headings,
          ctas: report.pageSummary.ctas,
          prices: report.pageSummary.prices,
          offers: report.pageSummary.offers,
          trustSignals: report.pageSummary.trustSignals,
          excerpt: report.pageSummary.excerpt,
          storeId: savedStoreId
        },
        update: {
          title: report.title || report.domain,
          pageType,
          headings: report.pageSummary.headings,
          ctas: report.pageSummary.ctas,
          prices: report.pageSummary.prices,
          offers: report.pageSummary.offers,
          trustSignals: report.pageSummary.trustSignals,
          lastSeenAt: new Date()
        }
      });
      savedLanderId = lander.id;
    }

    return NextResponse.json({ data: report, savedStoreId, savedLanderId, trackerWarning });
  } catch (error) {
    const code = error instanceof Error ? error.message : "XRAY_SCAN_FAILED";
    return NextResponse.json({ error: code }, { status: code === "UNSAFE_URL" ? 400 : 502 });
  }
}
