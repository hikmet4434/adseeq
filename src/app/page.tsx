import Script from "next/script";
import { TourVideoSection } from "@/components/tour-video-section";
import { HomeShowcase } from "@/components/home-showcase";
import { homeStructuredData } from "@/lib/seo";

export default function HomePage() {
  const jsonLd = typeof homeStructuredData === "function" ? (homeStructuredData as () => unknown)() : homeStructuredData;

  return (
    <>
      <Script
        src="/site-visit-preference.js"
        strategy="afterInteractive"
        data-site-origin="https://adseeq.com"
        data-public-paths="/"
        data-context="server"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeShowcase tourSection={<TourVideoSection />} />
    </>
  );
}
