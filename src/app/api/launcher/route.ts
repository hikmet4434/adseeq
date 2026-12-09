import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  platform: z.string().trim().max(30).default("META"),
  objective: z.string().trim().max(40).default("CONVERSIONS"),
  dailyBudgetEur: z.number().min(1).max(100000).default(50),
  targetCpaEur: z.number().min(0).max(50000).nullable().optional(),
  targetRoas: z.number().min(0).max(100).nullable().optional(),
  countries: z.array(z.string()).default(["US"]),
  campaigns: z.array(z.any()).default([]),
  creatives: z.array(z.any()).default([])
});

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const plans = await prisma.adLaunchPlan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 40
  });
  return NextResponse.json({ data: plans });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const plan = await prisma.adLaunchPlan.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      platform: parsed.data.platform,
      objective: parsed.data.objective,
      dailyBudgetEur: parsed.data.dailyBudgetEur,
      targetCpaEur: parsed.data.targetCpaEur ?? null,
      targetRoas: parsed.data.targetRoas ?? null,
      countries: parsed.data.countries,
      campaigns: parsed.data.campaigns as Prisma.InputJsonValue,
      creatives: parsed.data.creatives as Prisma.InputJsonValue,
      status: "READY"
    }
  });
  return NextResponse.json({ data: plan });
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  await prisma.adLaunchPlan.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
