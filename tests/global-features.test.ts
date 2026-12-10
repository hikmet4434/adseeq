import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  analyzeStorefrontHtml,
  buildPricingLadder,
  detectPlatform,
  detectShopifyTheme,
} from "../src/lib/storefront-xray";
import {
  calculateProfitMargin,
  calculateRoasBreakeven,
  calculateTargetCpa,
  exportMetaBulkCsv,
  simulateScalingBudget,
} from "../src/lib/calculators";
import { computeSaturationMetrics } from "../src/lib/saturation";
import {
  classifyLanderPage,
  computeLanderSnapshotDiff,
  extractHostname,
  hashHeadlines,
} from "../src/lib/lander-classifier";
import { briefToMarkdown, generateCreativeBrief } from "../src/lib/creative-brief";
import { extractBearerOrHeaderKey, generateRawApiKey } from "../src/lib/api-key-auth";
import { handleMcpPublicMethod, MCP_TOOLS } from "../src/lib/mcp-server";
import { MediaType } from "@prisma/client";
import { looksLikeImageUrl } from "../src/lib/media-proxy";
import * as nodeFs from "node:fs/promises";
import * as nodeOs from "node:os";
import { classifyApifyHttpError, normalizeApifyAd, resolveMetaAdLibraryUrl } from "../src/lib/apify";
import { buildCachedMediaResponse, readCachedMedia } from "../src/lib/media-cache";
import { analyzeWinningAd } from "../src/lib/openai-analysis";

test("storefront-xray detects Shopify, theme, apps, pixels, and pricing ladder", () => {
  const html = `
    <html>
      <head>
        <title>GlowLab Serum | Official Store</title>
        <script src="https://cdn.shopify.com/s/files/1/0123/theme.js"></script>
        <script>Shopify.theme = {"name": "Impulse", "id": 123}; Shopify.currency = {"active": "EUR"};</script>
        <script src="https://static.klaviyo.com/onsite/js/klaviyo.js"></script>
        <script src="https://connect.facebook.net/en_US/fbevents.js"></script>
        <script src="https://analytics.tiktok.com/i18n/pixel/sdk.js"></script>
      </head>
      <body>
        <h1>Clinical Vitamin C Glow</h1>
        <a href="mailto:support@glowlab.test">Email Us</a>
        <button>Add to Cart - 20% Off</button>
      </body>
    </html>
  `;

  assert.equal(detectPlatform(html), "SHOPIFY");
  assert.equal(detectShopifyTheme(html), "Impulse");

  const ladder = buildPricingLadder(
    [
      { title: "Single Bottle", handle: "single-bottle", variants: [{ price: "29.00", compare_at_price: "39.00" }] },
      { title: "Duo Pack", handle: "duo-pack", variants: [{ price: "54.00", compare_at_price: "78.00" }] },
      { title: "VIP Vault", handle: "vip-vault", variants: [{ price: "120.00", compare_at_price: null }] },
    ],
    "https://glowlab.test",
    "EUR"
  );
  assert.ok(ladder);
  assert.equal(ladder.productCount, 3);
  assert.equal(ladder.minPrice, 29);
  assert.equal(ladder.maxPrice, 120);
  assert.equal(ladder.medianPrice, 54);
  assert.equal(ladder.currency, "EUR");

  const report = analyzeStorefrontHtml({
    url: "https://www.glowlab.test/products/serum",
    html,
    text: "Clinical Vitamin C Glow. 60-Day Money Back Guarantee. €29 Add to Cart 20% Off",
    links: ["mailto:support@glowlab.test", "https://instagram.com/glowlab"],
    title: "GlowLab Serum | Official Store",
    description: "Dermatologist backed vitamin C serum",
    via: "direct",
    shopifyProducts: [{ title: "Single Bottle", handle: "single-bottle", variants: [{ price: "29.00" }] }],
  });

  assert.equal(report.domain, "glowlab.test");
  assert.equal(report.platform, "SHOPIFY");
  assert.equal(report.shopifyTheme, "Impulse");
  assert.ok(report.apps.some((a) => a.name === "Klaviyo"));
  assert.ok(report.pixels.includes("Meta Pixel"));
  assert.ok(report.pixels.includes("TikTok Pixel"));
  assert.ok(report.contacts.emails.includes("support@glowlab.test"));
});

