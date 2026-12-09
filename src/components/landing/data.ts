import type { Lang } from "@/lib/use-lang";

export type Bilingual = { tr: string; en: string };

export function pickText(lang: Lang, copy: Bilingual): string {
  return lang === "en" ? copy.en : copy.tr;
}

export type StreamAdCard = {
  id: string;
  image: string;
  platform: string;
  format: Bilingual;
  title: string;
  brand: Bilingual;
  country: string;
  runningDays: number;
  score: string;
  metricLabel: Bilingual;
  metricValue: Bilingual;
  href: string;
};

export type StreamTelemetryCard = {
  id: string;
  code: string;
  module: Bilingual;
  title: Bilingual;
  detail: Bilingual;
  badge: Bilingual;
  accent: "emerald" | "terracotta" | "brass";
  href: string;
};

export const AD_STREAM_ITEMS: StreamAdCard[] = [
  {
    id: "ad-sculptor",
    image: "/images/landing/stream-led-sculptor.png",
    platform: "META VIDEO",
    format: { tr: "UGC Problem / Çözüm", en: "UGC Problem / Solution" },
    title: "Glowly LED Face Sculptor",
    brand: { tr: "glowly-skin.com", en: "glowly-skin.com" },
    country: "US · AU",
    runningDays: 42,
    score: "94/100",
    metricLabel: { tr: "Tahmini Harcama", en: "Est. Spend" },
    metricValue: { tr: "$48K / 30g", en: "$48K / 30d" },
    href: "/dashboard/ads",
  },
  {
    id: "ad-collar",
    image: "/images/landing/stream-smart-collar.png",
    platform: "TIKTOK SHOP",
    format: { tr: "Canlı GMV Çıkışı", en: "Live GMV Breakout" },
    title: "PetPro GPS Smart Collar",
    brand: { tr: "petpro.shop", en: "petpro.shop" },
    country: "US · UK",
    runningDays: 29,
    score: "91/100",
    metricLabel: { tr: "Satış Hacmi", en: "Monthly Units" },
    metricValue: { tr: "14,200+ adet", en: "14,200+ units" },
    href: "/dashboard/tiktok-shop",
  },
  {
    id: "ad-matcha",
    image: "/images/landing/stream-matcha-blend.png",
    platform: "LANDER DIFF",
    format: { tr: "Advertorial + Teklif", en: "Advertorial + Bundle" },
    title: "FitFuel Ceremonial Matcha",
    brand: { tr: "fitfuelstudio.co", en: "fitfuelstudio.co" },
    country: "UK · DE",
    runningDays: 36,
    score: "89/100",
    metricLabel: { tr: "Başlık Testi", en: "Offer Diff" },
    metricValue: { tr: "+3 yeni kanca", en: "+3 new hooks" },
    href: "/dashboard/landers",
  },
  {
    id: "ad-diffuser",
    image: "/images/landing/stream-aroma-diffuser.png",
    platform: "GOOGLE + PINTEREST",
    format: { tr: "Shopping & Görsel Arama", en: "Shopping & Visual Discovery" },
    title: "Vela Ceramic Mist Diffuser",
    brand: { tr: "velahome.eu", en: "velahome.eu" },
    country: "DE · FR",
    runningDays: 51,
    score: "96/100",
    metricLabel: { tr: "Aktif Varyant", en: "Active Creatives" },
    metricValue: { tr: "28 reklam", en: "28 ads" },
    href: "/dashboard/winners",
  },
  {
    id: "ad-xray-card",
    image: "/images/landing/feature-3d-xray.png",
    platform: "STORE X-RAY",
    format: { tr: "Canlı Mağaza Analizi", en: "Live Tech Inspection" },
    title: "nordicpulse-wear.com",
    brand: { tr: "Shopify · Dawn 14", en: "Shopify · Dawn 14" },
    country: "SE · US",
    runningDays: 63,
    score: "18 APP",
    metricLabel: { tr: "Tespit Edilen Yığın", en: "Detected Stack" },
    metricValue: { tr: "Klaviyo · Triple Whale", en: "Klaviyo · Triple Whale" },
    href: "/dashboard/xray",
  },
  {
    id: "ad-brief-card",
    image: "/images/landing/feature-3d-brief.png",
    platform: "BRIEF STUDIO",
    format: { tr: "6 Sahneli UGC Senaryo", en: "6-Scene Storyboard" },
    title: "0-3s Hook -> 22-30s CTA",
    brand: { tr: "Paylaşılabilir Brifing", en: "Shareable Brief" },
    country: "EN · TR",
    runningDays: 19,
    score: "5 HOOK",
    metricLabel: { tr: "Çıktı", en: "Deliverable" },
    metricValue: { tr: "Markdown + Link", en: "Markdown + Link" },
    href: "/dashboard/briefs",
  },
];

