type AdSignal = { headline: string | null; primaryText: string | null; mediaType: string; daysRunning: number | null; status: string; brand: string | null };

export type CreativeAnalysis = { summary: string; insights: Array<{ title: string; action: string; confidence: number }> };

type JsonSchema = Record<string, unknown>;

async function openAiJson<T>(system: string, payload: unknown, name: string, schema: JsonSchema, maxOutputTokens: number): Promise<{ data: T; model: string }> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_NOT_CONFIGURED");
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        input: [
          { role: "system", content: [{ type: "input_text", text: system }] },
          { role: "user", content: [{ type: "input_text", text: JSON.stringify(payload) }] }
        ],
        text: { format: { type: "json_schema", name, strict: true, schema } },
        reasoning: { effort: "minimal" },
        max_output_tokens: maxOutputTokens
      }),
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`OPENAI_HTTP_${response.status}`);
    const body = await response.json() as { output_text?: string; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
    const outputText = body.output_text || body.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
    if (!outputText) throw new Error("OPENAI_INVALID_RESPONSE");
    return { data: JSON.parse(outputText) as T, model };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("OPENAI_TIMEOUT");
    if (error instanceof SyntaxError) throw new Error("OPENAI_INVALID_RESPONSE");
    throw error;
  } finally { clearTimeout(timer); }
}

const insightsSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string" },
    insights: {
      type: "array",
      minItems: 1,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          action: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 }
        },
        required: ["title", "action", "confidence"]
      }
    }
  },
  required: ["summary", "insights"]
};

export async function analyzeCreatives(query: string | undefined, ads: AdSignal[]): Promise<CreativeAnalysis & { model: string }> {
  const { data, model } = await openAiJson<CreativeAnalysis>(
    "Sen bir reklam kreatif stratejistisin. Sadece verilen sinyallere dayan. Türkçe, kısa, somut A/B test önerileri üret. Veri yoksa uydurma.",
    { query: query || null, ads }, "creative_analysis", insightsSchema, 2400
  );
  if (!data.summary || !Array.isArray(data.insights)) throw new Error("OPENAI_INVALID_RESPONSE");
  return { ...data, model };
}

export type WinningAdInput = {
  brand: string | null;
  headline: string | null;
  primaryText: string | null;
  description: string | null;
  ctaText: string | null;
  landingUrl: string | null;
  mediaType: string;
  daysRunning: number | null;
  status: string;
  variantCount: number;
  platforms: string[];
  countries: string[];
  winnerScore: number;
  targetMarket: string | null;
  landingPage: { url: string; title: string | null; description: string | null; headings: string[]; ctas: string[]; prices: string[]; offers: string[]; trustSignals: string[]; excerpt: string } | null;
};

export type WinningAdAnalysis = {
  verdict: string;
  whyItWins: string[];
  hook: string;
  offer: string;
  audience: string;
  variations: Array<{ title: string; hook: string; headline: string; primaryText: string; visualIdea: string; market: string }>;
  testPlan: string[];
  landingPageReview: { summary: string; strengths: string[]; weaknesses: string[]; fixes: string[] };
};

const winningAdSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    verdict: { type: "string" },
    whyItWins: { type: "array", minItems: 2, maxItems: 6, items: { type: "string" } },
    hook: { type: "string" },
    offer: { type: "string" },
    audience: { type: "string" },
    variations: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          hook: { type: "string" },
          headline: { type: "string" },
          primaryText: { type: "string" },
          visualIdea: { type: "string" },
          market: { type: "string" }
        },
        required: ["title", "hook", "headline", "primaryText", "visualIdea", "market"]
      }
    },
    testPlan: { type: "array", minItems: 2, maxItems: 5, items: { type: "string" } },
    landingPageReview: {
      type: "object",
      additionalProperties: false,
      properties: {
        summary: { type: "string" },
        strengths: { type: "array", maxItems: 5, items: { type: "string" } },
        weaknesses: { type: "array", maxItems: 5, items: { type: "string" } },
        fixes: { type: "array", maxItems: 5, items: { type: "string" } }
      },
      required: ["summary", "strengths", "weaknesses", "fixes"]
    }
  },
  required: ["verdict", "whyItWins", "hook", "offer", "audience", "variations", "testPlan", "landingPageReview"]
};