test("calculators compute accurate margins, break-even ROAS, target CPA, scaling & Meta Bulk CSV", () => {
  const margin = calculateProfitMargin({
    sellingPrice: 50,
    cogs: 10,
    shippingCost: 5,
    adCpa: 15,
    paymentFeePct: 4,
    returnRatePct: 2,
  });
  // paymentFee=2, refundAllowance=1, cost=10+5+2+1+15=33, net=17
  assert.equal(margin.paymentFee, 2);
  assert.equal(margin.refundAllowance, 1);
  assert.equal(margin.netProfitPerOrder, 17);
  assert.equal(margin.netMarginPct, 34);
  assert.equal(margin.breakEvenCpa, 32);

  const roas = calculateRoasBreakeven({
    sellingPrice: 100,
    cogs: 25,
    shippingCost: 5,
    paymentFeePct: 5,
  });
  // marginBeforeAds = 100 - 25 - 5 - 5 = 65 => 100/65 = 1.54x
  assert.equal(roas.contributionMargin, 65);
  assert.equal(roas.breakEvenRoas, 1.54);

  const cpa = calculateTargetCpa({
    sellingPrice: 100,
    cogs: 25,
    shippingCost: 5,
    paymentFeePct: 5,
    desiredProfitMarginPct: 20,
  });
  assert.equal(cpa.desiredProfit, 20);
  assert.equal(cpa.maxAllowedCpa, 45);

  const sim = simulateScalingBudget({
    dailyBudget: 100,
    days: 7,
    cpc: 1,
    cvrPct: 3,
    aov: 60,
    cogsRatioPct: 30,
  });
  assert.equal(sim.length, 7);
  assert.equal(sim[6].cumSpend, 700);
  assert.ok(sim[6].cumRevenue > 0);

  const csv = exportMetaBulkCsv({
    name: "Winter Scale",
    platform: "META",
    objective: "CONVERSIONS",
    dailyBudgetEur: 100,
    countries: ["US", "GB"],
    campaigns: [{ name: "Scale 01", adSetName: "Broad", budgetPct: 100, targeting: "Open" }],
    creatives: [{ title: "Hook 1", headline: "Save 25%", primaryText: "Fast relief", landingUrl: "https://example.com" }],
  });
  assert.match(csv, /^Campaign Name,Campaign Objective/);
  assert.match(csv, /Scale 01,CONVERSIONS,100,Broad,US\|GB/);
  assert.match(csv, /utm_source=meta/);
});

test("saturation computes empty, rising and saturated tiers", () => {
  const empty = computeSaturationMetrics([]);
  assert.equal(empty.score, 0);
  assert.equal(empty.tier, "UNTAPPED");

  const rising = computeSaturationMetrics(
    Array.from({ length: 10 }, (_, idx) => ({
      id: `ad-${idx}`,
      brandPageId: `brand-${idx}`,
      status: "ACTIVE",
      daysRunning: 18,
      mediaType: "VIDEO",
      countries: ["US"],
    }))
  );
  assert.equal(rising.uniqueBrands, 10);
  assert.equal(rising.activeRatioPct, 100);
  assert.ok(rising.score >= 20 && rising.score < 70);

  const saturated = computeSaturationMetrics(
    Array.from({ length: 65 }, (_, idx) => ({
      id: `sat-${idx}`,
      brandPageId: `b-${idx}`,
      status: idx < 50 ? "ACTIVE" : "INACTIVE",
      daysRunning: 65,
      mediaType: "VIDEO",
      countries: ["US", "GB"],
    }))
  );
  assert.equal(saturated.tier, "SATURATED");
  assert.ok(saturated.score >= 70);
});

