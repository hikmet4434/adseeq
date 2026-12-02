// Anlamsal arama uçlarının ortak yardımcıları: özellik kapalıysa 503, oturum, kota,
// filtre ayrıştırma ve ücretsiz plan maskelemesi (Kazananlar sayfasıyla aynı kural).
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth/current-user";
import { checkAndConsumeQuota } from "@/lib/quota";
import { hasPaidPlan, planFromUser } from "@/lib/plans";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";
import { ENTITY_TYPES, isEntityType, type EntityType } from "@/lib/semantic/sources";
import type { SemanticFilters, SemanticResult, SemanticSort } from "@/lib/semantic/search";

export const DISABLED_MESSAGE = "Akıllı arama henüz etkin değil";

export function disabledResponse() {
  return NextResponse.json({ error: "SEMANTIC_DISABLED", message: DISABLED_MESSAGE }, { status: 503 });
}

export function badRequest(error: string, message: string) {
  return NextResponse.json({ error, message }, { status: 400 });
}

type GateOk = { ok: true; user: NonNullable<Awaited<ReturnType<typeof currentUser>>>; paid: boolean };
type GateFail = { ok: false; response: Response };

/** Sıra: özellik açık mı → hız sınırı → oturum → kota (arama kotasından 1 birim). */
export async function semanticGate(request: Request, options: { consumeQuota?: boolean } = {}): Promise<GateOk | GateFail> {
  if (!isSemanticEnabled()) return { ok: false, response: disabledResponse() };
  const limited = hizSiniriAsimi(request, "anlamsal");
  if (limited) return { ok: false, response: limited };
  const user = await currentUser();
  if (!user) return { ok: false, response: NextResponse.json({ error: "UNAUTHORIZED", message: "Oturum açmanız gerekiyor." }, { status: 401 }) };
  if (options.consumeQuota !== false) {
    const quotaResponse = await consumeSemanticQuota(user);
    if (quotaResponse) return { ok: false, response: quotaResponse };
  }
  return { ok: true, user, paid: hasPaidPlan(user as never) };
}

/** Arama kotasından 1 birim düşer (yöneticiler hariç). Kota dolmuşsa hazır 403 yanıtı döner. */
export async function consumeSemanticQuota(user: GateOk["user"]): Promise<Response | null> {
  if (user.role === "ADMIN") return null;
  const plan = planFromUser(user as never);
  const quota = await checkAndConsumeQuota({ userId: user.id, plan, metric: "ads_search_daily" });
  if (quota.allowed) return null;
  return NextResponse.json({ error: "QUOTA_EXCEEDED", message: "Günlük arama hakkınız doldu. Planınızı yükselterek devam edebilirsiniz.", usage: quota, upgradeRequired: true }, { status: 403 });
}

export function parseTypes(value: unknown, fallback: EntityType[] = ENTITY_TYPES): EntityType[] {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const types = [...new Set(list.map((item) => String(item).trim()).filter(isEntityType))];
  return types.length ? types : fallback;
}

function num(value: unknown) {
  if (value === null || value === undefined || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function bool(value: unknown) {
  return value === true || value === "true" || value === "1";
}

export function parseFilters(input: Record<string, unknown> | null | undefined): SemanticFilters {
  if (!input) return {};
  const country = typeof input.country === "string" && /^[A-Za-z]{2}$/.test(input.country.trim()) ? input.country.trim().toUpperCase() : undefined;
  const minDays = num(input.minDays);
  return {
    country,
    activeOnly: bool(input.activeOnly),
    winnersOnly: bool(input.winnersOnly),
    minDays: minDays && minDays > 0 ? Math.min(3650, Math.round(minDays)) : undefined,
    priceMin: num(input.priceMin),
    priceMax: num(input.priceMax)
  };
}

export function parseLimit(value: unknown, fallback = 24) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(60, Math.max(1, Math.round(n))) : fallback;
}

export function parseSort(value: unknown): SemanticSort {
  return value === "performance" ? "performance" : "similarity";
}

/** Ücretsiz planda ilk 6 sonuç açık, gerisi kilitli; reklam bağlantıları gizli. */
export function maskForPlan(results: SemanticResult[], paid: boolean): SemanticResult[] {
  if (paid) return results;
  return results.map((row, index) => {
    const locked = index >= 6;
    const base: SemanticResult = row.type === "ad" ? { ...row, externalUrl: null, adLibraryUrl: null } : row;
    if (!locked) return base;
    return {
      ...base,
      description: base.description ? `${base.description.slice(0, 90)}...` : null,
      externalUrl: null,
      adLibraryUrl: null,
      metrics: { ...base.metrics, reasons: [] },
      locked: true
    };
  });
}
