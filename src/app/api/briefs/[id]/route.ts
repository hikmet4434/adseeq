import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  objective: z.string().trim().max(500).nullable().optional(),
  status: z.enum(["DRAFT", "READY", "ARCHIVED"]).optional(),
  isPublic: z.boolean().optional(),
  hookVariations: z.array(z.any()).optional(),
  storyboard: z.array(z.any()).optional(),
  copyAngles: z.array(z.any()).optional()
});

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  const brief = await prisma.creativeBrief.findFirst({ where: { id, userId: user.id } });
  if (!brief) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ data: brief });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  const existing = await prisma.creativeBrief.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const data: Prisma.CreativeBriefUpdateInput = {};
  if (parsed.data.title !== undefined) data.title = parsed.data.title;
  if (parsed.data.objective !== undefined) data.objective = parsed.data.objective;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.hookVariations !== undefined) data.hookVariations = parsed.data.hookVariations as Prisma.InputJsonValue;
  if (parsed.data.storyboard !== undefined) data.storyboard = parsed.data.storyboard as Prisma.InputJsonValue;
  if (parsed.data.copyAngles !== undefined) data.copyAngles = parsed.data.copyAngles as Prisma.InputJsonValue;
  if (parsed.data.isPublic !== undefined) {
    data.isPublic = parsed.data.isPublic;
    if (parsed.data.isPublic && !existing.shareToken) {
      data.shareToken = randomBytes(12).toString("hex");
    }
  }

  const updated = await prisma.creativeBrief.update({ where: { id: existing.id }, data });
  return NextResponse.json({ data: updated });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  await prisma.creativeBrief.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
