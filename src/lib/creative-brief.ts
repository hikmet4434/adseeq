import { callStructuredAi } from "@/lib/ai-provider";

export type HookVariation = { type: string; text: string };
export type StoryboardScene = { time: string; scene: string; visual: string; voiceover: string };
export type CopyAngle = { angle: string; headline: string; primaryText: string };

export type GeneratedBriefPayload = {
  title: string;
  objective: string;
  hookVariations: HookVariation[];
  storyboard: StoryboardScene[];
  copyAngles: CopyAngle[];
  castingChecklist: string[];
  source: "ai" | "framework";
  model?: string;
};

const BRIEF_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    objective: { type: "string" },
    hookVariations: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: { type: { type: "string" }, text: { type: "string" } },
        required: ["type", "text"]
      }
    },
    storyboard: {
      type: "array",
      minItems: 5,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          time: { type: "string" },
          scene: { type: "string" },
          visual: { type: "string" },
          voiceover: { type: "string" }
        },
        required: ["time", "scene", "visual", "voiceover"]
      }
    },
    copyAngles: {
      type: "array",
      minItems: 3,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          angle: { type: "string" },
          headline: { type: "string" },
          primaryText: { type: "string" }
        },
        required: ["angle", "headline", "primaryText"]
      }
    },
    castingChecklist: { type: "array", minItems: 3, maxItems: 6, items: { type: "string" } }
  },
  required: ["title", "objective", "hookVariations", "storyboard", "copyAngles", "castingChecklist"]
};

