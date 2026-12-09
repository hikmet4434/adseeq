import { createHash } from "node:crypto";

export type LanderPageType =
  | "ADVERTORIAL"
  | "LISTICLE"
  | "QUIZ"
  | "VSL"
  | "PRODUCT_PAGE"
  | "COLLECTION"
  | "OTHER";

export function extractHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function classifyLanderPage(input: {
  url: string;
  title?: string | null;
  html?: string | null;
  text?: string | null;
}): LanderPageType {
  const urlLower = input.url.toLowerCase();
  const titleLower = (input.title || "").toLowerCase();
  const sampleText = `${titleLower} ${(input.text || "").slice(0, 3500).toLowerCase()}`;
  const htmlLower = (input.html || "").slice(0, 30000).toLowerCase();

  if (/(quiz|questionnaire|assessment|survey|step-1|find-your-)/i.test(urlLower) ||
      /(take the .*quiz|start .*quiz|answer \d+ questions)/i.test(sampleText)) {
    return "QUIZ";
  }

  if (/(\d+\s+reasons|\btop\s+\d+\b|\b\d+\s+signs|\b\d+\s+ways|\blisticle\b)/i.test(urlLower) ||
      /(\b\d+\s+(reasons|ways|benefits|mistakes|signs|things)\b)/i.test(titleLower) ||
      /(\b\d+\.\s+[a-z]{3,}[\s\S]{0,600}\b\d+\.\s+[a-z]{3,})/i.test(sampleText)) {
    return "LISTICLE";
  }

  if (/(advertorial|news|story|article|report|discovery|breakthrough|journal)/i.test(urlLower) ||
      /(sponsored content|advertorial|editor'?s note|by [a-z]+ [a-z]+ \|)/i.test(sampleText) ||
      htmlLower.includes("<article")) {
    return "ADVERTORIAL";
  }

  if (/(vsl|watch-now|presentation|webinar|video-letter)/i.test(urlLower) ||
      (/(watch this short video|play video|mute|unmute)/i.test(sampleText) && htmlLower.includes("<video"))) {
    return "VSL";
  }

  if (/(\/collections\/|\/category\/|\/shop-all)/i.test(urlLower)) {
    return "COLLECTION";
  }

  if (/(\/products?\/|\/item\/|\/p\/)/i.test(urlLower) ||
      /(add to cart|buy now|sepete ekle|hemen al|select size|variant)/i.test(sampleText)) {
    return "PRODUCT_PAGE";
  }

  return "OTHER";
}

export function hashHeadlines(headings: string[]): string {
  return createHash("sha256").update(headings.join("|")).digest("hex").slice(0, 16);
}

export function computeLanderSnapshotDiff(
  prev: { title?: string | null; headlineHash?: string | null; priceSummary?: string | null; offerSummary?: string | null } | null,
  next: { title?: string | null; headlineHash?: string | null; priceSummary?: string | null; offerSummary?: string | null }
): string {
  if (!prev) return "Initial lander snapshot captured";
  const changes: string[] = [];
  if ((prev.title || "") !== (next.title || "")) changes.push("Title updated");
  if ((prev.headlineHash || "") !== (next.headlineHash || "")) changes.push("Headlines revised");
  if ((prev.priceSummary || "") !== (next.priceSummary || "")) {
    changes.push(`Price changed (${prev.priceSummary || "—"} -> ${next.priceSummary || "—"})`);
  }
  if ((prev.offerSummary || "") !== (next.offerSummary || "")) {
    changes.push("Offers updated");
  }
  return changes.length ? changes.join(" · ") : "No major page changes detected";
}
