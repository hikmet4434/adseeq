export const SITE_URL = "https://adseeq.com";

export const SITE_NAME = "AdSeeQ";

export const SITE_DESCRIPTION =
  "5 platformlu reklam kütüphanesi, canlı Mağaza X-Ray tarayıcı, Landers huni değişim takibi, AI Kreatif Brifing Stüdyosu, kâr/ROAS simülatörü ve 12 araçlı MCP sunucusu tek platformda.";

export const homeFaq = [
  {
    question: "AdSeeQ nedir?",
    answer:
      "AdSeeQ; Meta, TikTok, Pinterest ve Google reklamlarını, TikTok Shop ürünlerini, canlı Mağaza X-Ray yığın analizini, Landers teklif farklarını, AI Kreatif Brifing Stüdyosunu ve 12 araçlı MCP ajan entegrasyonunu tek panelde birleştiren küresel reklam ve e-ticaret istihbaratı platformudur."
  },
  {
    question: "Canlı Mağaza X-Ray ve Landers modülleri ne yapar?",
    answer:
      "Canlı Mağaza X-Ray herhangi bir Shopify veya WooCommerce adresinin kullandığı tema, 25+ dönüşüm uygulaması, takip pikselleri ve ürün fiyat merdivenini anlık olarak çözer; Landers ise Advertorial, Listicle, Quiz ve VSL açılış sayfalarındaki başlık ve teklif değişikliklerini izler."
  },
  {
    question: "AI Kreatif Brifing Stüdyosu ve VOC madenciliği nasıl çalışır?",
    answer:
      "Magic AI ürün doygunluğu (0–100) ile müşteri yorumlarından itiraz ve satın alma kancalarını çıkarır; Kreatif Brifing Stüdyosu ise herhangi bir kazanan reklamdan 5 kanca, 6 sahneli zaman kodlu UGC senaryosu ve paylaşılabilir /brief/[token] linki üretir."
  },
  {
    question: "AdSeeQ ücretsiz kullanılabilir mi?",
    answer:
      "Evet. Kredi kartı gerekmeden ücretsiz çalışma alanı açarak günlük 3 Canlı Mağaza X-Ray taraması, 2 AI Kreatif Brifing, 1 herkese açık Swipe Board (/board/[token]), tüm kâr/ROAS hesaplayıcıları ve reklam araması önizlemesini deneyebilirsiniz."
  }
] as const;

export const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "tr-TR",
      publisher: { "@id": `${SITE_URL}/#organization` }
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Advertising & Ecommerce Intelligence",
      operatingSystem: "Web",
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: ["tr-TR", "en-US"],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
        description: "Canlı X-Ray, AI Brifing, ROAS hesaplayıcıları ve reklam araması içeren ücretsiz plan"
      },
      publisher: { "@id": `${SITE_URL}/#organization` }
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: homeFaq.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: {
          "@type": "Answer",
          text: answer
        }
      }))
    }
  ]
};

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
