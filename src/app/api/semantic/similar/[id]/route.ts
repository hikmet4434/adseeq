import { NextResponse } from "next/server";
import { maskForPlan, parseFilters, parseLimit, parseSort, parseTypes, semanticGate } from "@/lib/semantic/api";
import { isEntityType } from "@/lib/semantic/sources";
import { similarTo } from "@/lib/semantic/search";

export const dynamic = "force-dynamic";

/**
 * GET /api/semantic/similar/:id?type=ad&targets=ad,tiktok_product&country=TR&winnersOnly=1&limit=12
 * Seçilen reklama/ürüne görsel ve metin olarak benzeyen kayıtlar (performans metrikleriyle).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await semanticGate(request);
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const url = new URL(request.url);
  const typeParam = url.searchParams.get("type") || "ad";
  if (!isEntityType(typeParam)) return NextResponse.json({ error: "INVALID_TYPE", message: "Geçersiz kayıt türü." }, { status: 400 });
  const targets = parseTypes(url.searchParams.get("targets"), [typeParam]);
  const filters = parseFilters(Object.fromEntries(url.searchParams.entries()));
  const limit = parseLimit(url.searchParams.get("limit"), 12);
  const sort = parseSort(url.searchParams.get("sort"));
  try {
    const results = await similarTo({ type: typeParam, id, targetTypes: targets, filters, limit, sort });
    if (results === null) {
      return NextResponse.json({ results: [], pending: true, message: "Bu kayıt henüz akıllı aramaya işlenmedi. Birkaç dakika sonra tekrar deneyin." });
    }
    return NextResponse.json({ results: maskForPlan(results, gate.paid), pending: false });
  } catch (error) {
    console.warn("[semantic] benzer kayıt araması başarısız:", String((error as Error)?.message || error).slice(0, 200));
    return NextResponse.json({ error: "SEMANTIC_UNAVAILABLE", message: "Benzer kayıtlar şu anda getirilemiyor." }, { status: 503 });
  }
}