export async function generateCreativeBrief(input: {
  title?: string;
  brandName?: string | null;
  productUrl?: string | null;
  headline?: string | null;
  primaryText?: string | null;
  format?: string;
  targetMarket?: string;
  language?: "en" | "tr";
  vocSummary?: string | null;
}): Promise<GeneratedBriefPayload> {
  const lang = input.language === "tr" ? "tr" : "en";
  const subject = input.title || input.headline || input.brandName || (lang === "tr" ? "Kazanan Ürün" : "Winning Product");
  const brand = input.brandName || "Brand";
  const market = input.targetMarket || (lang === "tr" ? "TR" : "US");
  const format = input.format || "UGC_VIDEO";

  const ai = await callStructuredAi<Omit<GeneratedBriefPayload, "source" | "model">>({
    system: lang === "tr"
      ? "Sen kıdemli bir performans kreatif direktörüsün. Verilen ürün, marka ve reklam bilgisinden editör ve UGC içerik üreticisine doğrudan verilebilecek Türkçe kreatif brifing üret. 5 kanca, 6 zaman kodlu sahne (storyboard), 3 reklam metni açısı ve çekim kontrol listesi oluştur."
      : "You are a senior performance creative strategist. Generate a production-ready English Creative Brief from the provided ad/product context with 5 scroll-stopping hooks, a 6-scene timecoded storyboard, 3 copy angles, and a creator/editor shooting checklist.",
    payload: { subject, brand, productUrl: input.productUrl, headline: input.headline, primaryText: input.primaryText, format, market, vocSummary: input.vocSummary },
    schemaName: "creative_brief",
    schema: BRIEF_SCHEMA,
    maxTokens: 2800
  });

  if (ai?.data && Array.isArray(ai.data.hookVariations) && Array.isArray(ai.data.storyboard)) {
    return { ...ai.data, source: "ai", model: `${ai.provider}:${ai.model}` };
  }

  if (lang === "tr") {
    return {
      title: `${subject} — ${format === "STATIC" ? "Statik Kreatif" : "30sn UGC"} Brifingi`,
      objective: `${market} pazarında soğuk kitlede ilk 3 saniye tutma oranını artırarak CPA maliyetini düşürmek.`,
      hookVariations: [
        { type: "Dikkat Dağıtıcı", text: `Hâlâ eski yöntemle ${subject} arıyorsan bu 15 saniyeyi izle.` },
        { type: "Problem / Acı", text: `Gün sonunda en çok canını sıkan o sorunu 3 günde nasıl çözdüm?` },
        { type: "Sosyal Kanıt", text: `${market} pazarında bu hafta herkesin konuştuğu ${subject} gerçekten işe yarıyor mu?` },
        { type: "Merak / Karşılaştırma", text: `Pahalı alternatiflere servet ödemeden önce ${brand} farkını gör.` },
        { type: "Teklif Odaklı", text: `Bugüne özel paket fırsatı bitmeden ${subject} deneyimim.` }
      ],
      storyboard: [
        { time: "0-3s", scene: "Kanca & Problem Anı", visual: "Elde çekim yakın plan, kalın sarı/beyaz alt yazı", voiceover: `Bunu denemeden önce ${subject} konusunda hep aynı hatayı yapıyordum.` },
        { time: "3-8s", scene: "Kutu Açılışı & İlk İzlenim", visual: "Hızlı 0.5sn kesmeler, dokuyu ve kaliteyi göster", voiceover: `Ta ki ${brand} ürününü masaya koyana kadar — fark ilk saniyede belli.` },
        { time: "8-16s", scene: "Canlı Kullanım Demosu", visual: "Öncesi / Sonrası bölünmüş ekran kanıtı", voiceover: "Kurulumu saniyeler sürüyor ve sonucu doğrudan gözünle görüyorsun." },
        { time: "16-22s", scene: "İtiraz Kırma & Güven", visual: "Müşteri yorumu ekran görüntüsü + garanti rozeti", voiceover: "Binlerce yorumda en çok övülen kısım dayanıklılık ve hızlı teslimat." },
        { time: "22-27s", scene: "Değer Yığını & Teklif", visual: "Paket içeriği + indirim etiketi", voiceover: "Şimdi sepete ekleyenlere kargo ve garanti avantajı hazır." },
        { time: "27-30s", scene: "Net Harekete Geçirici Mesaj", visual: "Ürün elde + ok işareti buton yönlendirmesi", voiceover: "Stoklar tükenmeden aşağıdaki bağlantıdan hemen incele." }
      ],
      copyAngles: [
        { angle: "Problem → Çözüm", headline: `${subject} ile Günlük Rutinini Değiştir`, primaryText: `${input.primaryText ? input.primaryText.slice(0, 140) + " — " : ""}Şimdi dene, risksiz garanti ve hızlı teslimatla farkı gör.` },
        { angle: "Sosyal Kanıt", headline: `Binlerce Kullanıcının Favorisi: ${subject}`, primaryText: "Neden bu kadar hızlı tükendiğini ilk kullanımda anlayacaksın. Bugüne özel teklifi kaçırma." },
        { angle: "Fiyat / Değer", headline: `Aynı Kalite, Daha Akıllı Seçim`, primaryText: `${brand} kalitesini karmaşasız deneyimle. Hemen sipariş ver.` }
      ],
      castingChecklist: [
        "Doğal gün ışığında, dikey 9:16 (1080x1920) ve 4:5 kırpılabilir kadrajda çek.",
        "İlk 2 saniyede yüz ifadesi veya ürün hareketi mutlaka olsun (statik giriş yok).",
        "Her sahnede okunaklı büyük alt yazı ve temiz arka plan sesi sağla.",
        "Final CTA karesi için 2 farklı paket/indirim varyasyonu kaydet."
      ],
      source: "framework"
    };
  }

  return {
    title: `${subject} — ${format === "STATIC" ? "Static Concept" : "30s UGC"} Creative Brief`,
    objective: `Improve 3-second thumbstop ratio and lower acquisition CPA in ${market} cold prospecting.`,
    hookVariations: [
      { type: "Pattern Interrupt", text: `Stop scrolling if you're still struggling with ${subject} the old way.` },
      { type: "Pain Agitation", text: `Nobody talks about why most alternatives fail after week one — watch this.` },
      { type: "Social Proof", text: `Why thousands of ${market} shoppers switched to ${brand} this month.` },
      { type: "Value Comparison", text: `I tested ${subject} against a 3x more expensive option so you don't have to.` },
      { type: "Direct Offer", text: `Wait until you see what comes inside the ${brand} bundle today.` }
    ],
    storyboard: [
      { time: "0-3s", scene: "Thumbstop Hook", visual: "Tight handheld POV shot with bold dynamic captions", voiceover: `I wish I found ${subject} six months earlier — here's why.` },
      { time: "3-8s", scene: "Fast Unboxing & Texture", visual: "3 rapid 0.6s B-roll cuts highlighting build quality", voiceover: `Look at how clean the ${brand} setup is straight out of the box.` },
      { time: "8-16s", scene: "Live Product Demonstration", visual: "Split-screen Before vs After proof in real environment", voiceover: "It takes under 30 seconds and solves the exact bottleneck immediately." },
      { time: "16-22s", scene: "Objection Handling & Proof", visual: "Overlay verified 5-star review badges + guarantee stamp", voiceover: "Backed by thousands of verified reviews and a risk-free trial guarantee." },
      { time: "22-27s", scene: "Bundle & Offer Stack", visual: "Clean flat-lay showing bonus gift & percentage savings", voiceover: "Right now you get bundle savings plus fast tracked shipping." },
      { time: "27-30s", scene: "Clear CTA", visual: "Creator pointing down toward Shop Now button", voiceover: "Tap below before today's inventory batch sells out." }
    ],
    copyAngles: [
      { angle: "Problem -> Solution", headline: `Upgrade Your Routine with ${subject}`, primaryText: `${input.primaryText ? input.primaryText.slice(0, 140) + " — " : ""}Built for daily performance with a risk-free guarantee.` },
      { angle: "Social Proof", headline: `Rated 4.8★ by Thousands of Buyers`, primaryText: `See why ${brand} keeps selling out. Fast shipping and hassle-free returns.` },
      { angle: "Smart Alternative", headline: `Skip the Markup. Keep the Results.`, primaryText: `Everything you expect from ${subject} without the inflated retail price tag.` }
    ],
    castingChecklist: [
      "Shoot in crisp natural daylight at 9:16 (1080x1920) keeping top/bottom safe zones clear.",
      "Deliver first visual motion within 0.4s — record 3 alternative hook readings.",
      "Capture close-up B-roll of packaging, texture, and real-world use.",
      "Export clean raw version alongside burned-in caption cut for rapid Meta testing."
    ],
    source: "framework"
  };
}

