import { callStructuredAi } from "@/lib/ai-provider";
import { fetchPublicPage, summarizeLandingPage } from "@/lib/web-page";

export type VocReport = {
  url: string;
  productTitle: string | null;
  painPoints: string[];
  desires: string[];
  objections: string[];
  customerPhrases: string[];
  recommendedHooks: string[];
  source: "ai" | "extracted";
};

const VOC_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    painPoints: { type: "array", minItems: 2, maxItems: 6, items: { type: "string" } },
    desires: { type: "array", minItems: 2, maxItems: 6, items: { type: "string" } },
    objections: { type: "array", minItems: 2, maxItems: 5, items: { type: "string" } },
    customerPhrases: { type: "array", minItems: 2, maxItems: 6, items: { type: "string" } },
    recommendedHooks: { type: "array", minItems: 3, maxItems: 5, items: { type: "string" } }
  },
  required: ["painPoints", "desires", "objections", "customerPhrases", "recommendedHooks"]
};

export async function mineProductVoc(rawUrl: string, language: "en" | "tr" = "en"): Promise<VocReport> {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const page = await fetchPublicPage(normalized);
  const summary = summarizeLandingPage(page);

  const ai = await callStructuredAi<Omit<VocReport, "url" | "productTitle" | "source">>({
    system: language === "tr"
      ? "Sen bir Voice-of-Customer (VOC) ve dönüşüm araştırmacısısın. Verilen ürün sayfası metninden müşterilerin acı noktalarını, arzularını, satın alma itirazlarını, müşteri dilindeki ifadeleri ve test edilebilir 4 reklam kancasını Türkçe çıkar. Uydurma istatistik ekleme."
      : "You are a Voice-of-Customer conversion researcher. Extract pain points, core desires, purchase objections, exact customer phrasing signals, and 4 ad hooks grounded strictly in the provided product page content.",
    payload: {
      url: summary.url,
      title: summary.title,
      headings: summary.headings,
      offers: summary.offers,
      trustSignals: summary.trustSignals,
      excerpt: summary.excerpt
    },
    schemaName: "voc_mining_report",
    schema: VOC_SCHEMA,
    maxTokens: 1800
  });

  if (ai?.data && Array.isArray(ai.data.painPoints)) {
    return {
      url: summary.url,
      productTitle: summary.title,
      ...ai.data,
      source: "ai"
    };
  }

  const titleLabel = summary.title || new URL(summary.url).hostname;
  const sentences = page.text
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 160);
  const customerPhrases = sentences.slice(0, 5);

  if (language === "tr") {
    return {
      url: summary.url,
      productTitle: summary.title,
      painPoints: [
        summary.headings[0] ? `"${summary.headings[0]}" başlığında vurgulanan günlük problem` : "Mevcut çözümlerin yavaş veya zahmetli kalması",
        "Fiyat/performans belirsizliği ve hızlı sonuç beklentisi"
      ],
      desires: [
        ...summary.offers.map((o) => `Teklif beklentisi: ${o}`),
        "Zahmetsiz kullanım ve garantili ilk hafta sonucu"
      ].slice(0, 4),
      objections: [
        summary.trustSignals.length ? `Güven kanıtı aranıyor (${summary.trustSignals.slice(0, 2).join(", ")})` : "Sosyal kanıt ve yorum eksikliği",
        "Kargo hızı ve koşulsuz iade netliği"
      ],
      customerPhrases: customerPhrases.length ? customerPhrases : [titleLabel],
      recommendedHooks: [
        `${titleLabel} ile ilk günden farkı görenlerin ortak noktası ne?`,
        `${summary.offers[0] || "Risksiz deneme"} avantajıyla neden herkes buna geçiyor?`,
        "Satın almadan önce bilmeniz gereken 3 kritik detay"
      ],
      source: "extracted"
    };
  }

  return {
    url: summary.url,
    productTitle: summary.title,
    painPoints: [
      summary.headings[0] ? `Core problem addressed in headline: "${summary.headings[0]}"` : "Frustration with slow or overpriced legacy alternatives",
      "Skepticism around real-world results before checkout"
    ],
    desires: [
      ...summary.offers.map((o) => `Strong offer driver: ${o}`),
      "Fast visible outcome with minimal daily friction"
    ].slice(0, 4),
    objections: [
      summary.trustSignals.length ? `Relies on proof signals (${summary.trustSignals.slice(0, 2).join(", ")})` : "Needs clearer social proof & warranty",
      "Delivery speed and return policy clarity"
    ],
    customerPhrases: customerPhrases.length ? customerPhrases : [titleLabel],
    recommendedHooks: [
      `Why buyers are switching to ${titleLabel} after seeing these results`,
      `${summary.offers[0] || "Risk-free guarantee"}: what happened after 7 days of testing`,
      "3 things to check before ordering this online"
    ],
    source: "extracted"
  };
}