export const TELEMETRY_STREAM_ITEMS: StreamTelemetryCard[] = [
  {
    id: "tel-xray",
    code: "XRAY-LIVE",
    module: { tr: "Canlı Mağaza X-Ray", en: "Live Storefront X-Ray" },
    title: {
      tr: "Tema, 25+ uygulama, piksel ve canlı /products.json fiyat merdiveni",
      en: "Theme, 25+ conversion apps, pixels & live /products.json pricing ladder",
    },
    detail: {
      tr: "SSRF korumalı tarayıcı herhangi bir Shopify veya WooCommerce adresini anında çözer.",
      en: "SSRF-hardened scanner resolves any public Shopify or WooCommerce domain on demand.",
    },
    badge: { tr: "Anlık Tarama", en: "Real-Time" },
    accent: "emerald",
    href: "/dashboard/xray",
  },
  {
    id: "tel-landers",
    code: "LANDER-DIFF",
    module: { tr: "Landers & Huni Takibi", en: "Landers & Snapshot Diffs" },
    title: {
      tr: "Advertorial, Listicle, Quiz ve VSL sayfalarında başlık/fiyat değişimi",
      en: "Headline, offer & CTA diffs across Advertorial, Listicle, Quiz & VSL funnels",
    },
    detail: {
      tr: "Rakipler hangi teklife geçtiğinde dönüşüm arttığını tarihli anlık görüntülerle görün.",
      en: "Track timestamped snapshots whenever a scaling store swaps its core hook or bundle.",
    },
    badge: { tr: "6 Huni Türü", en: "6 Funnel Types" },
    accent: "terracotta",
    href: "/dashboard/landers",
  },
  {
    id: "tel-voc",
    code: "MAGIC-VOC",
    module: { tr: "Magic AI · Doygunluk & VOC", en: "Magic AI · Saturation & VOC" },
    title: {
      tr: "0–100 Doygunluk İndeksi + Müşteri Yorumundan İtiraz Madenciliği",
      en: "0–100 Saturation Index + Customer Review Objection Mining",
    },
    detail: {
      tr: "Ürün URL'sinden gerçek müşteri şikayetlerini ve satın alma tetikleyicilerini çıkarın.",
      en: "Mine real customer language, pain triggers & objections straight from product pages.",
    },
    badge: { tr: "Gemini Embedding 2", en: "Gemini Embedding 2" },
    accent: "emerald",
    href: "/dashboard/magic-ai",
  },
  {
    id: "tel-brief",
    code: "BRIEF-LINK",
    module: { tr: "AI Kreatif Brifing Stüdyosu", en: "AI Creative Brief Studio" },
    title: {
      tr: "Editöre ve çekim ekibine tek tıkla herkese açık /brief/[token] linki",
      en: "One-click editor & creator /brief/[token] share links with 6 timecoded scenes",
    },
    detail: {
      tr: "Kazanan reklamlardan 5 kanca varyasyonu, görsel yönerge ve seslendirme metni.",
      en: "Generate 5 scroll-stopping hooks, casting notes, voiceover & Markdown export.",
    },
    badge: { tr: "Ücretsiz Paylaşım", en: "Zero-Seat Share" },
    accent: "brass",
    href: "/dashboard/briefs",
  },
  {
    id: "tel-launcher",
    code: "ROAS-CSV",
    module: { tr: "Kâr Hesaplayıcı & Ad Launcher", en: "Profit Suite & Ad Launcher" },
    title: {
      tr: "Başabaş ROAS, Hedef CPA, 30 Günlük Nakit Akışı & Meta Bulk CSV",
      en: "Break-even ROAS, Target CPA, 30-Day Cashflow & Meta Ads Manager Bulk CSV",
    },
    detail: {
      tr: "Kampanyayı yayına almadan birim ekonomiyi doğrulayın, tek tıkla CSV alın.",
      en: "Validate unit margins before spending budget, then export structured CBO/ABO plans.",
    },
    badge: { tr: "Meta Bulk CSV", en: "Meta Bulk CSV" },
    accent: "terracotta",
    href: "/dashboard/launcher",
  },
  {
    id: "tel-stopped",
    code: "B2B-LEADS",
    module: { tr: "Durmuş Markalar & Conversion Finder", en: "Stopped Advertisers & CPA Band" },
    title: {
      tr: "Reklamı durdurmuş e-ticaret markalarının iletişim bilgisi + düşük CPA keşfi",
      en: "Lead enrichment for paused advertisers + low-CPA conversion band discovery",
    },
    detail: {
      tr: "Performans ajansları için B2B müşteri adayı + Meta Hesabım otomatik denetimi.",
      en: "Built-in B2B agency pipeline plus live My Meta Account efficiency audit.",
    },
    badge: { tr: "Ajans Avantajı", en: "Agency Moat" },
    accent: "emerald",
    href: "/dashboard/stopped-advertisers",
  },
  {
    id: "tel-mcp",
    code: "MCP-12",
    module: { tr: "Connect AI · MCP & REST API v1", en: "Connect AI · MCP & REST API v1" },
    title: {
      tr: "Claude, ChatGPT, Cursor ve n8n için 12 araçlı JSON-RPC MCP + 6 REST uç",
      en: "12-tool JSON-RPC MCP Server + 6 REST /api/v1/* endpoints via adsq_ key",
    },
    detail: {
      tr: "Yapay zekâ ajanınız canlı reklam, mağaza, trend ve X-Ray sorgusunu doğrudan çalıştırır.",
      en: "Let your AI agent query ads, stores, landers, trends & live X-Ray automatically.",
    },
    badge: { tr: "X-API-Key: adsq_", en: "X-API-Key: adsq_" },
    accent: "brass",
    href: "/dashboard/connect-ai",
  },
];

export type WorkbenchKey = "ads" | "xray" | "landers" | "briefs" | "launcher" | "mcp";

export type WorkbenchItem = {
  key: WorkbenchKey;
  tabLabel: Bilingual;
  eyebrow: Bilingual;
  title: Bilingual;
  summary: Bilingual;
  image: string;
  imageAlt: Bilingual;
  href: string;
  ctaLabel: Bilingual;
  points: Bilingual[];
  metrics: { label: Bilingual; value: string }[];
  rows: { primary: string; secondary: string; tag: string }[];
};