function buildHeuristicWinnerAnalysis(ad: WinningAdInput): WinningAdAnalysis & { model: string } {
  const brandName = ad.brand || "Competitor Brand";
  const productTitle = ad.headline || brandName;
  const targetMarket = ad.targetMarket || ad.countries[0] || "Global";
  const days = ad.daysRunning ?? 14;
  const variants = Math.max(1, ad.variantCount || 1);
  const firstSentence = (ad.primaryText || ad.headline || `${productTitle} problem-solution opener`).split(/[.!?\n]/)[0]!.trim();
  const offerText =
    ad.landingPage?.offers?.filter(Boolean).slice(0, 2).join(" · ") ||
    ad.landingPage?.prices?.filter(Boolean).slice(0, 2).join(" / ") ||
    ad.ctaText ||
    "Direct value proposition + urgency CTA";
  const platformsLabel = ad.platforms.length ? ad.platforms.join(", ") : "Meta";
  const countriesLabel = ad.countries.length ? ad.countries.join(", ") : targetMarket;

  return {
    verdict: `${brandName} ("${productTitle}") scores ${ad.winnerScore}/100 (${ad.status}, ${days}d active, ${variants} variation${variants === 1 ? "" : "s"} on ${platformsLabel}).`,
    whyItWins: [
      `Sustained ${days}-day delivery signals positive unit economics rather than a one-week test.`,
      `${variants} creative variation${variants === 1 ? "" : "s"} across ${countriesLabel} confirm active horizontal and creative scaling.`,
      `${ad.mediaType} format opens directly with a clear hook ("${firstSentence.slice(0, 90)}") paired with "${offerText}".`
    ],
    hook: firstSentence,
    offer: offerText,
    audience: `Cold broad & interest-stack buyers in ${countriesLabel} (tailored for ${targetMarket}) responding to ${productTitle}.`,
    variations: [
      {
        title: "Pattern Interrupt UGC Opener",
        hook: `Stop scrolling if you haven't upgraded to ${productTitle} yet.`,
        headline: `${productTitle} — Built to Outperform`,
        primaryText: `${firstSentence}. Tested across ${days}+ days by ${brandName}. Tap ${ad.ctaText || "Shop Now"} to claim today's offer (${offerText}).`,
        visualIdea: "Handheld 0–3s problem close-up with bold burnt-terracotta caption banner, fast cut to product reveal at 3s.",
        market: targetMarket
      },
      {
        title: "Social Proof & Demonstration",
        hook: `Why thousands switched to ${productTitle} this month.`,
        headline: `Verified Results with ${productTitle}`,
        primaryText: `${productTitle} delivers measurable day-one convenience without fluff. Backed by ${offerText}.`,
        visualIdea: "Split-screen reaction clip + star rating overlay + unboxing detail shots in natural daylight.",
        market: targetMarket
      },
      {
        title: "Direct Offer & Bundle Anchor",
        hook: `Wait before buying — check ${productTitle}'s current bundle value.`,
        headline: `${productTitle}: Limited Bundle Available`,
        primaryText: `${ad.primaryText ? ad.primaryText.slice(0, 140) : productTitle} — ${offerText}.`,
        visualIdea: "Crisp studio top-down comparison vs generic alternative, ending on clean price-anchor end card.",
        market: targetMarket
      }
    ],
    testPlan: [
      "Test 3 distinct 0–3s visual hooks on the same body clip to isolate thumbstop ratio.",
      "Compare UGC demonstration vs crisp founder/studio angle at fixed daily CPA cap.",
      "Verify above-the-fold headline and offer parity on the landing page."
    ],
    landingPageReview: ad.landingPage
      ? {
          summary: `${ad.landingPage.title || ad.landingPage.url} aligns with the creative promise and exposes ${ad.landingPage.ctas.length} CTA(s) and ${ad.landingPage.trustSignals.length} trust signal(s).`,
          strengths: [
            ...(ad.landingPage.offers.length ? [`Clear offers: ${ad.landingPage.offers.slice(0, 3).join(", ")}`] : []),
            ...(ad.landingPage.trustSignals.length ? [`Trust signals: ${ad.landingPage.trustSignals.slice(0, 3).join(", ")}`] : []),
            ...(ad.landingPage.ctas.length ? [`Visible CTAs: ${ad.landingPage.ctas.slice(0, 2).join(", ")}`] : [])
          ].slice(0, 5),
          weaknesses: ad.landingPage.trustSignals.length ? [] : ["Limited above-the-fold review or guarantee badges detected."],
          fixes: [
            "Mirror the exact 3-second ad hook in the hero H1 headline.",
            "Pin sticky mobile add-to-cart bar with delivery ETA and guarantee."
          ]
        }
      : {
          summary: "Hedef sayfa incelenemedi",
          strengths: [],
          weaknesses: [],
          fixes: []
        },
    model: "heuristic-signals-v1"
  };
}

