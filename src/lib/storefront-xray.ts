import { assertPublicTarget } from "@/lib/media-proxy";
import { extractContacts, fetchPublicPage, summarizeLandingPage, type ExtractedContacts, type LandingPageSummary } from "@/lib/web-page";

export type DetectedApp = { name: string; category: string };

export type PricingLadder = {
  productCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  avgPrice: number | null;
  medianPrice: number | null;
  currency: string;
  buckets: Array<{ label: string; count: number }>;
  sampleProducts: Array<{ title: string; handle: string; price: number; compareAtPrice: number | null; imageUrl: string | null; productUrl: string }>;
};

export type StorefrontXrayReport = {
  url: string;
  domain: string;
  title: string | null;
  platform: "SHOPIFY" | "WOOCOMMERCE" | "CUSTOM" | "UNKNOWN";
  shopifyTheme: string | null;
  apps: DetectedApp[];
  pixels: string[];
  contacts: ExtractedContacts;
  pageSummary: LandingPageSummary;
  pricingLadder: PricingLadder | null;
  scannedAt: string;
};

const APP_SIGNATURES: Array<{ name: string; category: string; pattern: RegExp }> = [
  { name: "Klaviyo", category: "Email & SMS", pattern: /klaviyo\.com|static\.klaviyo|_learnq/i },
  { name: "Judge.me", category: "Reviews", pattern: /judge\.me|judgeme/i },
  { name: "Loox", category: "Reviews", pattern: /loox\.io/i },
  { name: "Yotpo", category: "Reviews & Loyalty", pattern: /yotpo\.com|staticw2\.yotpo/i },
  { name: "Okendo", category: "Reviews", pattern: /okendo\.io/i },
  { name: "Stamped.io", category: "Reviews", pattern: /stamped\.io/i },
  { name: "Recharge", category: "Subscriptions", pattern: /rechargepayments\.com|rechargeapps/i },
  { name: "Skio", category: "Subscriptions", pattern: /skio\.com/i },
  { name: "ReConvert", category: "Upsells", pattern: /reconvert/i },
  { name: "AfterSell", category: "Upsells", pattern: /aftersell/i },
  { name: "Zipify", category: "Funnel Builder", pattern: /zipify/i },
  { name: "PageFly", category: "Page Builder", pattern: /pagefly/i },
  { name: "GemPages", category: "Page Builder", pattern: /gempages/i },
  { name: "Gorgias", category: "Support", pattern: /gorgias\.(chat|io)/i },
  { name: "Tidio", category: "Support", pattern: /tidio\.co/i },
  { name: "Shopify Inbox", category: "Support", pattern: /shopify-chat|shopifyinbox/i },
  { name: "Klarna", category: "BNPL", pattern: /klarna\.com|klarnaservices/i },
  { name: "Afterpay", category: "BNPL", pattern: /afterpay|clearpay/i },
  { name: "Postscript", category: "SMS", pattern: /postscript\.io/i },
  { name: "Attentive", category: "SMS", pattern: /attentivemobile|attn\.tv/i },
  { name: "Omnisend", category: "Email & SMS", pattern: /omnisend\.com/i },
  { name: "Triple Whale", category: "Attribution", pattern: /triplewhale/i },
  { name: "Northbeam", category: "Attribution", pattern: /northbeam\.io/i },
  { name: "Smile.io", category: "Loyalty", pattern: /smile\.io/i },
  { name: "Privy", category: "Popups", pattern: /privy\.com/i },
  { name: "Shopify Markets", category: "Localization", pattern: /localization-form|country_selector|shopify-currency/i }
];

