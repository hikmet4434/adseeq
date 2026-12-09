import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const createSchema = z.object({
  title: z.string().trim().min(1).max(160),
  brandName: z.string().trim().max(120).nullable().optional(),
  productUrl: z.string().trim().max(500).nullable().optional(),
  format: z.string().trim().max(40).default("UGC_VIDEO"),
  targetMarket: z.string().trim().max(40).nullable().optional(),
  language: z.enum(["en", "tr"]).default("en"),
  objective: z.string().trim().max(500).nullable().optional(),
  hookVariations: z.array(z.any()).default([]),
  storyboard: z.array(z.any()).default([]),
  copyAngles: z.array(z.any()).default([])
});

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const briefs = await prisma.creativeBrief.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 50
  });
  return NextResponse.json({ data: briefs });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const brief = await prisma.creativeBrief.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      brandName: parsed.data.brandName || null,
      productUrl: parsed.data.productUrl || null,
      format: parsed.data.format,
      targetMarket: parsed.data.targetMarket || null,
      language: parsed.data.language,
      objective: parsed.data.objective || null,
      hookVariations: parsed.data.hookVariations as Prisma.InputJsonValue,
      storyboard: parsed.data.storyboard as Prisma.InputJsonValue,
      copyAngles: parsed.data.copyAngles as Prisma.InputJsonValue,
      status: "READY"
    }
  });
  return NextResponse.json({ data: brief });
}