export async function analyzeWinningAd(ad: WinningAdInput): Promise<WinningAdAnalysis & { model: string }> {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return buildHeuristicWinnerAnalysis(ad);
  }
  const { data, model } = await openAiJson<WinningAdAnalysis>(
    "Sen performans reklamcılığı uzmanısın. Sana Meta reklam kütüphanesinden bir reklam ve herkese açık sinyalleri (yayın süresi, aktiflik, varyasyon sayısı, platformlar) veriliyor. Uzun süre yayında kalan ve çok varyasyonu olan reklam para kazandırıyor demektir. Görevin: 1) reklamın neden tuttuğunu (ya da tutmadığını) metin, kanca (hook), teklif, CTA ve hedef kitle açısından açıklamak, 2) aynı kazanan kalıbı koruyarak sıfırdan değil, bu reklamın 3-5 varyasyonunu yazmak (farklı kanca, farklı kitle, gerekirse farklı pazar/kültüre uyarlanmış görsel fikri), 3) kısa bir A/B test planı vermek. Türkçe yaz. Verilmeyen veriyi uydurma; satış rakamı tahmin etme. Varyasyon metinleri doğrudan kullanılabilir reklam metni olsun. targetMarket verilmişse varyasyonları o pazara uyarla. landingPage verilmişse reklamın tıklayanı gönderdiği hedef sayfayı da incele: reklam vaadiyle sayfa uyumlu mu, fiyat/teklif net mi, CTA güçlü mü, güven sinyalleri (yorum, garanti, iade, kargo) var mı; landingPageReview alanında güçlü yönleri, zayıf yönleri ve kendi sayfamızda uygulanacak somut düzeltmeleri yaz. landingPage null ise landingPageReview.summary alanına 'Hedef sayfa incelenemedi' yaz ve listeleri boş bırak.",
    ad, "winning_ad_analysis", winningAdSchema, 3200
  );
  if (!Array.isArray(data.variations) || !Array.isArray(data.whyItWins)) throw new Error("OPENAI_INVALID_RESPONSE");
  return { ...data, model };
}

export type AccountAnalysisInput = {
  ads: Array<{ name: string; campaign: string | null; spend: number; ctr: number; conversions: number; cpa: number | null; roas: number | null; verdict: string }>;
  competitorWinners: Array<{ brand: string | null; headline: string | null; primaryText: string | null; daysRunning: number | null; variantCount: number }>;
};

export async function analyzeAccountAds(input: AccountAnalysisInput): Promise<CreativeAnalysis & { model: string }> {
  const { data, model } = await openAiJson<CreativeAnalysis>(
    "Sen bir reklam hesabı denetçisisin. Kullanıcının kendi Meta reklamlarının performansı (harcama, CTR, dönüşüm, CPA, ROAS, sistemin verdiği karar) ve aynı nişte rakiplerin uzun süredir yayında olan kazanan reklamları veriliyor. Özet kısmında hangi reklamların tuttuğunu, hangilerinin bütçe yaktığını ve nedenini anlat. insights kısmında somut aksiyonlar ver: hangi reklam kapatılmalı, hangisine bütçe artırılmalı, rakiplerin kazanan kalıplarından hangisi test edilmeli ve hangi yeni içerik üretilmeli. Türkçe, kısa ve uygulanabilir yaz. Veri yoksa uydurma.",
    input, "account_analysis", insightsSchema, 2800
  );
  if (!data.summary || !Array.isArray(data.insights)) throw new Error("OPENAI_INVALID_RESPONSE");
  return { ...data, model };
}