export function briefToMarkdown(brief: {
  title: string;
  brandName?: string | null;
  productUrl?: string | null;
  format: string;
  targetMarket?: string | null;
  objective?: string | null;
  hookVariations: HookVariation[];
  storyboard: StoryboardScene[];
  copyAngles: CopyAngle[];
}): string {
  const lines = [
    `# ${brief.title}`,
    "",
    `- **Brand:** ${brief.brandName || "—"}`,
    `- **Format:** ${brief.format}`,
    `- **Market:** ${brief.targetMarket || "Global"}`,
    brief.productUrl ? `- **Product URL:** ${brief.productUrl}` : "",
    brief.objective ? `- **Objective:** ${brief.objective}` : "",
    "",
    "## Hook Variations",
    ...brief.hookVariations.map((h, i) => `${i + 1}. **[${h.type}]** ${h.text}`),
    "",
    "## Timecoded Storyboard",
    "| Time | Scene | Visual Direction | Voiceover / Script |",
    "| --- | --- | --- | --- |",
    ...brief.storyboard.map((s) => `| ${s.time} | ${s.scene} | ${s.visual} | ${s.voiceover} |`),
    "",
    "## Ad Copy Angles",
    ...brief.copyAngles.flatMap((c) => [`### ${c.angle}`, `**Headline:** ${c.headline}`, "", c.primaryText, ""])
  ].filter(Boolean);
  return lines.join("\n");
}