test("lander-classifier detects funnel archetypes and snapshot diffs", () => {
  assert.equal(extractHostname("https://www.MyBrand.com/pages/test"), "mybrand.com");
  assert.equal(classifyLanderPage({ url: "https://brand.com/pages/skin-quiz" }), "QUIZ");
  assert.equal(
    classifyLanderPage({ url: "https://brand.com/pages/5-reasons-you-need-this", title: "5 Reasons To Switch" }),
    "LISTICLE"
  );
  assert.equal(
    classifyLanderPage({ url: "https://brand.com/pages/advertorial-report", html: "<article>Sponsored</article>" }),
    "ADVERTORIAL"
  );
  assert.equal(classifyLanderPage({ url: "https://brand.com/pages/watch-vsl" }), "VSL");
  assert.equal(classifyLanderPage({ url: "https://brand.com/products/vitamin-c-serum" }), "PRODUCT_PAGE");

  const hashA = hashHeadlines(["Headline 1", "Headline 2"]);
  const hashB = hashHeadlines(["Headline 1", "Headline Changed"]);
  assert.notEqual(hashA, hashB);

  assert.equal(computeLanderSnapshotDiff(null, { title: "Initial" }), "Initial lander snapshot captured");
  const diff = computeLanderSnapshotDiff(
    { title: "Old Title", headlineHash: hashA, priceSummary: "$39", offerSummary: "Free Shipping" },
    { title: "New Title", headlineHash: hashB, priceSummary: "$29", offerSummary: "20% Off" }
  );
  assert.match(diff, /Title updated/);
  assert.match(diff, /Headlines revised/);
  assert.match(diff, /Price changed/);
  assert.match(diff, /Offers updated/);
});

