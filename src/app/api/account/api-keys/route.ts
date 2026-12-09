import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { generateRawApiKey } from "@/lib/api-key-auth";
import { hasPaidPlan } from "@/lib/plans";

const createSchema = z.object({
  name: z.string().trim().min(1).max(60),
  monthlyCreditLimit: z.number().int().min(10).max(100000).nullable().optional()
});

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      lastUsedAt: true,
      revokedAt: true,
      monthlyCreditLimit: true,
      usedCreditsThisMonth: true,
      createdAt: true
    }
  });
  return NextResponse.json({ data: keys });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (!hasPaidPlan(user as never)) {
    return NextResponse.json({ error: "PLAN_REQUIRED" }, { status: 403 });
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const { rawKey, keyHash, prefix } = generateRawApiKey();
  const created = await prisma.apiKey.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      keyHash,
      prefix,
      monthlyCreditLimit: parsed.data.monthlyCreditLimit ?? null
    },
    select: {
      id: true,
      name: true,
      prefix: true,
      monthlyCreditLimit: true,
      usedCreditsThisMonth: true,
      createdAt: true
    }
  });

  return NextResponse.json({ data: created, rawKey });
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  await prisma.apiKey.updateMany({
    where: { id, userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() }
  });
  return NextResponse.json({ ok: true });
}
