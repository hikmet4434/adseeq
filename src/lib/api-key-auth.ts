import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sha256 } from "@/lib/auth/crypto";
import { checkAndConsumeQuota } from "@/lib/quota";
import { getFeatureLimit, planFromUser } from "@/lib/plans";

export function generateRawApiKey(): { rawKey: string; keyHash: string; prefix: string } {
  const secret = randomBytes(24).toString("hex");
  const rawKey = `adsq_${secret}`;
  return {
    rawKey,
    keyHash: sha256(rawKey),
    prefix: rawKey.slice(0, 12)
  };
}

export function extractBearerOrHeaderKey(request: Request): string | null {
  const direct = request.headers.get("x-api-key")?.trim();
  if (direct) return direct;
  const auth = request.headers.get("authorization")?.trim();
  if (auth && /^Bearer\s+/i.test(auth)) {
    const token = auth.replace(/^Bearer\s+/i, "").trim();
    if (token.startsWith("adsq_")) return token;
  }
  const url = new URL(request.url);
  const qKey = url.searchParams.get("api_key")?.trim();
  return qKey || null;
}

export async function authenticateApiRequest(request: Request, creditCost = 1) {
  const rawKey = extractBearerOrHeaderKey(request);
  if (!rawKey) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "API_KEY_REQUIRED", message: "Supply X-API-Key header or Authorization: Bearer adsq_..." }, { status: 401 })
    };
  }

  const keyHash = sha256(rawKey);
  const record = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: {
      user: {
        include: {
          subscription: { include: { plan: true } }
        }
      }
    }
  });

  if (!record || record.revokedAt) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "API_KEY_INVALID" }, { status: 401 })
    };
  }

  const plan = planFromUser(record.user as never);
  const isAdmin = record.user.role === "ADMIN";
  const monthlyLimit = getFeatureLimit(plan, "api_credits_monthly");

  if (!isAdmin && monthlyLimit === 0) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "PLAN_UPGRADE_REQUIRED" }, { status: 403 })
    };
  }

  if (!isAdmin && record.monthlyCreditLimit !== null && record.usedCreditsThisMonth + creditCost > record.monthlyCreditLimit) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "KEY_CREDIT_LIMIT_EXCEEDED" }, { status: 403 })
    };
  }

  if (!isAdmin && creditCost > 0) {
    const quota = await checkAndConsumeQuota({
      userId: record.user.id,
      plan,
      metric: "api_credits_monthly",
      amount: creditCost
    });
    if (!quota.allowed) {
      return {
        ok: false as const,
        response: NextResponse.json({ error: "API_CREDITS_EXCEEDED", usage: quota }, { status: 403 })
      };
    }
  }

  await prisma.apiKey.update({
    where: { id: record.id },
    data: {
      lastUsedAt: new Date(),
      usedCreditsThisMonth: { increment: creditCost }
    }
  });

  return { ok: true as const, user: record.user, apiKey: record, plan };
}
