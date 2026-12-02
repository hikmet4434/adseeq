import { NextResponse } from "next/server";
import { maskForPlan, semanticGate } from "@/lib/semantic/api";
import { creativeGroups } from "@/lib/semantic/search";

export const dynamic = "force-dynamic";

/**
 * POST /api/semantic/creative-groups  Gövde: { adIds?: string[], k?: number, country?: "TR" }
 * Kazanan kreatifleri tarza göre gruplar; her grup için ortalama puan, ortak kelimeler ve örnekler döner.
 */
export async function POST(request: Request) {
  const gate = await semanticGate(request);
  if (!gate.ok) return gate.response;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const adIds = Array.isArray(body.adIds) ? body.adIds.filter((id): id is string => typeof id === "string").slice(0, 200) : undefined;
  const k = Number.isFinite(Number(body.k)) ? Math.round(Number(body.k)) : undefined;
  const country = typeof body.country === "string" && /^[A-Za-z]{2}$/.test(body.country) ? body.country : undefined;
  try {
    const result = await creativeGroups({ adIds, k, country });
    const groups = result.groups.map((group) => ({ ...group, members: maskForPlan(group.members, gate.paid) }));
    return NextResponse.json({ ...result, groups });
  } catch (error) {
    console.warn("[semantic] kreatif gruplama başarısız:", String((error as Error)?.message || error).slice(0, 200));
    return NextResponse.json({ error: "SEMANTIC_UNAVAILABLE", message: "Kreatif grupları şu anda hazırlanamıyor." }, { status: 503 });
  }
}
