import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { getFeatureLimit, planFromUser } from "@/lib/plans";
import { z } from "zod";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { scanStorefrontUrl } from "@/lib/storefront-xray";

const schema = z.object({ domain: z.string().trim().min(3).max(253) });

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const data = await prisma.trackedStore.findMany({
    where: { userId: user.id },
    include: { store: { include: { products: { where: { isBestSeller: true }, take: 3 } } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ data });
}

export async function POST(req: Request) {
  const rateLimit = hizSiniriAsimi(req, "arama");
  if (rateLimit) return rateLimit;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const plan = planFromUser(user as never);
  const isAdmin = user.role === "ADMIN";
  const limit = getFeatureLimit(plan as never, "tracked_stores");
  const count = await prisma.trackedStore.count({ where: { userId: user.id } });
  if (!isAdmin && limit !== null && count >= limit) {
    return NextResponse.json({ error: "TRACKED_STORE_LIMIT_EXCEEDED", upgradeRequired: true }, { status: 403 });
  }

  let domain = parsed.data.domain.replace(/^https?:\/\//i, "").split("/")[0]!.toLowerCase().replace(/^www\./, "");
  try {
    domain = new URL(`https://${domain}`).hostname;
  } catch {
    return NextResponse.json({ error: "INVALID_DOMAIN" }, { status: 400 });
  }

  let store = await prisma.store.findUnique({ where: { domain } });
  if (!store) {
    try {
      const report = await scanStorefrontUrl(`https://${domain}`);
      store = await prisma.store.create({
        data: {
          domain: report.domain || domain,
          name: report.title?.split(/[|\-–—]/)[0]?.trim() || domain,
          platform: report.platform,
          shopifyTheme: report.shopifyTheme,
          shopUrl: report.url,
          currency: report.pricingLadder?.currency || "USD",
          productCount: report.pricingLadder?.productCount ?? null,
          dataSince: new Date(),
          socials: report.contacts.socials.length ? { links: report.contacts.socials } : undefined,
          pixels: report.pixels.length ? { create: report.pixels.map((type) => ({ type, value: "" })) } : undefined,
          apps: report.apps.length ? { create: report.apps.map((a) => ({ name: a.name, category: a.category })) } : undefined,
          products: report.pricingLadder?.sampleProducts.length
            ? {
                create: report.pricingLadder.sampleProducts.slice(0, 8).map((p, idx) => ({
                  title: p.title,
                  handle: p.handle,
                  imageUrl: p.imageUrl,
                  productUrl: p.productUrl,
                  price: p.price,
                  compareAtPrice: p.compareAtPrice,
                  currency: report.pricingLadder?.currency || "USD",
                  isBestSeller: idx < 3
                }))
              }
            : undefined
        }
      });
    } catch {
      return NextResponse.json({ error: "STORE_NOT_FOUND" }, { status: 404 });
    }
  }

  const row = await prisma.trackedStore.upsert({
    where: { userId_storeId: { userId: user.id, storeId: store.id } },
    update: {},
    create: { userId: user.id, storeId: store.id }
  });
  return NextResponse.json({ data: row, store });
}