export const WORKBENCH_TABS: WorkbenchItem[] = [
  {
    key: "ads",
    tabLabel: { tr: "5 Platform Reklam", en: "5-Platform Ads" },
    eyebrow: { tr: "REKLAM KÜTÜPHANESİ & SEMANTİK ARAMA", en: "AD LIBRARY & SEMANTIC SEARCH" },
    title: {
      tr: "Meta, TikTok, Pinterest, Google ve FB Post tek pencerede.",
      en: "Search Meta, TikTok, Pinterest, Google & FB Post from one pane.",
    },
    summary: {
      tr: "15+ gelişmiş filtre, tek tıkla kazanan hazır ayarlar, benzer görseli Gemini Embedding 2 ile bulma ve şifre gerektirmeyen ekip panosu (/board/[token]) paylaşımı.",
      en: "Combine 15+ filters, one-click winning presets, Gemini Embedding 2 visual similarity search, and public swipe board links (/board/[token]).",
    },
    image: "/images/landing/hero-3d-radar.png",
    imageAlt: { tr: "AdSeeQ 3D reklam keşif radarı", en: "AdSeeQ 3D ad intelligence radar" },
    href: "/dashboard/ads",
    ctaLabel: { tr: "Reklam Kütüphanesini Aç", en: "Open Ad Library" },
    points: [
      { tr: "Yayın süresi, tahmini harcama ve AB/UK erişim aralığı filtresi", en: "Filter by active longevity, est. spend, EU/UK reach & rank delta" },
      { tr: "Kayıtlı arama önayarları ve CSV dışa aktarma desteği", en: "Saved Filter Presets across sessions plus instant CSV export" },
      { tr: "Her reklamdan tek tıkla Brifing, Benzer Arama ve X-Ray'e geçiş", en: "One-click jump from any ad to Brief Studio, Similar AI & X-Ray" },
    ],
    metrics: [
      { label: { tr: "Kapsam", en: "Networks" }, value: "5 Platform" },
      { label: { tr: "Pano", en: "Swipe Boards" }, value: "/board/[token]" },
      { label: { tr: "Benzerlik", en: "Similarity" }, value: "Visual + Text" },
    ],
    rows: [
      { primary: "Glowly · LED Facial Sculptor", secondary: "42 days active · US / AU · Video", tag: "Score 94" },
      { primary: "PetPro · GPS Smart Collar", secondary: "29 days active · UK / US · Carousel", tag: "Score 91" },
      { primary: "Vela Home · Ultrasonic Ceramic", secondary: "51 days active · DE / FR · Shopping", tag: "Score 96" },
    ],
  },
  {
    key: "xray",
    tabLabel: { tr: "Canlı Mağaza X-Ray", en: "Storefront X-Ray" },
    eyebrow: { tr: "ANLIK MAĞAZA & TEKNOLOJİ TARAYICI", en: "ON-DEMAND STORE INSPECTOR" },
    title: {
      tr: "Herhangi bir rakip URL'yi yapıştırın: tema, 25+ uygulama ve fiyat merdiveni.",
      en: "Paste any competitor domain: inspect theme, 25+ apps & pricing ladder.",
    },
    summary: {
      tr: "Önbellekli eski verilerle beklemek yerine canlı SSRF-güvenli tarayıcı ile Shopify veya WooCommerce mağazasının kullandığı yazılımları, pikselleri ve en çok satan ürünleri çözün.",
      en: "Don't rely on stale snapshots. Probe live Shopify or WooCommerce storefronts safely to uncover installed revenue apps, tracking pixels and live /products.json SKUs.",
    },
    image: "/images/landing/feature-3d-xray.png",
    imageAlt: { tr: "Canlı mağaza X-Ray 3D görseli", en: "Live Storefront X-Ray 3D render" },
    href: "/dashboard/xray",
    ctaLabel: { tr: "Canlı X-Ray Başlat", en: "Launch Storefront X-Ray" },
    points: [
      { tr: "Klaviyo, Judge.me, Loox, Recharge, Triple Whale ve 25+ uygulama tespiti", en: "Detects Klaviyo, Loox, Recharge, Triple Whale, ReConvert & 25+ apps" },
      { tr: "Meta, TikTok, Google Tag ve Pinterest piksel doğrulaması", en: "Verifies active Meta, TikTok, GA4, and Pinterest pixels" },
      { tr: "Tek tıkla Mağaza Takibine veya Landers koleksiyonuna kaydetme", en: "Save findings directly into Store Tracker or Landers history" },
    ],
    metrics: [
      { label: { tr: "Tema", en: "Theme" }, value: "Shopify Dawn" },
      { label: { tr: "Uygulama", en: "Detected Apps" }, value: "14 Active" },
      { label: { tr: "Fiyat Aralığı", en: "Price Ladder" }, value: "$24 – $89" },
    ],
    rows: [
      { primary: "Klaviyo + Postscript", secondary: "Email & SMS Retention Flow Detected", tag: "Retention" },
      { primary: "Loox Reviews + ReConvert", secondary: "Social Proof + Post-Purchase Upsell", tag: "CRO Stack" },
      { primary: "Meta Pixel + TikTok Pixel", secondary: "Dual CAPI + Event Tracking Active", tag: "Attribution" },
    ],
  },
  {
    key: "landers",
    tabLabel: { tr: "Landers & Değişim", en: "Landers & Diff" },
    eyebrow: { tr: "HUNİ ARKEOLOJİSİ & ANLIK FARK TAKİBİ", en: "FUNNEL ARCHETYPE & SNAPSHOT DIFFS" },
    title: {
      tr: "Advertorial, Listicle, Quiz ve VSL hunilerinin teklif değişimlerini izleyin.",
      en: "Inspect Advertorial, Listicle, Quiz & VSL funnels with timestamped diffs.",
    },
    summary: {
      tr: "Reklam metni kadar açılış sayfası da satışı getirir. AdSeeQ sayfaları türlerine ayırır; rakip başlığı, paketi veya CTA butonunu güncellediğinde fark özetini çıkarır.",
      en: "Landing pages close the click. AdSeeQ classifies every funnel archetype and records price, headline and offer changes across snapshots.",
    },
    image: "/images/landing/stream-matcha-blend.png",
    imageAlt: { tr: "Dönüşüm odaklı ürün açılış sayfası görseli", en: "Conversion landing page studio product" },
    href: "/dashboard/landers",
    ctaLabel: { tr: "Landers Keşfine Git", en: "Explore Landers" },
    points: [
      { tr: "Otomatik sınıflandırma: Advertorial, Listicle, Quiz, VSL, Koleksiyon", en: "Auto-classified into Advertorial, Listicle, Quiz, VSL & Product Page" },
      { tr: "Başlık, fiyat merdiveni ve CTA buton geçmişi karşılaştırması", en: "Snapshot diff history for headlines, bundle pricing & primary CTAs" },
      { tr: "Yüksek reklam büyümesi gösteren taze hunileri filtreleme", en: "Filter high-velocity funnels by 7d ad growth and store est. revenue" },
    ],
    metrics: [
      { label: { tr: "Huni Türü", en: "Archetype" }, value: "ADVERTORIAL" },
      { label: { tr: "3g/1h Büyüme", en: "Ad Velocity" }, value: "+31.2%" },
      { label: { tr: "Güven Öğesi", en: "Trust Badges" }, value: "5 Signals" },
    ],
    rows: [
      { primary: "Snapshot · Today 09:14", secondary: "Offer updated: Free Gift -> 2-Pack Save 25%", tag: "Offer Diff" },
      { primary: "Headline Variant B", secondary: "6 Reasons Dermatologists Switched This Month", tag: "Listicle" },
      { primary: "Above-the-Fold CTA", secondary: "Check Availability — Ships from US Warehouse", tag: "High Intent" },
    ],
  },
  {
    key: "briefs",
    tabLabel: { tr: "Brifing Stüdyosu", en: "Brief Studio" },
    eyebrow: { tr: "AI KREATİF BRİFİNG & UGC SENARYO", en: "AI CREATIVE BRIEF & STORYBOARD" },
    title: {
      tr: "Kazanan reklamlardan çekime hazır 6 sahneli UGC senaryosu üretin.",
      en: "Turn winning ads & VOC pain points into ready-to-shoot 6-scene briefs.",
    },
    summary: {
      tr: "Ekstra araçlara aylık ücret ödemeden her reklamı 5 alternatif kancaya, zaman kodlu çekim planına ve herkese açık /brief/[token] editör bağlantısına dönüştürün.",
      en: "Replace manual Google Docs with structured creative briefs: 5 hook variations, 0–30s timecoded storyboard, casting checklist, Markdown export & shareable /brief/[token] links.",
    },
    image: "/images/landing/feature-3d-brief.png",
    imageAlt: { tr: "3D kreatif brifing ve çekim klaketi", en: "3D creative brief clapperboard render" },
    href: "/dashboard/briefs",
    ctaLabel: { tr: "Brifing Stüdyosunu Aç", en: "Open Brief Studio" },
    points: [
      { tr: "Kanca türleri: Pattern Interrupt, Korkusuz Kanıt, Sosyal Kanıt, Merak", en: "5 structured hook types: Pattern Interrupt, Proof, Contrarian, Curiosity" },
      { tr: "0-3s / 3-8s / 8-18s / 18-25s / 25-30s görsel ve seslendirme akışı", en: "Timecoded scenes detailing camera framing, text overlay & voiceover" },
      { tr: "Koltuk başına ekstra ücret olmadan müşteri & UGC içerik üretici linki", en: "Zero-seat external viewer URL + copyable Markdown script" },
    ],
    metrics: [
      { label: { tr: "Kanca", en: "Hooks" }, value: "5 Angles" },
      { label: { tr: "Sahneler", en: "Storyboard" }, value: "6 Scenes" },
      { label: { tr: "Paylaşım", en: "Export" }, value: "Link + .md" },
    ],
    rows: [
      { primary: "0:00 – 0:03 · Pattern Interrupt", secondary: "Handheld POV close-up + bold problem caption", tag: "Scene 01" },
      { primary: "0:08 – 0:18 · Tactile Demo", secondary: "0.5s texture cuts + timer overlay", tag: "Scene 03" },
      { primary: "0:25 – 0:30 · Bundle Offer", secondary: "Free shipping badge + 2-pack guarantee CTA", tag: "Scene 06" },
    ],
  },
  {
    key: "launcher",
    tabLabel: { tr: "Kâr & Ad Launcher", en: "Profit & Launcher" },
    eyebrow: { tr: "BİRİM EKONOMİ & META TOPLU ÇIKTI", en: "UNIT ECONOMICS & BULK LAUNCHER" },
    title: {
      tr: "Kampanya çıkmadan önce başabaş ROAS'ı hesaplayın, Meta Bulk CSV alın.",
      en: "Model break-even ROAS before spending — then export Meta Bulk CSV.",
    },
    summary: {
      tr: "COGS, kargo, ödeme komisyonu, iade oranı ve AOV verilerini girin; 30 günlük bütçe ölçekleme eğrisini görün ve CBO/ABO kampanya taslağını Meta Ads Manager CSV olarak indirin.",
      en: "Plug in COGS, shipping, gateway fees & return rate to lock your break-even ROAS and target CPA, simulate 30-day cashflow, and download Meta Ads Manager Bulk CSV.",
    },
    image: "/images/landing/feature-3d-economics.png",
    imageAlt: { tr: "3D kâr marjı ve ROAS hesaplama sütunları", en: "3D unit economics and margin columns" },
    href: "/dashboard/launcher",
    ctaLabel: { tr: "Launcher & Kâr Hesabına Git", en: "Open Profit & Launcher" },
    points: [
      { tr: "Kayıtlı hesaplama senaryoları ile teklif ve bundle karşılaştırması", en: "Save named profit scenarios across single-unit and bundle AOVs" },
      { tr: "30 günlük kümülatif reklam harcaması vs. net kâr simülatörü", en: "30-day scaling cashflow curve highlighting net profit vs ad spend" },
      { tr: "UTM etiketli, hedef ülke ve bütçe ayarlı Meta Toplu CSV çıktısı", en: "Ready-to-import Meta Ads Manager Bulk CSV with UTM naming" },
    ],
    metrics: [
      { label: { tr: "Başabaş ROAS", en: "Break-even" }, value: "1.68x" },
      { label: { tr: "Net Kâr / Sipariş", en: "Net / Order" }, value: "$18.40" },
      { label: { tr: "Çıktı Formatı", en: "Export" }, value: "Bulk CSV" },
    ],
    rows: [
      { primary: "CBO · Broad Prospecting US/UK", secondary: "$120/day · 3 UGC Angles + 2 Statics", tag: "Ready" },
      { primary: "Target CPA Ceiling", secondary: "Max CPA $28.50 to preserve 25% net margin", tag: "Locked" },
      { primary: "Meta Bulk CSV Generator", secondary: "Campaign + AdSet + UTM Params formatted", tag: "Export" },
    ],
  },
  {
    key: "mcp",
    tabLabel: { tr: "Connect AI & MCP", en: "Connect AI & MCP" },
    eyebrow: { tr: "12 ARAÇLI MCP SUNUCUSU & REST API V1", en: "12-TOOL MCP SERVER & REST API V1" },
    title: {
      tr: "Claude, ChatGPT, Cursor veya Gemini ajanınızı doğrudan AdSeeQ'ya bağlayın.",
      en: "Connect Claude, ChatGPT, Cursor or Gemini directly to AdSeeQ.",
    },
    summary: {
      tr: "Hesabınızdan oluşturacağınız adsq_ API anahtarı ile 12 MCP aracını ve 6 REST /api/v1/* kaynağını yapay zekâ ajanınıza tanıtın; sizin yerinize araştırma ve brifing üretsin.",
      en: "Issue scoped adsq_ keys in Account Settings to unlock our JSON-RPC 2.0 MCP Server (12 tools) and 6 REST /api/v1/* endpoints for autonomous ecommerce workflows.",
    },
    image: "/images/landing/feature-3d-mcp.png",
    imageAlt: { tr: "3D modüler MCP ve AI ajan bağlantı küpü", en: "3D modular MCP hub render" },
    href: "/dashboard/connect-ai",
    ctaLabel: { tr: "MCP & API Kurulumuna Git", en: "Open Connect AI Setup" },
    points: [
      { tr: "Claude Desktop, Cursor, ChatGPT Actions, Antigravity & n8n hazır konfig", en: "Ready copy-paste configs for Claude, Cursor, ChatGPT, Gemini & n8n" },
      { tr: "SHA-256 hash korumalı adsq_ anahtarları ve plan bazlı kota denetimi", en: "SHA-256 hashed adsq_ keys with per-plan monthly credit tracking" },
      { tr: "Reklam, Mağaza, Lander, Trend, TikTok Shop ve Canlı X-Ray araçları", en: "Live tool calls for ads, stores, landers, brands, trends & X-Ray" },
    ],
    metrics: [
      { label: { tr: "MCP Araçları", en: "MCP Tools" }, value: "12 Tools" },
      { label: { tr: "REST Uçları", en: "REST v1" }, value: "6 Endpoints" },
      { label: { tr: "Protokol", en: "Protocol" }, value: "JSON-RPC 2.0" },
    ],
    rows: [
      { primary: "POST /api/mcp -> tools/list", secondary: "search_ads · xray_store · generate_brief · ...", tag: "200 OK" },
      { primary: "GET /api/v1/landers?type=ADVERTORIAL", secondary: "Authorization: Bearer adsq_live_...", tag: "JSON" },
      { primary: "GET /api/v1/trends?window=7d", secondary: "Live rising niches & saturation index", tag: "JSON" },
    ],
  },
];