const PIXEL_SIGNATURES: Array<{ name: string; pattern: RegExp }> = [
  { name: "Meta Pixel", pattern: /connect\.facebook\.net|fbq\(['"]init['"]/i },
  { name: "TikTok Pixel", pattern: /analytics\.tiktok\.com|ttq\.load/i },
  { name: "Google Analytics / GTM", pattern: /googletagmanager\.com|gtag\(['"]config['"]/i },
  { name: "Google Ads", pattern: /googleadservices\.com|AW-\d{6,}/i },
  { name: "Pinterest Tag", pattern: /pintrk\(|s\.pinimg\.com\/ct\/core\.js/i },
  { name: "Snapchat Pixel", pattern: /sc-static\.net\/scevent\.min\.js|snaptr\(/i },
  { name: "Microsoft Clarity", pattern: /clarity\.ms\/tag/i },
  { name: "Hotjar", pattern: /static\.hotjar\.com/i }
];

export function detectShopifyTheme(html: string): string | null {
  const match =
    html.match(/Shopify\.theme\s*=\s*\{[^}]*?"?name"?\s*:\s*["']([^"']{1,60})["']/i) ||
    html.match(/"theme_store_id"\s*:\s*\d+[^}]*"name"\s*:\s*"([^"]{1,60})"/i);
  if (match?.[1]) return match[1].trim();
  const assetMatch = html.match(/cdn\.shopify\.com\/s\/files\/[^"']+\/t\/\d+\/assets/i);
  if (assetMatch) return "Shopify Theme";
  return null;
}

export function detectPlatform(html: string): StorefrontXrayReport["platform"] {
  if (/cdn\.shopify\.com|Shopify\.theme|myshopify\.com/i.test(html)) return "SHOPIFY";
  if (/wp-content\/plugins\/woocommerce|woocommerce-page/i.test(html)) return "WOOCOMMERCE";
  if (/cdn\./i.test(html)) return "CUSTOM";
  return "UNKNOWN";
}

export function buildPricingLadder(
  products: Array<{ title?: string; handle?: string; variants?: Array<{ price?: string | number; compare_at_price?: string | number | null }>; images?: Array<{ src?: string }> }>,
  baseUrl: string,
  currency = "USD"
): PricingLadder | null {
  if (!Array.isArray(products) || products.length === 0) return null;
  const origin = new URL(baseUrl).origin;
  const items: PricingLadder["sampleProducts"] = [];
  const prices: number[] = [];

  for (const p of products.slice(0, 30)) {
    const v = p.variants?.[0];
    const price = v?.price !== undefined ? Number(v.price) : NaN;
    if (!Number.isFinite(price) || price <= 0) continue;
    const compare = v?.compare_at_price ? Number(v.compare_at_price) : null;
    prices.push(price);
    items.push({
      title: String(p.title || "Product").slice(0, 120),
      handle: String(p.handle || ""),
      price: Math.round(price * 100) / 100,
      compareAtPrice: compare && Number.isFinite(compare) && compare > price ? Math.round(compare * 100) / 100 : null,
      imageUrl: p.images?.[0]?.src || null,
      productUrl: p.handle ? `${origin}/products/${p.handle}` : origin
    });
  }
  if (!prices.length) return null;
  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianPrice = sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  const buckets = [
    { label: "< 25", count: prices.filter((p) => p < 25).length },
    { label: "25 - 50", count: prices.filter((p) => p >= 25 && p < 50).length },
    { label: "50 - 100", count: prices.filter((p) => p >= 50 && p < 100).length },
    { label: "100+", count: prices.filter((p) => p >= 100).length }
  ];
  return {
    productCount: items.length,
    minPrice: Math.round(sorted[0]! * 100) / 100,
    maxPrice: Math.round(sorted[sorted.length - 1]! * 100) / 100,
    avgPrice: Math.round((prices.reduce((s, p) => s + p, 0) / prices.length) * 100) / 100,
    medianPrice: Math.round(medianPrice * 100) / 100,
    currency,
    buckets,
    sampleProducts: items.sort((a, b) => a.price - b.price).slice(0, 12)
  };
}

export function analyzeStorefrontHtml(params: {
  url: string;
  html: string;
  text: string;
  links: string[];
  title: string | null;
  description: string | null;
  via: "direct" | "firecrawl";
  shopifyProducts?: Array<{ title?: string; handle?: string; variants?: Array<{ price?: string | number; compare_at_price?: string | number | null }>; images?: Array<{ src?: string }> }>;
}): StorefrontXrayReport {
  const parsed = new URL(params.url);
  const domain = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const platform = detectPlatform(params.html);
  const shopifyTheme = platform === "SHOPIFY" ? detectShopifyTheme(params.html) : null;
  const apps = APP_SIGNATURES.filter((sig) => sig.pattern.test(params.html)).map(({ name, category }) => ({ name, category }));
  const pixels = PIXEL_SIGNATURES.filter((sig) => sig.pattern.test(params.html)).map((sig) => sig.name);
  const contacts = extractContacts(params.html, params.links, params.url);
  const pageSummary = summarizeLandingPage({
    url: params.url,
    html: params.html,
    text: params.text,
    links: params.links,
    title: params.title,
    description: params.description,
    via: params.via
  });
  const currencyMatch = params.html.match(/Shopify\.currency\s*=\s*\{\s*"?active"?\s*:\s*"([A-Z]{3})"/i);
  const pricingLadder = params.shopifyProducts ? buildPricingLadder(params.shopifyProducts, params.url, currencyMatch?.[1] || "USD") : null;

  return {
    url: params.url,
    domain,
    title: params.title,
    platform,
    shopifyTheme,
    apps,
    pixels,
    contacts,
    pageSummary,
    pricingLadder,
    scannedAt: new Date().toISOString()
  };
}

export async function scanStorefrontUrl(rawUrl: string): Promise<StorefrontXrayReport> {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const page = await fetchPublicPage(normalized);
  const platform = detectPlatform(page.html);

  let shopifyProducts: Array<{ title?: string; handle?: string; variants?: Array<{ price?: string | number; compare_at_price?: string | number | null }>; images?: Array<{ src?: string }> }> | undefined;
  if (platform === "SHOPIFY") {
    try {
      const origin = new URL(page.url).origin;
      const productsUrl = new URL(`${origin}/products.json?limit=30`);
      await assertPublicTarget(productsUrl, true);
      const res = await fetch(productsUrl, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; AdSeeQBot/1.0; +https://adseeq.com)" },
        signal: AbortSignal.timeout(8_000),
        cache: "no-store"
      });
      if (res.ok) {
        const json = await res.json().catch(() => null) as { products?: typeof shopifyProducts } | null;
        if (Array.isArray(json?.products)) shopifyProducts = json.products;
      }
    } catch {
      // Optional enrichment; gracefully continue without products.json
    }
  }

  return analyzeStorefrontHtml({ ...page, shopifyProducts });
}