test("creative-brief generates structured framework briefs and markdown", async () => {
  const prevOpenAi = process.env.OPENAI_API_KEY;
  const prevGemini = process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const brief = await generateCreativeBrief({
      title: "Collagen Eye Patches",
      brandName: "Lumina",
      productUrl: "https://lumina.example/products/eye-patches",
      format: "UGC_VIDEO",
      targetMarket: "US",
      language: "en",
    });
    assert.equal(brief.source, "framework");
    assert.equal(brief.hookVariations.length, 5);
    assert.equal(brief.storyboard.length, 6);
    assert.equal(brief.copyAngles.length, 3);

    const md = briefToMarkdown({
      title: brief.title,
      brandName: "Lumina",
      productUrl: "https://lumina.example/products/eye-patches",
      format: "UGC_VIDEO",
      targetMarket: "US",
      objective: brief.objective,
      hookVariations: brief.hookVariations,
      storyboard: brief.storyboard,
      copyAngles: brief.copyAngles,
    });
    assert.match(md, /# Collagen Eye Patches/);
    assert.match(md, /## Hook Variations/);
    assert.match(md, /## Timecoded Storyboard/);
  } finally {
    if (prevOpenAi !== undefined) process.env.OPENAI_API_KEY = prevOpenAi;
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
  }
});

test("api-key-auth generates hashed adsq_ keys and extracts Bearer/Header/Query tokens", () => {
  const gen = generateRawApiKey();
  assert.ok(gen.rawKey.startsWith("adsq_"));
  assert.equal(gen.prefix, gen.rawKey.slice(0, 12));
  assert.equal(gen.keyHash.length, 64);

  const reqHeader = new Request("https://adseeq.com/api/v1/ads", {
    headers: { "x-api-key": gen.rawKey },
  });
  assert.equal(extractBearerOrHeaderKey(reqHeader), gen.rawKey);

  const reqBearer = new Request("https://adseeq.com/api/v1/ads", {
    headers: { authorization: `Bearer ${gen.rawKey}` },
  });
  assert.equal(extractBearerOrHeaderKey(reqBearer), gen.rawKey);
});

test("mcp-server exposes initialize and all 12 tools cleanly", async () => {
  const initReply = await handleMcpPublicMethod({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.ok(initReply);
  assert.equal((initReply as any).result.serverInfo.name, "adseeq-mcp");

  const listReply = await handleMcpPublicMethod({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.ok(listReply);
  assert.equal(MCP_TOOLS.length, 12);
  assert.equal((listReply as any).result.tools.length, 12);
});

test("looksLikeImageUrl distinguishes static image placeholders from video streams", () => {
  assert.equal(looksLikeImageUrl("https://placehold.co/600x400/png"), true);
  assert.equal(looksLikeImageUrl("https://cdn.example.com/thumb.jpg?width=600"), true);
  assert.equal(looksLikeImageUrl("/images/landing/stream-1.png"), true);
  assert.equal(looksLikeImageUrl("https://video.xx.fbcdn.net/v/t42.1790-2/sample.mp4?oe=69f1a000"), false);
  assert.equal(looksLikeImageUrl("https://video.xx.fbcdn.net/v/t42.1790-2/12345_n?_nc_cat=1"), false);
});

test("normalizeApifyAd extracts watermarked_video_hd_url and prevents image thumbnails from becoming VIDEO creatives", () => {
  const withWatermarkedVideo = normalizeApifyAd({
    ad_archive_id: "wm_vid_1",
    page_name: "GlowCo",
    ad_format: "video",
    watermarked_video_hd_url: "https://video.xx.fbcdn.net/v/t42.1790-2/glow.mp4",
    thumbnail_url: "https://scontent.xx.fbcdn.net/v/t39.35426-6/poster.jpg",
  });
  assert.ok(withWatermarkedVideo);
  assert.equal(withWatermarkedVideo.creativeType, MediaType.VIDEO);
  assert.equal(withWatermarkedVideo.creativeUrl, "https://video.xx.fbcdn.net/v/t42.1790-2/glow.mp4");
  assert.equal(withWatermarkedVideo.thumbnailUrl, "https://scontent.xx.fbcdn.net/v/t39.35426-6/poster.jpg");

  const imageFallbackUnderVideoFormat = normalizeApifyAd({
    ad_archive_id: "img_only_1",
    page_name: "GlowCo",
    ad_format: "video",
    thumbnail_url: "https://scontent.xx.fbcdn.net/v/t39.35426-6/only_poster.jpg",
  });
  assert.ok(imageFallbackUnderVideoFormat);
  assert.equal(imageFallbackUnderVideoFormat.creativeType, MediaType.IMAGE);
  assert.equal(imageFallbackUnderVideoFormat.creativeUrl, "https://scontent.xx.fbcdn.net/v/t39.35426-6/only_poster.jpg");
});

test("analyzeWinningAd falls back to deterministic signal analysis when OPENAI_API_KEY is unset", async () => {
  const prevOpenAi = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    const res = await analyzeWinningAd({
      brand: "Glowly Demo",
      headline: "LED Face Sculptor",
      primaryText: "Spa-level glow at home. See why creators are switching.",
      description: "Dermatologist tested",
      ctaText: "SHOP_NOW",
      landingUrl: "https://glowly-demo.com/products/led-face-sculptor",
      mediaType: "VIDEO",
      daysRunning: 42,
      status: "ACTIVE",
      variantCount: 4,
      platforms: ["META"],
      countries: ["GB", "US", "AU"],
      winnerScore: 84,
      targetMarket: "US",
      landingPage: {
        url: "https://glowly-demo.com/products/led-face-sculptor",
        title: "LED Face Sculptor",
        description: "Lift and sculpt",
        headings: ["Visible Lift in 5 Minutes"],
        ctas: ["Claim 40% Off"],
        prices: ["$69.99"],
        offers: ["40% Off Bundle"],
        trustSignals: ["60-Day Guarantee"],
        excerpt: "Clinical home sculpting",
      },
    });
    assert.equal(res.model, "heuristic-signals-v1");
    assert.ok(res.whyItWins.length >= 2);
    assert.ok(res.variations.length >= 3);
    assert.ok(res.landingPageReview.summary.includes("LED Face Sculptor"));
  } finally {
    if (prevOpenAi !== undefined) process.env.OPENAI_API_KEY = prevOpenAi;
  }
});

test("prisma runtime scripts remain self-contained without ../src imports missing in Docker runner", () => {
  const prismaDir = path.resolve(process.cwd(), "prisma");
  for (const filename of ["seed-if-empty.ts", "seed.ts", "bootstrap-admins.ts"]) {
    const content = fs.readFileSync(path.join(prismaDir, filename), "utf8");
    assert.equal(
      /\bfrom\s+["'](?:\.\.\/src|@\/)/.test(content),
      false,
      `${filename} must not import from ../src or @/ because Dockerfile runner does not copy src/`
    );
  }
});

test("classifyApifyHttpError classifies usage limits, tokens, actors, and HTTP codes", () => {
  assert.equal(classifyApifyHttpError(402), "APIFY_USAGE_LIMIT");
  assert.equal(classifyApifyHttpError(401), "APIFY_INVALID_TOKEN");
  assert.equal(classifyApifyHttpError(403), "APIFY_FORBIDDEN");
  assert.equal(classifyApifyHttpError(404), "APIFY_ACTOR_NOT_FOUND");
  assert.equal(classifyApifyHttpError(400, "monthly-usage-limit-exceeded"), "APIFY_USAGE_LIMIT");
  assert.equal(classifyApifyHttpError(500, "upstream failure"), "APIFY_HTTP_500");
});

test("resolveMetaAdLibraryUrl falls back cleanly for META ads and ignores demos or other networks", () => {
  assert.equal(
    resolveMetaAdLibraryUrl({ productUrl: null, source: "META", externalAdId: "123456789" }),
    "https://www.facebook.com/ads/library/?id=123456789"
  );
  assert.equal(
    resolveMetaAdLibraryUrl({ productUrl: "https://example.com/custom-ad", source: "META", externalAdId: "123" }),
    "https://example.com/custom-ad"
  );
  assert.equal(
    resolveMetaAdLibraryUrl({ productUrl: null, source: "META", externalAdId: "demo_video_1" }),
    null
  );
  assert.equal(
    resolveMetaAdLibraryUrl({ productUrl: null, source: "TIKTOK", externalAdId: "999" }),
    null
  );
});

test("media-cache serves 200, HEAD, 206 byte ranges, 416 invalid range, and blocks path traversal", async () => {
  const prevCacheDir = process.env.MEDIA_CACHE_DIR;
  const tmpDir = await nodeFs.mkdtemp(path.join(nodeOs.tmpdir(), "adseeq-media-cache-"));
  process.env.MEDIA_CACHE_DIR = tmpDir;
  try {
    await nodeFs.writeFile(path.join(tmpDir, "vid_test_1234.video.bin"), "0123456789abcdef", "utf8");
    await nodeFs.writeFile(
      path.join(tmpDir, "vid_test_1234.video.json"),
      JSON.stringify({ contentType: "video/mp4" }),
      "utf8"
    );

    assert.equal(await readCachedMedia("../etc/passwd", "video"), null);
    assert.equal(await readCachedMedia("bad/id", "video"), null);

    const cached = await readCachedMedia("vid_test_1234", "video");
    assert.ok(cached);
    assert.equal(cached.size, 16);
    assert.equal(cached.contentType, "video/mp4");

    const fullRes = buildCachedMediaResponse(cached, null, "GET");
    assert.equal(fullRes.status, 200);
    assert.equal(fullRes.headers.get("content-length"), "16");
    assert.equal(fullRes.headers.get("x-media-cache"), "HIT");
    assert.equal(await fullRes.text(), "0123456789abcdef");

    const headRes = buildCachedMediaResponse(cached, null, "HEAD");
    assert.equal(headRes.status, 200);
    assert.equal(headRes.headers.get("content-length"), "16");
    assert.equal(headRes.body, null);

    const rangeRes = buildCachedMediaResponse(cached, "bytes=2-5", "GET");
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get("content-range"), "bytes 2-5/16");
    assert.equal(rangeRes.headers.get("content-length"), "4");
    assert.equal(await rangeRes.text(), "2345");

    const invalidRes = buildCachedMediaResponse(cached, "bytes=100-200", "GET");
    assert.equal(invalidRes.status, 416);
    assert.equal(invalidRes.headers.get("content-range"), "bytes */16");
  } finally {
    if (prevCacheDir === undefined) delete process.env.MEDIA_CACHE_DIR;
    else process.env.MEDIA_CACHE_DIR = prevCacheDir;
    await nodeFs.rm(tmpDir, { recursive: true, force: true });
  }
});
