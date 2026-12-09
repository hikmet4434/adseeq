import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { rankWinners } from "@/lib/winner-score";
import { computeSaturationMetrics } from "@/lib/saturation";
import { generateCreativeBrief } from "@/lib/creative-brief";
import { calculateProfitMargin } from "@/lib/calculators";
import { scanStorefrontUrl } from "@/lib/storefront-xray";
import { tiktokOpportunityScore } from "@/lib/tiktok-score";

export const MCP_TOOLS = [
  {
    name: "search_ads",
    description: "Search competitor ads across Meta, TikTok, Pinterest, Google, and Facebook Posts.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string", description: "Keyword, brand, or product name" },
        source: { type: "string", enum: ["ALL", "META", "TIKTOK", "PINTEREST", "GOOGLE", "FACEBOOK_POST"] },
        country: { type: "string", description: "2-letter country code (e.g. US, GB, TR)" },
        minDays: { type: "number" },
        limit: { type: "number" }
      }
    }
  },
  {
    name: "get_winning_ads",
    description: "Return top winning ads scored 0-100 by longevity, active status, variations, and multi-platform reach.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string" },
        country: { type: "string" },
        limit: { type: "number" }
      }
    }
  },
  {
    name: "search_stores",
    description: "Search ecommerce stores by niche, country, monthly visits, or estimated revenue.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string" },
        niche: { type: "string" },
        country: { type: "string" },
        limit: { type: "number" }
      }
    }
  },
  {
    name: "xray_storefront",
    description: "Live SSRF-safe X-Ray inspection of any store URL: platform, theme, installed apps, pixels, and pricing ladder.",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", description: "Public store URL (https://...)" }
      }
    }
  },
  {
    name: "search_landers",
    description: "Search indexed landing pages (advertorials, listicles, quizzes, VSLs, product pages).",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string" },
        pageType: { type: "string" },
        niche: { type: "string" },
        limit: { type: "number" }
      }
    }
  },
  {
    name: "search_tiktok_shop",
    description: "Search TikTok Shop products with opportunity score, sold volume, and estimated GMV.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string" },
        region: { type: "string" },
        limit: { type: "number" }
      }
    }
  },
  {
    name: "get_market_trends",
    description: "Get niche, format, country, and store growth trends with historical snapshots.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_tracked_brands",
    description: "List the user's tracked competitor brands and recent alerts.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "saturation_check",
    description: "Evaluate product saturation score (0-100), unique advertiser count, and active ad ratio for a keyword.",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string" },
        country: { type: "string" }
      }
    }
  },
  {
    name: "generate_creative_brief",
    description: "Generate a production-ready UGC script, 5 hook variations, and 6-scene storyboard.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string" },
        brandName: { type: "string" },
        targetMarket: { type: "string" },
        language: { type: "string", enum: ["en", "tr"] }
      }
    }
  },
  {
    name: "calculate_unit_economics",
    description: "Calculate net profit margin, break-even ROAS, and max break-even CPA.",
    inputSchema: {
      type: "object",
      required: ["sellingPrice", "cogs"],
      properties: {
        sellingPrice: { type: "number" },
        cogs: { type: "number" },
        shippingCost: { type: "number" },
        adCpa: { type: "number" },
        paymentFeePct: { type: "number" }
      }
    }
  },
  {
    name: "list_saved_ads",
    description: "List ads saved in the user's swipe file folders.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number" } }
    }
  }
] as const;

export type McpRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

export async function handleMcpPublicMethod(req: McpRpcRequest) {
  const id = req.id ?? null;
  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        serverInfo: { name: "adseeq-mcp", version: "2.0.0" },
        capabilities: { tools: {} }
      }
    };
  }
  if (req.method === "notifications/initialized" || req.method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }
  return null;
}