export type FeaturePillar = {
  id: string;
  number: string;
  title: Bilingual;
  eyebrow: Bilingual;
  description: Bilingual;
  image: string;
  imageAlt: Bilingual;
  dark?: boolean;
  reverse?: boolean;
  boxes: {
    icon: "radar" | "layers" | "diff" | "clapper" | "voc" | "board" | "calc" | "rocket" | "brand" | "mcp";
    title: Bilingual;
    desc: Bilingual;
    href: string;
    tag: Bilingual;
  }[];
};

export const FEATURE_PILLARS: FeaturePillar[] = [
  {
    id: "pillar-discover",
    number: "01",
    eyebrow: { tr: "KEŞİF & İSTİHBARAT KUTULARI", en: "DISCOVERY & INTELLIGENCE MODULES" },
    title: {
      tr: "Hangi ürünün, hangi mağazada ve hangi hunide ölçeklendiğini ilk günden yakalayın.",
      en: "Spot scaling products, stealth funnels & live tech stacks before markets saturate.",
    },
    description: {
      tr: "5 reklam ağından gelen kreatif sinyallerini canlı Mağaza X-Ray taraması ve Landers huni takibiyle birleştirin.",
      en: "Combine creative signals from 5 ad networks with live Storefront X-Ray diagnostics and Landers snapshot diffs.",
    },
    image: "/images/landing/feature-3d-xray.png",
    imageAlt: { tr: "Canlı Mağaza X-Ray 3D görseli", en: "Live Storefront X-Ray 3D sculpture" },
    boxes: [
      {
        icon: "radar",
        title: { tr: "5 Platform Reklam & Winners", en: "5-Platform Ad Library & Winners" },
        desc: {
          tr: "Meta, TikTok, Pinterest, Google ve FB Post reklamlarını harcama, aktif gün sayısı, hazır kazanan filtreleri ve Gemini görsel/metin benzerlik aramasıyla tarayın.",
          en: "Filter Meta, TikTok, Pinterest, Google & FB Post ads by spend, run duration, Winner Score and Gemini visual similarity.",
        },
        href: "/dashboard/ads",
        tag: { tr: "Reklam Keşfi", en: "Ad Library" },
      },
      {
        icon: "layers",
        title: { tr: "Canlı Mağaza X-Ray & Stores", en: "Live Storefront X-Ray & 2M+ Stores" },
        desc: {
          tr: "Shopify/WooCommerce temasını, 25+ kurulu dönüşüm uygulamasını, pikselleri, trafik ülkelerini ve canlı ürün fiyat merdivenini anında inceleyin.",
          en: "Inspect live themes, 25+ conversion apps, pixels, geo traffic breakdown and /products.json pricing ladders in seconds.",
        },
        href: "/dashboard/xray",
        tag: { tr: "Canlı Tarayıcı", en: "Live X-Ray" },
      },
      {
        icon: "diff",
        title: { tr: "Landers & Huni Değişim Takibi", en: "Landers & Snapshot Diff History" },
        desc: {
          tr: "Advertorial, Listicle, Quiz ve VSL açılış sayfalarındaki başlık, teklif ve fiyat değişimlerini tarihli fark kayıtlarıyla yakalayın.",
          en: "Audit Advertorial, Listicle, Quiz & VSL funnels with timestamped headline, offer and bundle change history.",
        },
        href: "/dashboard/landers",
        tag: { tr: "Huni Farkları", en: "Funnels" },
      },
    ],
  },
  {
    id: "pillar-create",
    number: "02",
    eyebrow: { tr: "KREATİF ÜRETİM & EKİP İŞBİRLİĞİ", en: "CREATIVE PRODUCTION & SWIPE COLLABORATION" },
    title: {
      tr: "Araştırmayı durdurup aynı dakika içinde çekime hazır senaryo ve müşteri dili üretin.",
      en: "Go from winning signal to shoot-ready UGC script and customer voice in minutes.",
    },
    description: {
      tr: "Magic AI Doygunluk & VOC Madenciliği ile ürün fırsatını doğrulayın; Brifing Stüdyosu ve paylaşılabilir panolarla ekibinizi hizalayın.",
      en: "Validate market room with Saturation & VOC Mining, then produce shareable Creative Briefs and Swipe Boards without extra tool costs.",
    },
    image: "/images/landing/feature-3d-brief.png",
    imageAlt: { tr: "AI Kreatif Brifing Stüdyosu 3D sahnesi", en: "AI Creative Brief Studio 3D scene" },
    reverse: true,
    boxes: [
      {
        icon: "clapper",
        title: { tr: "AI Kreatif Brifing Stüdyosu", en: "AI Creative Brief & UGC Studio" },
        desc: {
          tr: "Herhangi bir reklam veya ürün URL'sinden 5 kanca, 6 zaman kodlu sahne, casting notları ve tek tıkla herkese açık /brief/[token] linki üretin.",
          en: "Generate 5 hooks, 6-scene timecoded storyboards, copy angles, Markdown export and zero-login /brief/[token] creator links.",
        },
        href: "/dashboard/briefs",
        tag: { tr: "Yeni Modül", en: "New Studio" },
      },
      {
        icon: "voc",
        title: { tr: "Magic AI: Doygunluk & VOC Madencisi", en: "Magic AI: Saturation & VOC Miner" },
        desc: {
          tr: "0–100 Doygunluk Skoru ile kalabalığı ölçün; ürün yorumlarından gerçek müşteri acı noktalarını ve yüksek dönüşümlü reklam kancalarını çıkarın.",
          en: "Measure niche crowding via 0–100 Saturation Index and extract real customer objections & hooks from live product reviews.",
        },
        href: "/dashboard/magic-ai",
        tag: { tr: "VOC + Skor", en: "VOC + Index" },
      },
      {
        icon: "board",
        title: { tr: "Klasörler & Paylaşılabilir Swipe Boards", en: "Swipe Folders & Public Share Boards" },
        desc: {
          tr: "Renkli klasörlerde reklam ve not biriktirin; müşterilerinize veya video editörlerinize /board/[token] bağlantısıyla ücretsiz gösterin.",
          en: "Organize winning creatives inside color-coded folders with strategist notes and 1-click public /board/[token] viewer URLs.",
        },
        href: "/dashboard/saved-ads",
        tag: { tr: "Ücretsiz Paylaşım", en: "Client Share" },
      },
    ],
  },
  {
    id: "pillar-scale",
    number: "03",
    eyebrow: { tr: "BİRİM EKONOMİ & YAYINA ÇIKIŞ", en: "UNIT ECONOMICS & CAMPAIGN EXECUTION" },
    title: {
      tr: "Kâr matematiğini netleştirin, düşük CPA bantlarını bulun ve Meta Bulk CSV ile çıkın.",
      en: "Lock your unit economics, spot low-CPA bands & ship Meta Bulk CSV blueprints.",
    },
    description: {
      tr: "Bütçe yakmadan önce Başabaş ROAS, Hedef CPA ve 30 günlük nakit akışını simüle edin; AdSeeQ'ya özgü dönüşüm ve reklam hesabı denetimini kullanın.",
      en: "Simulate Break-Even ROAS, Target CPA and 30-day scaling cashflow, backed by AdSeeQ's proprietary CPA Band Finder & Meta Account Auditor.",
    },
    image: "/images/landing/feature-3d-economics.png",
    imageAlt: { tr: "Birim ekonomi ve Ad Launcher 3D sütunları", en: "Unit economics & Ad Launcher 3D columns" },
    boxes: [
      {
        icon: "calc",
        title: { tr: "ROAS, Hedef CPA & 30 Günlük Simülatör", en: "Margin, Break-Even ROAS & Cashflow" },
        desc: {
          tr: "COGS, kargo, komisyon ve iade kesintilerini otomatik hesaplayın; farklı bundle fiyat senaryolarını hesabınıza kaydedip kıyaslayın.",
          en: "Compute exact contribution margin, break-even ROAS, target CPA and 30-day cumulative net profit with saved scenarios.",
        },
        href: "/dashboard/launcher",
        tag: { tr: "Finans Matematiği", en: "Unit Math" },
      },
      {
        icon: "rocket",
        title: { tr: "Ad Launcher Blueprint & Meta Bulk CSV", en: "Campaign Blueprint & Meta Bulk CSV" },
        desc: {
          tr: "CBO/ABO kampanya yapısı, hedef ülke seti, günlük bütçe ve UTM parametreleriyle Meta Ads Manager'a doğrudan yüklenen toplu CSV oluşturun.",
          en: "Build multi-campaign CBO/ABO blueprints with geo sets, budgets and UTMs, then export compliant Meta Ads Manager Bulk CSV.",
        },
        href: "/dashboard/launcher",
        tag: { tr: "Meta CSV", en: "Bulk Launch" },
      },
      {
        icon: "radar",
        title: { tr: "Dönüşüm Bulucu & Meta Hesabım", en: "Conversion Finder & My Meta Audit" },
        desc: {
          tr: "Düşük CPA maliyet bandındaki nişleri keşfedin; kendi Meta reklam hesabınızı bağlayıp durdurulacak veya ölçeklenecek reklam setlerini görün.",
          en: "Spot low-CPA conversion pockets and audit your own Meta Ad Account directly from the unified workspace.",
        },
        href: "/dashboard/conversion-finder",
        tag: { tr: "Özel Avantaj", en: "AdSeeQ Moat" },
      },
    ],
  },
  {
    id: "pillar-ai",
    number: "04",
    eyebrow: { tr: "OTOMASYON, MARKA TAKİBİ & YAPAY ZEKÂ AJANLARI", en: "AUTONOMOUS MONITORING & AI AGENT PLATFORM" },
    title: {
      tr: "Rakipleriniz uyurken Brand Tracker uyarsın; AI ajanlarınız MCP üzerinden doğrudan çalışsın.",
      en: "Monitor competitor brands 24/7 and wire your AI agents into live AdSeeQ telemetry.",
    },
    description: {
      tr: "4 sekmeli Marka Takibi, B2B Durmuş Markalar lead bulucu, 12 araçlı MCP Sunucusu ve TR/EN + 4 para birimli küresel altyapı.",
      en: "Full 4-tab Brand Tracker suite, B2B Stopped Advertisers lead engine, 12-tool MCP Server, REST API v1, and bilingual EN/TR workspace.",
    },
    image: "/images/landing/feature-3d-mcp.png",
    imageAlt: { tr: "3D MCP ve global marka takip hub görseli", en: "3D modular MCP & monitoring hub" },
    dark: true,
    reverse: true,
    boxes: [
      {
        icon: "brand",
        title: { tr: "4 Sekmeli Brand Tracker & Durmuş Markalar", en: "4-Tab Brand Tracker & B2B Stopped Leads" },
        desc: {
          tr: "Klasörlü marka takibi, canlı aktivite takvimi, haftalık liderlik tablosu, Media Mix oranı ve reklamı durmuş markalardan B2B iletişim çıkarımı.",
          en: "Tracked Brands with folders, Activity feed, Leaderboard, Media Mix %, alerts & Stopped Advertisers B2B contact extraction.",
        },
        href: "/dashboard/brand-tracker",
        tag: { tr: "Takip + B2B", en: "Monitor + B2B" },
      },
      {
        icon: "mcp",
        title: { tr: "12 Araçlı MCP Sunucusu & REST API v1", en: "12-Tool MCP Server & REST API v1" },
        desc: {
          tr: "Claude Desktop, Cursor, ChatGPT, Gemini veya n8n'i SHA-256 güvenli adsq_ API anahtarıyla /api/mcp ve /api/v1/* uçlarına bağlayın.",
          en: "Connect Claude, Cursor, ChatGPT, Gemini or n8n to /api/mcp & 6 /api/v1/* endpoints using scoped adsq_ API keys.",
        },
        href: "/dashboard/connect-ai",
        tag: { tr: "Geliştirici & AI", en: "Developers" },
      },
      {
        icon: "calc",
        title: { tr: "TikTok Shop GMV, Trends & Çoklu Para Birimi", en: "TikTok Shop GMV, Trends & Multi-Currency" },
        desc: {
          tr: "Kategoriler, mağazalar ve creator sıralamasıyla TikTok Shop analizi; üstel trend grafikleri ve EUR/USD/GBP/TRY destekli TR/EN arayüz.",
          en: "5-view TikTok Shop GMV explorer, exploding trend curves, Cmd/Ctrl+K command search, dark theme & EUR/USD/GBP/TRY localization.",
        },
        href: "/dashboard/tiktok-shop",
        tag: { tr: "Global UX", en: "Global UX" },
      },
    ],
  },
];

