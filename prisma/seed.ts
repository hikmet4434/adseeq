import bcrypt from "bcryptjs";
import {
  AdScore,
  AdSource,
  AdStatus,
  MediaType,
  PlanCode,
  PrismaClient,
  StorePlatform,
  UsagePeriod,
  UserRole
} from "@prisma/client";

const prisma = new PrismaClient();

const planFeatures = {
  FREE: {
    adsSearchDaily: 10,
    storesSearchDaily: null,
    tiktokSearchDaily: 0,
    trendsSearchDaily: 5,
    apiCreditsMonthly: 0,
    trackedStores: 0,
    followedBrands: 0,
    savedAds: 20,
    advancedFilters: false,
    lockedResults: true,
    exportEnabled: false
  },
  BASIC: {
    adsSearchDaily: 100,
    storesSearchDaily: null,
    tiktokSearchDaily: 200,
    trendsSearchDaily: 20,
    apiCreditsMonthly: 100,
    trackedStores: 25,
    followedBrands: 2,
    savedAds: 500,
    advancedFilters: false,
    lockedResults: false,
    exportEnabled: true
  },
  STANDARD: {
    adsSearchDaily: 500,
    storesSearchDaily: null,
    tiktokSearchDaily: 1000,
    trendsSearchDaily: 100,
    apiCreditsMonthly: 20000,
    trackedStores: 50,
    followedBrands: 30,
    savedAds: 2000,
    advancedFilters: true,
    lockedResults: false,
    exportEnabled: true,
    pinterestAds: true,
    tiktokAds: true
  },
  PREMIUM: {
    adsSearchDaily: 2000,
    storesSearchDaily: null,
    tiktokSearchDaily: null,
    trendsSearchDaily: null,
    apiCreditsMonthly: 20000,
    trackedStores: 500,
    followedBrands: 200,
    savedAds: null,
    advancedFilters: true,
    lockedResults: false,
    exportEnabled: true,
    weeklyResearchCall: true,
    pinterestAds: true,
    tiktokAds: true
  }
};

const stores = [
  {
    domain: "petpro-demo.com",
    name: "PetPro Demo",
    logoUrl: "/images/landing/stream-smart-collar.png",
    country: "US",
    currency: "USD",
    language: "en",
    niche: "Pets",
    categoryPath: ["Pets", "Dog Accessories"],
    theme: "Dawn",
    visits: 120000,
    growth: 18.2,
    revMin: 45000,
    revMax: 90000,
    products: [
      ["Smart Dog Collar", 29.99, true],
      ["No Pull Dog Harness", 34.99, true],
      ["Travel Pet Bottle", 19.99, false]
    ],
    pixels: ["Meta Pixel", "TikTok Pixel", "Google Analytics"],
    apps: ["Klaviyo", "Judge.me", "ReConvert"]
  },
  {
    domain: "glowly-demo.com",
    name: "Glowly Demo",
    logoUrl: "/images/landing/stream-led-sculptor.png",
    country: "GB",
    currency: "GBP",
    language: "en",
    niche: "Beauty",
    categoryPath: ["Beauty", "Skincare"],
    theme: "Prestige",
    visits: 245000,
    growth: 27.5,
    revMin: 90000,
    revMax: 180000,
    products: [
      ["LED Face Sculptor", 69.99, true],
      ["Hydrating Serum Kit", 39.99, false],
      ["Ice Roller Pro", 22.99, true]
    ],
    pixels: ["Meta Pixel", "Pinterest Tag", "Google Analytics"],
    apps: ["Klaviyo", "Loox", "Recharge"]
  },
  {
    domain: "fitfuel-demo.com",
    name: "FitFuel Demo",
    logoUrl: "/images/landing/stream-matcha-blend.png",
    country: "US",
    currency: "USD",
    language: "en",
    niche: "Supplements",
    categoryPath: ["Health", "Supplements"],
    theme: "Impulse",
    visits: 310000,
    growth: 9.4,
    revMin: 130000,
    revMax: 260000,
    products: [
      ["Greens Energy Blend", 49.99, true],
      ["Sleep Recovery Gummies", 24.99, true],
      ["Protein Coffee", 39.99, false]
    ],
    pixels: ["Meta Pixel", "TikTok Pixel", "Google Analytics"],
    apps: ["Klaviyo", "Recharge", "Yotpo"]
  },
  {
    domain: "homezen-demo.com",
    name: "HomeZen Demo",
    logoUrl: "/images/landing/stream-aroma-diffuser.png",
    country: "DE",
    currency: "EUR",
    language: "de",
    niche: "Household",
    categoryPath: ["Household", "Home Gadgets"],
    theme: "Refresh",
    visits: 87000,
    growth: 34.8,
    revMin: 30000,
    revMax: 70000,
    products: [
      ["Magnetic Window Cleaner", 24.99, true],
      ["Foldable Storage Rack", 44.99, false],
      ["Mini Desk Vacuum", 17.99, true]
    ],
    pixels: ["Meta Pixel", "Google Analytics"],
    apps: ["Judge.me", "Klaviyo"]
  }
];