export async function executeMcpTool(name: string, args: Record<string, unknown>, userId: string) {
  const limit = Math.min(50, Math.max(1, Number(args.limit) || 15));

  switch (name) {
    case "search_ads": {
      const q = typeof args.q === "string" ? args.q.trim() : "";
      const source = typeof args.source === "string" ? args.source.toUpperCase() : "ALL";
      const country = typeof args.country === "string" ? args.country.toUpperCase() : "";
      const minDays = Number(args.minDays) || 0;
      const where: Prisma.AdWhereInput = {};
      if (source !== "ALL") where.source = source as never;
      if (country && country !== "ALL") where.countries = { has: country };
      if (minDays > 0) where.daysRunning = { gte: minDays };
      if (q) where.OR = [{ headline: { contains: q, mode: "insensitive" } }, { primaryText: { contains: q, mode: "insensitive" } }, { brandPage: { name: { contains: q, mode: "insensitive" } } }];
      const ads = await prisma.ad.findMany({ where, include: { brandPage: { select: { name: true, websiteDomain: true } } }, orderBy: { daysRunning: "desc" }, take: limit });
      return { count: ads.length, ads };
    }
    case "get_winning_ads": {
      const q = typeof args.q === "string" ? args.q.trim() : "";
      const country = typeof args.country === "string" ? args.country.toUpperCase() : "";
      const where: Prisma.AdWhereInput = { brandPageId: { not: null } };
      if (country && country !== "ALL") where.countries = { has: country };
      if (q) where.OR = [{ headline: { contains: q, mode: "insensitive" } }, { primaryText: { contains: q, mode: "insensitive" } }];
      const ads = await prisma.ad.findMany({ where, include: { brandPage: { select: { name: true } } }, orderBy: { daysRunning: "desc" }, take: 200 });
      const ranked = rankWinners(ads).slice(0, limit).map(({ ad, winner }) => ({ id: ad.id, brand: ad.brandPage?.name, headline: ad.headline, daysRunning: ad.daysRunning, score: winner.score, tier: winner.tier, landingUrl: ad.landingUrl }));
      return { count: ranked.length, winners: ranked };
    }
    case "search_stores": {
      const q = typeof args.q === "string" ? args.q.trim() : "";
      const niche = typeof args.niche === "string" ? args.niche.trim() : "";
      const country = typeof args.country === "string" ? args.country.toUpperCase() : "";
      const where: Prisma.StoreWhereInput = {};
      if (niche) where.niche = { contains: niche, mode: "insensitive" };
      if (country) where.country = country;
      if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { domain: { contains: q, mode: "insensitive" } }];
      const stores = await prisma.store.findMany({ where, orderBy: { estRevenue30dMax: "desc" }, take: limit, include: { apps: true, pixels: true } });
      return { count: stores.length, stores };
    }
    case "xray_storefront": {
      const url = String(args.url || "");
      return await scanStorefrontUrl(url);
    }
    case "search_landers": {
      const q = typeof args.q === "string" ? args.q.trim() : "";
      const pageType = typeof args.pageType === "string" ? args.pageType.toUpperCase() : "";
      const niche = typeof args.niche === "string" ? args.niche.trim() : "";
      const where: Prisma.LanderWhereInput = {};
      if (pageType && pageType !== "ALL") where.pageType = pageType;
      if (niche) where.niche = { contains: niche, mode: "insensitive" };
      if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { domain: { contains: q, mode: "insensitive" } }];
      const landers = await prisma.lander.findMany({ where, orderBy: { activeAdsCount: "desc" }, take: limit });
      return { count: landers.length, landers };
    }
    case "search_tiktok_shop": {
      const q = typeof args.q === "string" ? args.q.trim() : "";
      const region = typeof args.region === "string" ? args.region.toUpperCase() : "";
      const where: Prisma.TikTokProductWhereInput = {};
      if (region) where.region = region;
      if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { shopName: { contains: q, mode: "insensitive" } }, { category: { contains: q, mode: "insensitive" } }];
      const products = await prisma.tikTokProduct.findMany({ where, orderBy: { soldCount: "desc" }, take: limit });
      return {
        count: products.length,
        products: products.map((p) => ({
          ...p,
          opportunityScore: tiktokOpportunityScore(p),
          estGmv: p.price && p.soldCount ? Math.round(p.price * p.soldCount) : null
        }))
      };
    }
    case "get_market_trends": {
      const [snapshots, topStores] = await Promise.all([
        prisma.trendSnapshot.findMany({ orderBy: { date: "desc" }, take: 7 }),
        prisma.store.findMany({ orderBy: { monthlyVisitGrowth: "desc" }, take: 8, select: { name: true, domain: true, niche: true, monthlyVisitGrowth: true, estRevenue30dMax: true } })
      ]);
      return { snapshots, topGrowingStores: topStores };
    }
    case "list_tracked_brands": {
      const tracked = await prisma.trackedBrand.findMany({ where: { userId }, include: { brandPage: { include: { _count: { select: { ads: true } } } }, alerts: { orderBy: { createdAt: "desc" }, take: 5 } } });
      return { count: tracked.length, tracked };
    }
    case "saturation_check": {
      const query = String(args.query || "").trim();
      const country = typeof args.country === "string" ? args.country.toUpperCase() : "";
      const where: Prisma.AdWhereInput = query ? { OR: [{ headline: { contains: query, mode: "insensitive" } }, { primaryText: { contains: query, mode: "insensitive" } }] } : {};
      if (country) where.countries = { has: country };
      const ads = await prisma.ad.findMany({ where, select: { id: true, brandPageId: true, status: true, daysRunning: true, mediaType: true, countries: true }, take: 100 });
      return computeSaturationMetrics(ads);
    }
    case "generate_creative_brief": {
      return await generateCreativeBrief({
        title: String(args.title || "Product"),
        brandName: typeof args.brandName === "string" ? args.brandName : undefined,
        targetMarket: typeof args.targetMarket === "string" ? args.targetMarket : "US",
        language: args.language === "tr" ? "tr" : "en"
      });
    }
    case "calculate_unit_economics": {
      return calculateProfitMargin({
        sellingPrice: Number(args.sellingPrice) || 0,
        cogs: Number(args.cogs) || 0,
        shippingCost: Number(args.shippingCost) || 0,
        adCpa: Number(args.adCpa) || 0,
        paymentFeePct: Number(args.paymentFeePct) || 2.9
      });
    }
    case "list_saved_ads": {
      const saved = await prisma.savedAd.findMany({ where: { userId }, include: { folder: { select: { name: true } }, ad: { select: { id: true, headline: true, landingUrl: true, source: true } } }, take: limit });
      return { count: saved.length, saved };
    }
    default:
      throw new Error(`UNKNOWN_TOOL:${name}`);
  }
}