export const PLAN_SNAPSHOT: {
  code: string;
  name: string;
  monthlyEur: string;
  yearlyEur: string;
  featured?: boolean;
  highlight: Bilingual;
}[] = [
  {
    code: "FREE",
    name: "Free",
    monthlyEur: "€0",
    yearlyEur: "€0",
    highlight: {
      tr: "Reklam keşfi önizleme, 3 canlı X-Ray / gün, 2 AI Brifing & hesaplayıcılar",
      en: "Ad preview, 3 Live X-Ray scans/day, 2 AI Briefs & ROI calculators",
    },
  },
  {
    code: "BASIC",
    name: "Basic",
    monthlyEur: "€49",
    yearlyEur: "€29",
    highlight: {
      tr: "200 reklam/gün, Landers, 50 canlı X-Ray/ay, 25 AI Brifing & 500 API/MCP kredisi",
      en: "200 ads/day, Landers, 50 X-Ray/mo, 25 AI Briefs & 500 MCP/API credits",
    },
  },
  {
    code: "STANDARD",
    name: "Standard",
    monthlyEur: "€79",
    yearlyEur: "€47",
    featured: true,
    highlight: {
      tr: "Sınırsız reklam & Swipe Board, 250 X-Ray/ay, 100 Brifing, Ad Launcher & 2.500 MCP kredisi",
      en: "Unlimited ads & Boards, 250 X-Ray/mo, 100 Briefs, Launcher & 2,500 MCP credits",
    },
  },
  {
    code: "PREMIUM",
    name: "Premium",
    monthlyEur: "€149",
    yearlyEur: "€89",
    highlight: {
      tr: "Sınırsız X-Ray, Sınırsız AI Brifing & Landers, tam Brand Tracker & 10.000 API/MCP kredisi",
      en: "Unlimited X-Ray, Unlimited AI Briefs & Landers, priority speed & 10,000 MCP credits",
    },
  },
];

