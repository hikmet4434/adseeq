import { NextResponse } from "next/server";
import { badRequest, consumeSemanticQuota, maskForPlan, parseFilters, parseLimit, parseSort, parseTypes, semanticGate } from "@/lib/semantic/api";
import { decodeBase64Image, imageBufferToDataUri, imageUrlToDataUri } from "@/lib/semantic/image";
import { classicSearch, semanticSearch } from "@/lib/semantic/search";

export const dynamic = "force-dynamic";

const IMAGE_ERRORS: Record<string, string> = {
  IMAGE_TOO_LARGE: "Görsel en fazla 8 MB olabilir.",
  IMAGE_INVALID: "Görsel okunamadı. JPG, PNG veya WEBP yükleyin.",
  IMAGE_UNREADABLE: "Görsel okunamadı. JPG, PNG veya WEBP yükleyin.",
  IMAGE_EMPTY: "Görsel boş görünüyor.",
  IMAGE_EXPIRED: "Görsel bağlantısının süresi dolmuş veya erişilemiyor.",
  IMAGE_UNAVAILABLE: "Görsel adresine ulaşılamadı.",
  IMAGE_NOT_IMAGE: "Adres bir görsel döndürmedi.",
  UNSAFE_MEDIA_URL: "Bu görsel adresine izin verilmiyor."
};

/**
 * POST /api/semantic/search
 * Gövde: { query?, imageBase64?, imageUrl?, types?: ["ad","tiktok_product","store_product"],
 *          filters?: { country, activeOnly, winnersOnly, minDays, priceMin, priceMax }, limit?, sort? }
 */
export async function POST(request: Request) {
  const gate = await semanticGate(request, { consumeQuota: false });
  if (!gate.ok) return gate.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return badRequest("INVALID_BODY", "İstek gövdesi okunamadı.");
  const query = typeof body.query === "string" ? body.query.trim().slice(0, 500) : "";
  const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  if (!query && !imageBase64 && !imageUrl) return badRequest("EMPTY_QUERY", "Aramak için bir tarif yazın veya fotoğraf yükleyin.");

  let imageDataUri: string | undefined;
  try {
    if (imageBase64) imageDataUri = await imageBufferToDataUri(decodeBase64Image(imageBase64));
    else if (imageUrl) {
      if (!/^https:\/\//i.test(imageUrl)) return badRequest("IMAGE_URL_INVALID", "Görsel adresi https:// ile başlamalı.");
      imageDataUri = await imageUrlToDataUri(imageUrl);
    }
  } catch (error) {
    const code = error instanceof Error ? error.message : "IMAGE_INVALID";
    return badRequest(code in IMAGE_ERRORS ? code : "IMAGE_INVALID", IMAGE_ERRORS[code] || IMAGE_ERRORS.IMAGE_INVALID);
  }

  // Doğrulama geçtikten sonra kota düşülür.
  const quotaResponse = await consumeSemanticQuota(gate.user);
  if (quotaResponse) return quotaResponse;

  const types = parseTypes(body.types);
  const filters = parseFilters(body.filters as Record<string, unknown>);
  const limit = parseLimit(body.limit);
  const sort = parseSort(body.sort);

  try {
    const results = await semanticSearch({ query: query || undefined, imageDataUri, types, filters, limit, sort });
    return NextResponse.json({ results: maskForPlan(results, gate.paid), mode: imageDataUri ? (query ? "hybrid" : "image") : "text", fallback: false });
  } catch (error) {
    console.warn("[semantic] arama başarısız, klasik aramaya düşülüyor:", String((error as Error)?.message || error).slice(0, 200));
    if (!query) {
      return NextResponse.json({ error: "SEMANTIC_UNAVAILABLE", message: "Fotoğrafla arama şu anda kullanılamıyor. Biraz sonra tekrar deneyin." }, { status: 503 });
    }
    const results = await classicSearch({ query, types, filters, limit, sort });
    return NextResponse.json({ results: maskForPlan(results, gate.paid), mode: "classic", fallback: true });
  }
}