const adCopy = [
  {
    domain: "petpro-demo.com",
    headline: "Smart Dog Collar",
    text: "Your dog deserves a safer walk. Meet the smart collar loved by 20,000+ pet parents.",
    media: MediaType.VIDEO,
    score: AdScore.ESTABLISHED,
    countries: ["US", "GB", "CA"],
    days: 27,
    rank: 8,
    niche: "Pets"
  },
  {
    domain: "petpro-demo.com",
    headline: "No Pull Dog Harness",
    text: "No more pulling. Give your dog freedom while staying in control.",
    media: MediaType.IMAGE,
    score: AdScore.HAS_POTENTIAL,
    countries: ["US"],
    days: 9,
    rank: 19,
    niche: "Pets"
  },
  {
    domain: "glowly-demo.com",
    headline: "LED Face Sculptor",
    text: "Spa-level glow at home. See why creators are switching to LED sculpting.",
    media: MediaType.VIDEO,
    score: AdScore.ESTABLISHED,
    countries: ["GB", "US", "AU"],
    days: 42,
    rank: 4,
    niche: "Beauty"
  },
  {
    domain: "glowly-demo.com",
    headline: "Hydrating Serum Kit",
    text: "Dry skin? Build a 3-step hydration routine that actually feels lightweight.",
    media: MediaType.CAROUSEL,
    score: AdScore.HAS_POTENTIAL,
    countries: ["GB"],
    days: 15,
    rank: 16,
    niche: "Beauty"
  },
  {
    domain: "fitfuel-demo.com",
    headline: "Greens Energy Blend",
    text: "Your morning coffee is not enough. Get clean energy with greens, adaptogens, and no crash.",
    media: MediaType.VIDEO,
    score: AdScore.ESTABLISHED,
    countries: ["US", "CA"],
    days: 61,
    rank: 2,
    niche: "Supplements"
  },
  {
    domain: "fitfuel-demo.com",
    headline: "Sleep Recovery Gummies",
    text: "Wake up rested. Sleep Recovery Gummies support your nightly wind-down routine.",
    media: MediaType.IMAGE,
    score: AdScore.HAS_POTENTIAL,
    countries: ["US"],
    days: 6,
    rank: 26,
    niche: "Supplements"
  },
  {
    domain: "homezen-demo.com",
    headline: "Magnetic Window Cleaner",
    text: "Clean both sides of your window from inside. The gadget going viral in Europe.",
    media: MediaType.VIDEO,
    score: AdScore.HAS_POTENTIAL,
    countries: ["DE", "AT", "CH"],
    days: 18,
    rank: 12,
    niche: "Household"
  },
  {
    domain: "homezen-demo.com",
    headline: "Foldable Storage Rack",
    text: "Small home? Create more space with a foldable storage rack.",
    media: MediaType.IMAGE,
    score: AdScore.UNESTABLISHED,
    countries: ["DE"],
    days: 3,
    rank: 49,
    niche: "Household",
    inactive: true
  }
];

function daysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function main() {
  console.log("🌱 Seeding WinningHunter...");

  const free = await prisma.plan.upsert({
    where: { code: PlanCode.FREE },
    update: { features: planFeatures.FREE },
    create: { code: PlanCode.FREE, name: "Free", monthlyPriceEur: 0, quarterlyPriceEur: 0, yearlyPriceEur: 0, features: planFeatures.FREE, sortOrder: 0 }
  });
  const basic = await prisma.plan.upsert({
    where: { code: PlanCode.BASIC },
    update: { features: planFeatures.BASIC },
    create: { code: PlanCode.BASIC, name: "Basic", monthlyPriceEur: 42, quarterlyPriceEur: 107, yearlyPriceEur: 302, features: planFeatures.BASIC, sortOrder: 1 }
  });
  await prisma.plan.upsert({
    where: { code: PlanCode.STANDARD },
    update: { features: planFeatures.STANDARD },
    create: { code: PlanCode.STANDARD, name: "Standard", monthlyPriceEur: 68, quarterlyPriceEur: 173, yearlyPriceEur: 490, features: planFeatures.STANDARD, sortOrder: 2 }
  });
  await prisma.plan.upsert({
    where: { code: PlanCode.PREMIUM },
    update: { features: planFeatures.PREMIUM },
    create: { code: PlanCode.PREMIUM, name: "Premium", monthlyPriceEur: 212, quarterlyPriceEur: 541, yearlyPriceEur: 1526, features: planFeatures.PREMIUM, sortOrder: 3 }
  });

  const demo = await prisma.user.upsert({
    where: { email: "demo@winninghunter.local" },
    update: { passwordHash: await bcrypt.hash("demo1234", 10), name: "Demo User" },
    create: {
      email: "demo@winninghunter.local",
      name: "Demo User",
      passwordHash: await bcrypt.hash("demo1234", 10),
      role: UserRole.USER,
      subscription: { create: { planId: free.id, status: "ACTIVE" } }
    }
  });
  const admin = await prisma.user.upsert({
    where: { email: "admin@winninghunter.local" },
    update: { passwordHash: await bcrypt.hash("admin1234", 10), name: "Admin", role: UserRole.ADMIN },
    create: {
      email: "admin@winninghunter.local",
      name: "Admin",
      passwordHash: await bcrypt.hash("admin1234", 10),
      role: UserRole.ADMIN,
      subscription: { create: { planId: basic.id, status: "ACTIVE" } }
    }
  });

  for (const s of stores) {
    const store = await prisma.store.upsert({
      where: { domain: s.domain },
      update: {
        name: s.name,
        logoUrl: s.logoUrl,
        country: s.country,
        currency: s.currency,
        language: s.language,
        niche: s.niche,
        categoryPath: s.categoryPath,
        shopifyTheme: s.theme,
        monthlyVisits: s.visits,
        monthlyVisitGrowth: s.growth,
        estRevenue30dMin: s.revMin,
        estRevenue30dMax: s.revMax
      },
      create: {
        domain: s.domain,
        name: s.name,
        logoUrl: s.logoUrl,
        platform: StorePlatform.SHOPIFY,
        country: s.country,
        currency: s.currency,
        language: s.language,
        niche: s.niche,
        categoryPath: s.categoryPath,
        shopUrl: `https://${s.domain}`,
        createdAtSource: daysAgo(720),
        dataSince: daysAgo(180),
        shopifyTheme: s.theme,
        productCount: s.products.length,
        collectionCount: 8,
        trustpilotScore: 4.2 + Math.random() * 0.5,
        trustpilotReviewCount: Math.floor(400 + Math.random() * 2000),
        monthlyVisits: s.visits,
        monthlyVisitGrowth: s.growth,
        estRevenue30dMin: s.revMin,
        estRevenue30dMax: s.revMax,
        estRevenue24hMin: Math.round(s.revMin / 30),
        estRevenue24hMax: Math.round(s.revMax / 30),
        trafficCountries: { [s.country]: 68, US: 18, GB: 8, CA: 6 },
        socials: { instagram: `https://instagram.com/${s.name.toLowerCase().replaceAll(" ", "")}` }
      }
    });

    await prisma.brandPage.upsert({
      where: { source_externalPageId: { source: AdSource.META, externalPageId: `page_${s.domain}` } },
      update: { storeId: store.id, name: s.name, logoUrl: s.logoUrl, websiteDomain: s.domain },
      create: {
        source: AdSource.META,
        externalPageId: `page_${s.domain}`,
        name: s.name,
        logoUrl: s.logoUrl,
        websiteDomain: s.domain,
        pageUrl: `https://facebook.com/${s.domain.replaceAll(".", "")}`,
        fbLikes: Math.round(s.visits / 8),
        igFollowers: Math.round(s.visits / 5),
        country: s.country,
        niche: s.niche,
        storeId: store.id
      }
    });

    for (const [title, price, best] of s.products) {
      const handle = String(title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await prisma.storeProduct.upsert({
        where: { id: `${store.id}_${handle}` },
        update: { title: String(title), price: Number(price), isBestSeller: Boolean(best), imageUrl: s.logoUrl },
        create: {
          id: `${store.id}_${handle}`,
          storeId: store.id,
          title: String(title),
          handle,
          imageUrl: s.logoUrl,
          productUrl: `https://${s.domain}/products/${handle}`,
          price: Number(price),
          compareAtPrice: Number(price) * 1.6,
          currency: s.currency,
          variantCount: 3,
          isBestSeller: Boolean(best),
          firstSeenAt: daysAgo(90)
        }
      });
    }
    for (const pixel of s.pixels) {
      await prisma.storePixel.upsert({ where: { storeId_type_value: { storeId: store.id, type: pixel, value: "" } }, update: {}, create: { storeId: store.id, type: pixel, value: "" } });
    }
    for (const app of s.apps) {
      await prisma.storeApp.upsert({ where: { storeId_name: { storeId: store.id, name: app } }, update: {}, create: { storeId: store.id, name: app, category: "Marketing" } });
    }
    for (let i = 0; i < 6; i++) {
      const date = daysAgo(i * 30);
      await prisma.storeSnapshot.upsert({
        where: { storeId_date: { storeId: store.id, date } },
        update: {},
        create: { storeId: store.id, date, monthlyVisits: Math.round(s.visits * (1 - i * 0.06)), estRevenueMin: Math.round(s.revMin * (1 - i * 0.05)), estRevenueMax: Math.round(s.revMax * (1 - i * 0.05)), activeAdsCount: Math.max(2, 22 - i * 2), productCount: s.products.length }
      });
    }
  }

  const domainThumbs: Record<string, string> = {
    "petpro-demo.com": "/images/landing/stream-smart-collar.png",
    "glowly-demo.com": "/images/landing/stream-led-sculptor.png",
    "fitfuel-demo.com": "/images/landing/stream-matcha-blend.png",
    "homezen-demo.com": "/images/landing/stream-aroma-diffuser.png"
  };

  let adIndex = 1;
  for (const a of adCopy) {
    const page = await prisma.brandPage.findFirstOrThrow({ where: { websiteDomain: a.domain } });
    const ad = await prisma.ad.upsert({
      where: { source_externalAdId: { source: AdSource.META, externalAdId: `demo_ad_${adIndex}` } },
      update: {},
      create: {
        source: AdSource.META,
        externalAdId: `demo_ad_${adIndex}`,
        brandPageId: page.id,
        status: a.inactive ? AdStatus.INACTIVE : AdStatus.ACTIVE,
        mediaType: a.media,
        adScore: a.score,
        primaryText: a.text,
        headline: a.headline,
        description: "Demo competitive intelligence ad.",
        ctaText: "Shop Now",
        landingUrl: `https://${a.domain}`,
        productUrl: `https://${a.domain}/products/${a.headline.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        language: a.domain.includes("homezen") ? "de" : "en",
        countries: a.countries,
        niche: a.niche,
        firstSeenAt: daysAgo(a.days),
        lastSeenAt: a.inactive ? daysAgo(5) : new Date(),
        createdAtSource: daysAgo(a.days),
        daysRunning: a.days,
        estimatedReachMin: 10000 * adIndex,
        estimatedReachMax: 40000 * adIndex,
        estimatedSpendMin: 500 * adIndex,
        estimatedSpendMax: 1600 * adIndex,
        estimatedCpm: 12 + adIndex,
        rank: 100 - a.rank,
        rankPercentile: a.rank,
        rankGrowth: a.rank < 20 ? "Rising" : "Stable"
      }
    });
    const thumb = domainThumbs[a.domain] || "/images/landing/stream-led-sculptor.png";
    const creativeUrl = a.media === MediaType.VIDEO ? "/media/demo-ad.mp4" : thumb;
    const existingCreatives = await prisma.adCreative.findMany({ where: { adId: ad.id } });
    if (existingCreatives.length === 0) {
      await prisma.adCreative.create({
        data: {
          adId: ad.id,
          type: a.media,
          url: creativeUrl,
          thumbnailUrl: thumb,
          durationSeconds: a.media === MediaType.VIDEO ? 3 : null
        }
      });
    } else if (existingCreatives.some((c) => c.url.startsWith("https://placehold.co/"))) {
      await prisma.adCreative.updateMany({
        where: { adId: ad.id, url: { startsWith: "https://placehold.co/" } },
        data: { url: creativeUrl, thumbnailUrl: thumb }
      });
    }
    const existingTags = await prisma.aITag.count({ where: { adId: ad.id } });
    if (existingTags === 0) {
      for (const [type, value] of [
        ["hook", a.text.split(".")[0]],
        ["angle", `${a.niche} winning angle`],
        ["persona", `${a.niche} buyers`],
        ["emotion", a.rank < 15 ? "Urgency" : "Trust"]
      ]) {
        await prisma.aITag.create({ data: { adId: ad.id, type, value, confidence: 0.91, model: "seed-demo", promptVersion: "v0" } });
      }
    }
    adIndex++;
  }

  const firstAd = await prisma.ad.findFirstOrThrow();
  const folder = await prisma.savedFolder.upsert({
    where: { userId_name: { userId: demo.id, name: "Kazanan Pet Reklamları" } },
    update: {},
    create: { userId: demo.id, name: "Kazanan Pet Reklamları", color: "#22c55e" }
  });
  await prisma.savedAd.upsert({
    where: { userId_adId: { userId: demo.id, adId: firstAd.id } },
    update: { folderId: folder.id },
    create: { userId: demo.id, adId: firstAd.id, folderId: folder.id, note: "Demo kayıt." }
  });
  const firstStore = await prisma.store.findFirstOrThrow();
  await prisma.trackedStore.upsert({
    where: { userId_storeId: { userId: admin.id, storeId: firstStore.id } },
    update: {},
    create: { userId: admin.id, storeId: firstStore.id, notes: "Demo takip." }
  });
  await prisma.usageCounter.upsert({
    where: { userId_metric_periodKey: { userId: demo.id, metric: "ads_search_daily", periodKey: new Date().toISOString().slice(0, 10) } },
    update: { used: 1, limit: 10 },
    create: { userId: demo.id, metric: "ads_search_daily", period: UsagePeriod.DAILY, periodKey: new Date().toISOString().slice(0, 10), used: 1, limit: 10 }
  });
  await prisma.ingestJob.create({ data: { source: "seed", type: "demo-data", status: "COMPLETED", startedAt: new Date(), finishedAt: new Date(), recordsImported: 18 } });

  // Multi-platform demo ads (TikTok, Pinterest, Google, Facebook Post)
  const multiPlatformAds = [
    { source: AdSource.TIKTOK, externalAdId: "demo_tt_1", domain: "glowly-demo.com", headline: "30s Morning LED Glow Routine", text: "TikTok made me buy this LED Face Sculptor — visible lift in 7 days with 20% off.", media: MediaType.VIDEO, score: AdScore.ESTABLISHED, countries: ["US", "GB"], days: 34, rank: 6, niche: "Beauty" },
    { source: AdSource.PINTEREST, externalAdId: "demo_pin_1", domain: "homezen-demo.com", headline: "Minimalist Magnetic Window Cleaning Hack", text: "Save this home organization gadget! Double-sided magnetic cleaner for tall windows.", media: MediaType.IMAGE, score: AdScore.HAS_POTENTIAL, countries: ["US", "DE", "CA"], days: 22, rank: 14, niche: "Household" },
    { source: AdSource.GOOGLE, externalAdId: "demo_ggl_1", domain: "fitfuel-demo.com", headline: "Greens Energy Blend — Official Store", text: "Clean daily greens + adaptogens. Subscribe & save 25% + free US shipping.", media: MediaType.IMAGE, score: AdScore.ESTABLISHED, countries: ["US", "CA", "AU"], days: 58, rank: 5, niche: "Supplements" },
    { source: AdSource.FACEBOOK_POST, externalAdId: "demo_fbp_1", domain: "petpro-demo.com", headline: "20,000+ Pet Parents Switched This Week", text: "Why traditional collars pull on your dog's neck — and how our smart ergonomic harness fixes walks in 3 days.", media: MediaType.VIDEO, score: AdScore.ESTABLISHED, countries: ["US", "GB"], days: 41, rank: 9, niche: "Pets" }
  ];

  for (const m of multiPlatformAds) {
    const storeRow = await prisma.store.findUnique({ where: { domain: m.domain } });
    const page = await prisma.brandPage.upsert({
      where: { source_externalPageId: { source: m.source, externalPageId: `${m.source.toLowerCase()}_${m.domain}` } },
      update: { storeId: storeRow?.id || null, websiteDomain: m.domain },
      create: {
        source: m.source,
        externalPageId: `${m.source.toLowerCase()}_${m.domain}`,
        name: storeRow?.name || m.domain,
        logoUrl: storeRow?.logoUrl || null,
        websiteDomain: m.domain,
        country: storeRow?.country || "US",
        niche: m.niche,
        storeId: storeRow?.id || null
      }
    });
    const createdAd = await prisma.ad.upsert({
      where: { source_externalAdId: { source: m.source, externalAdId: m.externalAdId } },
      update: {},
      create: {
        source: m.source,
        externalAdId: m.externalAdId,
        brandPageId: page.id,
        status: AdStatus.ACTIVE,
        mediaType: m.media,
        adScore: m.score,
        primaryText: m.text,
        headline: m.headline,
        description: "Multi-platform competitive intelligence sample.",
        ctaText: "Shop Now",
        landingUrl: `https://${m.domain}/products/featured`,
        productUrl: `https://${m.domain}`,
        language: "en",
        countries: m.countries,
        niche: m.niche,
        firstSeenAt: daysAgo(m.days),
        lastSeenAt: new Date(),
        daysRunning: m.days,
        estimatedReachMin: 25000,
        estimatedReachMax: 95000,
        estimatedSpendMin: 1200,
        estimatedSpendMax: 4200,
        rank: 100 - m.rank,
        rankPercentile: m.rank,
        rankGrowth: "Rising"
      }
    });
    const mThumb = domainThumbs[m.domain] || "/images/landing/stream-led-sculptor.png";
    await prisma.adCreative.deleteMany({ where: { adId: createdAd.id } });
    await prisma.adCreative.create({
      data: {
        adId: createdAd.id,
        type: m.media,
        url: m.media === MediaType.VIDEO ? "/media/demo-ad.mp4" : mThumb,
        thumbnailUrl: mThumb,
        durationSeconds: m.media === MediaType.VIDEO ? 3 : null
      }
    });
  }

  // Landers & snapshots
  const landerSeeds = [
    {
      url: "https://glowly-demo.com/pages/5-reasons-led-sculptor",
      domain: "glowly-demo.com",
      title: "5 Reasons Dermatologists Love At-Home LED Sculpting",
      pageType: "LISTICLE",
      niche: "Beauty",
      language: "en",
      countries: ["US", "GB", "AU"],
      headings: ["5 Reasons Dermatologists Recommend LED Sculpting", "Visible Lift Without Clinic Visits"],
      ctas: ["Claim 40% Off Today", "See Clinical Results"],
      prices: ["$69.99"],
      offers: ["40% Off Bundle", "60-Day Money-Back Guarantee", "Free Express Shipping"],
      trustSignals: ["4.8★ (1,420 Reviews)", "Dermatologist Tested", "60-Day Guarantee"],
      activeAdsCount: 18,
      adsGrowthPct: 42.5,
      daysRunningMax: 42,
      estStoreRevenueMax: 180000
    },
    {
      url: "https://fitfuel-demo.com/pages/coffee-vs-greens-quiz",
      domain: "fitfuel-demo.com",
      title: "Take the 60-Second Morning Energy Quiz",
      pageType: "QUIZ",
      niche: "Supplements",
      language: "en",
      countries: ["US", "CA"],
      headings: ["Why 2PM Energy Crashes Happen", "Build Your Custom Greens Routine"],
      ctas: ["Start 60-Second Quiz", "Unlock Starter Kit"],
      prices: ["$49.99"],
      offers: ["Subscribe & Save 25%", "Free Frother Gift"],
      trustSignals: ["Third-Party Lab Tested", "30,000+ Daily Drinkers"],
      activeAdsCount: 24,
      adsGrowthPct: 68.0,
      daysRunningMax: 61,
      estStoreRevenueMax: 260000
    },
    {
      url: "https://petpro-demo.com/products/smart-dog-collar",
      domain: "petpro-demo.com",
      title: "Smart GPS & Safety Dog Collar — PetPro",
      pageType: "PRODUCT_PAGE",
      niche: "Pets",
      language: "en",
      countries: ["US", "GB", "CA"],
      headings: ["Keep Every Walk Safe & Tracked", "Waterproof Battery That Lasts 14 Days"],
      ctas: ["Add to Cart — $29.99", "Buy 2 Save 20%"],
      prices: ["$29.99"],
      offers: ["Free Shipping", "2-Pack Bundle 20% Off"],
      trustSignals: ["20,000+ Happy Dogs", "1-Year Warranty"],
      activeAdsCount: 12,
      adsGrowthPct: 19.4,
      daysRunningMax: 27,
      estStoreRevenueMax: 90000
    },
    {
      url: "https://homezen-demo.com/pages/spring-cleaning-story",
      domain: "homezen-demo.com",
      title: "How One Couple Cleaned High Apartment Windows in 6 Minutes",
      pageType: "ADVERTORIAL",
      niche: "Household",
      language: "de",
      countries: ["DE", "AT", "CH"],
      headings: ["Nie wieder gefährliches Fensterputzen", "Doppelseitiger Magnet-Reiniger im Test"],
      ctas: ["Jetzt 50% Rabatt sichern"],
      prices: ["€24.99"],
      offers: ["50% Launch Discount", "30 Days Trial"],
      trustSignals: ["TÜV Checked", "12,500+ EU Orders"],
      activeAdsCount: 9,
      adsGrowthPct: 31.2,
      daysRunningMax: 18,
      estStoreRevenueMax: 70000
    }
  ];

  for (const l of landerSeeds) {
    const storeRow = await prisma.store.findUnique({ where: { domain: l.domain } });
    const thumb = domainThumbs[l.domain] || "/images/landing/feature-3d-xray.png";
    const lander = await prisma.lander.upsert({
      where: { url: l.url },
      update: { activeAdsCount: l.activeAdsCount, adsGrowthPct: l.adsGrowthPct, daysRunningMax: l.daysRunningMax, screenshotUrl: thumb },
      create: {
        ...l,
        screenshotUrl: thumb,
        excerpt: `${l.title} — ${l.headings.join(" | ")}`,
        storeId: storeRow?.id || null,
        firstSeenAt: daysAgo(l.daysRunningMax),
        lastSeenAt: new Date()
      }
    });
    const snapCount = await prisma.landerSnapshot.count({ where: { landerId: lander.id } });
    if (snapCount === 0) {
      await prisma.landerSnapshot.create({
        data: {
          landerId: lander.id,
          capturedAt: daysAgo(7),
          title: l.title,
          priceSummary: l.prices.join(", "),
          offerSummary: l.offers.slice(0, 1).join(", "),
          diffSummary: "Initial lander snapshot captured"
        }
      });
      await prisma.landerSnapshot.create({
        data: {
          landerId: lander.id,
          capturedAt: new Date(),
          title: l.title,
          priceSummary: l.prices.join(", "),
          offerSummary: l.offers.join(", "),
          diffSummary: `Added offer signals (${l.offers.length} active offers)`
        }
      });
    }
  }

  // TikTok Shop Demo Products
  const tiktokDemo = [
    { externalId: "tt_demo_1", title: "Cryo Ice Facial Roller & Gua Sha Set", shopName: "GlowLab Official", region: "US", currency: "USD", price: 24.9, originalPrice: 39.9, soldCount: 18420, rating: 4.8, reviewCount: 2340, category: "Beauty & Personal Care", imageUrl: "/images/landing/stream-led-sculptor.png" },
    { externalId: "tt_demo_2", title: "Portable Neck & Desk Turbo Mini Fan", shopName: "AeroBreeze Co", region: "US", currency: "USD", price: 19.99, originalPrice: 34.99, soldCount: 31200, rating: 4.7, reviewCount: 4120, category: "Home & Gadgets", imageUrl: "/images/landing/stream-aroma-diffuser.png" },
    { externalId: "tt_demo_3", title: "Self-Cleaning Pet Grooming Steam Brush", shopName: "Pawsome Care", region: "GB", currency: "GBP", price: 16.5, originalPrice: 29.0, soldCount: 12950, rating: 4.9, reviewCount: 1680, category: "Pet Supplies", imageUrl: "/images/landing/stream-smart-collar.png" },
    { externalId: "tt_demo_4", title: "Mushroom Matcha Focus Latte Blend", shopName: "FitFuel Studio", region: "US", currency: "USD", price: 34.0, originalPrice: 44.0, soldCount: 9400, rating: 4.8, reviewCount: 890, category: "Health & Supplements", imageUrl: "/images/landing/stream-matcha-blend.png" }
  ];
  for (const tp of tiktokDemo) {
    await prisma.tikTokProduct.upsert({
      where: { externalId: tp.externalId },
      update: { soldCount: tp.soldCount, rating: tp.rating, reviewCount: tp.reviewCount, imageUrl: tp.imageUrl },
      create: { ...tp, productUrl: `https://shop.tiktok.com/view/product/${tp.externalId}` }
    });
  }

  // 7 days of TrendSnapshot history
  for (let i = 6; i >= 0; i--) {
    const day = daysAgo(i);
    const utcDay = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
    await prisma.trendSnapshot.upsert({
      where: { date: utcDay },
      update: {},
      create: {
        date: utcDay,
        metrics: {
          ads: { total: 10 + (6 - i) * 3, active: 8 + (6 - i) * 2, longRunners: 4 + (6 - i), new14d: 3 + (6 - i) },
          niches: { Beauty: 4, Pets: 3, Supplements: 3, Household: 2 },
          media: { VIDEO: 7, IMAGE: 4, CAROUSEL: 1 },
          countries: { US: 9, GB: 5, DE: 3, CA: 3 },
          stores: { total: 4, avgGrowth: 22.4, avgVisits: 190500 },
          tiktok: { total: 4, sold: 71970 - i * 2400, avgRating: 4.8, avgPrice: 23.8 }
        }
      }
    });
  }

  // Sample Creative Brief + Notifications for demo & admin
  const existingBriefs = await prisma.creativeBrief.count({ where: { userId: demo.id } });
  if (existingBriefs === 0) {
    await prisma.creativeBrief.create({
      data: {
        userId: demo.id,
        sourceAdId: firstAd.id,
        title: "Smart Dog Collar — 30s UGC Problem/Solution",
        brandName: "PetPro Demo",
        productUrl: "https://petpro-demo.com/products/smart-dog-collar",
        format: "UGC_VIDEO",
        targetMarket: "US",
        language: "en",
        objective: "Lower CPA on cold broad targeting using real dog-park social proof",
        hookVariations: [
          { type: "Pattern Interrupt", text: "Stop walking your dog with a collar from 1995 — watch what changed in 3 days." },
          { type: "Fear / Safety", text: "If your dog ever slipped out of their collar on a walk, this 15-second clip is for you." },
          { type: "Social Proof", text: "Why 20,000+ dog parents swapped to this smart collar this month." }
        ],
        storyboard: [
          { time: "0-3s", scene: "Close-up dog pulling on leash at front door", visual: "Handheld iPhone POV, bold caption overlay", voiceover: "Used to dread evening walks because of constant pulling..." },
          { time: "3-10s", scene: "Unboxing Smart Dog Collar + snapping magnetic clasp", visual: "Quick 0.5s cuts showing waterproof stitch", voiceover: "Then we switched to PetPro's cushioned smart collar." },
          { time: "10-22s", scene: "Calm loose-leash walk + app GPS ping demo", visual: "Split screen phone GPS + happy dog", voiceover: "Zero neck strain, 14-day battery, and live GPS safety." },
          { time: "22-30s", scene: "2-pack bundle offer card", visual: "Urgency badge + 5-star review overlay", voiceover: "Tap below for 20% off your first walk upgrade." }
        ],
        copyAngles: [
          { angle: "Safety & Peace of Mind", headline: "Smart Dog Collar — Zero Pull, Live GPS", primaryText: "Meet the cushioned smart collar trusted by 20,000+ pet parents. Waterproof, 14-day battery, free shipping today." }
        ],
        status: "READY"
      }
    });
  }

  for (const u of [demo, admin]) {
    const notifCount = await prisma.notification.count({ where: { userId: u.id } });
    if (notifCount === 0) {
      await prisma.notification.createMany({
        data: [
          { userId: u.id, type: "SYSTEM", title: "AdSeeQ Global v2.0 Ready", body: "Explore Landers, Storefront X-Ray, AI Creative Briefs, Unit Economics & MCP Connect.", link: "/dashboard/briefs" },
          { userId: u.id, type: "BRAND_NEW_AD", title: "Glowly Demo scaled 4 new video creatives", body: "LED Face Sculptor campaign expanded to AU & GB.", link: "/dashboard/brand-tracker" }
        ]
      });
    }
  }

  console.log("✅ Demo: demo@winninghunter.local / demo1234");
  console.log("✅ Admin: admin@winninghunter.local / admin1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