export const LANDING_FAQS: { q: Bilingual; a: Bilingual }[] = [
  {
    q: {
      tr: "AdSeeQ Global v2.0 diğer reklam casusu araçlarından neleri farklı yapar?",
      en: "How does AdSeeQ Global v2.0 differ from traditional ad spy tools?",
    },
    a: {
      tr: "AdSeeQ yalnızca geçmiş reklamları listelemez: canlı Mağaza X-Ray ile rakip sitenin tema ve 25+ uygulamasını anında çözer, Landers ile teklif değişimlerini yakalar, VOC yorum madenciliği ve AI Brifing Stüdyosu ile çekime hazır 6 sahneli senaryo üretir ve kâr matematiğini Meta Bulk CSV çıktısına bağlar.",
      en: "AdSeeQ goes beyond static ad feeds: it inspects live competitor stores via Storefront X-Ray, tracks Landers headline/offer diffs, mines customer reviews via VOC + Saturation Index, turns winners into 6-scene UGC briefs, and exports break-even validated Meta Bulk CSV plans.",
    },
  },
  {
    q: {
      tr: "Claude, ChatGPT veya Cursor ajanımı AdSeeQ'ya nasıl bağlarım?",
      en: "How do I connect Claude, ChatGPT, or Cursor to AdSeeQ?",
    },
    a: {
      tr: "Hesabım → API Anahtarları bölümünden 'adsq_' önekli kişisel anahtarınızı oluşturup paneldeki Connect AI sayfasından hazır MCP JSON konfigürasyonunu kopyalayın. Ajanınız /api/mcp (12 araç) ve /api/v1/* (6 REST uç) üzerinden canlı veri sorgulayabilir.",
      en: "Generate an adsq_ API key in Account Settings and paste the pre-built MCP snippet from /dashboard/connect-ai into Claude Desktop, Cursor, ChatGPT or n8n to call 12 MCP tools and 6 REST endpoints live.",
    },
  },
  {
    q: {
      tr: "Ücretsiz planda ekip panosu (/board) ve AI Brifing (/brief) linki test edilebilir mi?",
      en: "Can I test Storefront X-Ray, Brief Studio and Swipe Boards on the Free plan?",
    },
    a: {
      tr: "Evet. Kredi kartı gerekmeden ücretsiz hesap açarak günlük 3 Canlı X-Ray taraması, 2 AI Kreatif Brifing, 1 herkese açık Swipe Board (/board/[token]), tüm kâr/ROAS hesaplayıcıları ve reklam araması önizlemesini doğrudan deneyebilirsiniz.",
      en: "Yes. Create a free workspace without a card to test 3 Live Storefront X-Ray scans/day, 2 AI Creative Briefs, 1 shareable Swipe Board (/board/[token]), unit-economics calculators and ad discovery preview.",
    },
  },
  {
    q: {
      tr: "Veritabanı dışındaki bir Shopify veya e-ticaret mağazasını canlı tarayabilir miyim?",
      en: "Can I inspect a brand or store that isn't pre-indexed in the database yet?",
    },
    a: {
      tr: "Evet. Canlı Mağaza X-Ray (/dashboard/xray), Landers Tarayıcı ve Mağaza Takibi SSRF korumalı anlık HTTP çözümüyle herkese açık tüm Shopify/WooCommerce alan adlarını o anda analiz edip hesabınıza kaydeder.",
      en: "Yes. Both Storefront X-Ray (/dashboard/xray), Landers Scanner and Store Tracker inspect any public storefront domain live using SSRF-hardened resolution and let you track it immediately.",
    },
  },
];
