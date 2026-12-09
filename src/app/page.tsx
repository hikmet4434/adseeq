import Script from "next/script";
import { headers } from "next/headers";
import { supportHeader, supportSnippet } from "@/lib/public-voice-support";
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { TourVideoSection } from "@/components/tour-video-section";
import { HomeShowcase } from "@/components/home-showcase";
import { homeStructuredData, serializeJsonLd } from "@/lib/seo";

const fontDisplay = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  variable: "--font-lp-display",
  display: "swap",
});

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-lp-sans",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-lp-mono",
  display: "swap",
});

export default async function HomePage() {
  const showSupport = (await headers()).get(supportHeader) === "1";
  const fontClasses = `${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable}`;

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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeStructuredData) }}
      />
      <HomeShowcase
        fontClassName={fontClasses}
        tourSection={<TourVideoSection />}
      />
      {showSupport ? <div dangerouslySetInnerHTML={{ __html: supportSnippet }} /> : null}
    </>
  );
}
