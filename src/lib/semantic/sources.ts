// Hangi kayıttan hangi embedding girdisi üretileceğini tanımlar:
//  - ad: reklam metni (marka, başlık, açıklama, reklam metni, CTA, niş) + ilk kreatif görseli
//  - tiktok_product: ürün adı/açıklama/kategori + ürün görseli
//  - store_product: ürün adı + mağaza adı/niş + ürün görseli
import { createHash } from "node:crypto";
import { MediaType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isExpiredSignedUrl } from "@/lib/media-proxy";
import { stableImageKey } from "@/lib/semantic/image";

export type EntityType = "ad" | "tiktok_product" | "store_product";
export type EmbedModality = "text" | "image";

export const ENTITY_TYPES: EntityType[] = ["ad", "tiktok_product", "store_product"];

export function isEntityType(value: unknown): value is EntityType {
  return typeof value === "string" && (ENTITY_TYPES as string[]).includes(value);
}

export type EmbedJob = {
  entityType: EntityType;
  entityId: string;
  modality: EmbedModality;
  hash: string;
  preview: string;
  /** modality=text için gönderilecek metin */
  text?: string;
  /** modality=image için indirilecek görsel adresi */
  imageUrl?: string;
};

export function hashOf(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

function joinText(parts: Array<string | null | undefined>, maxChars = 4000) {
  const text = parts.map((part) => (part || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(" · ");
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

function textJob(entityType: EntityType, entityId: string, text: string): EmbedJob | null {
  if (text.length < 3) return null;
  return { entityType, entityId, modality: "text", hash: hashOf(text), preview: text.slice(0, 300), text };
}

function imageJob(entityType: EntityType, entityId: string, url: string | null | undefined): EmbedJob | null {
  if (!url || !/^https:\/\//i.test(url)) return null;
  return { entityType, entityId, modality: "image", hash: hashOf(stableImageKey(url)), preview: url.slice(0, 500), imageUrl: url };
}

type AdLike = {
  id: string;
  headline: string | null;
  primaryText: string | null;
  description: string | null;
  ctaText: string | null;
  niche: string | null;
  brandPage?: { name: string } | null;
  creatives?: Array<{ type: MediaType | string; url: string; thumbnailUrl: string | null }>;
};

/** Reklamın görsel olarak temsil edilebilecek ilk resmi (video ise kapak görseli). */
export function adImageUrl(ad: Pick<AdLike, "creatives">): string | null {
  const creative = ad.creatives?.[0];
  if (!creative) return null;
  const looksLikeVideo = /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(creative.url);
  const candidate = creative.type === MediaType.VIDEO || looksLikeVideo ? creative.thumbnailUrl : creative.thumbnailUrl || creative.url;
  return candidate || null;
}

export function adJobs(ad: AdLike): EmbedJob[] {
  const text = joinText([ad.brandPage?.name, ad.headline, ad.description, ad.primaryText, ad.ctaText, ad.niche]);
  const image = adImageUrl(ad);
  return [textJob("ad", ad.id, text), imageJob("ad", ad.id, image)].filter((job): job is EmbedJob => Boolean(job));
}

type TikTokLike = { id: string; title: string; description: string | null; category: string | null; shopName: string | null; imageUrl: string | null };

export function tiktokJobs(product: TikTokLike): EmbedJob[] {
  const text = joinText([product.title, product.category, product.description, product.shopName]);
  return [textJob("tiktok_product", product.id, text), imageJob("tiktok_product", product.id, product.imageUrl)].filter((job): job is EmbedJob => Boolean(job));
}

type StoreProductLike = { id: string; title: string; imageUrl: string | null; store?: { name: string; niche: string | null } | null };

export function storeProductJobs(product: StoreProductLike): EmbedJob[] {
  const text = joinText([product.title, product.store?.niche, product.store?.name]);
  return [textJob("store_product", product.id, text), imageJob("store_product", product.id, product.imageUrl)].filter((job): job is EmbedJob => Boolean(job));
}

const adInclude = {
  brandPage: { select: { name: true } },
  creatives: { orderBy: { position: "asc" as const }, take: 1, select: { type: true, url: true, thumbnailUrl: true } }
};

/**
 * Bir varlık türünün kayıtlarını sayfa sayfa okur ve embedding işlerini üretir.
 * Reklamlar en son güncellenenden başlar: Meta görsel bağlantıları zamanla süresi dolduğu için
 * taze kayıtların görselleri önce işlenir.
 */
export async function loadJobsPage(type: EntityType, skip: number, take: number): Promise<{ jobs: EmbedJob[]; count: number }> {
  if (type === "ad") {
    const rows = await prisma.ad.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip, take, include: adInclude });
    return { jobs: rows.flatMap(adJobs), count: rows.length };
  }
  if (type === "tiktok_product") {
    const rows = await prisma.tikTokProduct.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip, take, select: { id: true, title: true, description: true, category: true, shopName: true, imageUrl: true } });
    return { jobs: rows.flatMap(tiktokJobs), count: rows.length };
  }
  const rows = await prisma.storeProduct.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip, take, select: { id: true, title: true, imageUrl: true, store: { select: { name: true, niche: true } } } });
  return { jobs: rows.flatMap(storeProductJobs), count: rows.length };
}

export async function loadJobsByIds(type: EntityType, ids: string[]): Promise<EmbedJob[]> {
  if (!ids.length) return [];
  if (type === "ad") return (await prisma.ad.findMany({ where: { id: { in: ids } }, include: adInclude })).flatMap(adJobs);
  if (type === "tiktok_product") {
    return (await prisma.tikTokProduct.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, description: true, category: true, shopName: true, imageUrl: true } })).flatMap(tiktokJobs);
  }
  return (await prisma.storeProduct.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, imageUrl: true, store: { select: { name: true, niche: true } } } })).flatMap(storeProductJobs);
}

export async function countEntities(type: EntityType) {
  if (type === "ad") return prisma.ad.count();
  if (type === "tiktok_product") return prisma.tikTokProduct.count();
  return prisma.storeProduct.count();
}

/** Süresi dolmuş imzalı görsel bağlantısı boşuna indirilmeye çalışılmaz. */
export function isJobFetchable(job: EmbedJob) {
  return job.modality === "text" || (Boolean(job.imageUrl) && !isExpiredSignedUrl(job.imageUrl!));
}

export const ENTITY_TABLES: Record<EntityType, string> = {
  ad: '"Ad"',
  tiktok_product: '"TikTokProduct"',
  store_product: '"StoreProduct"'
};
