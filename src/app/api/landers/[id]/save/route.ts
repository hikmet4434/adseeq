import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  const exists = await prisma.lander.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  await prisma.savedLander.upsert({
    where: { userId_landerId: { userId: user.id, landerId: id } },
    create: { userId: user.id, landerId: id },
    update: {}
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  await prisma.savedLander.deleteMany({ where: { userId: user.id, landerId: id } });
  return NextResponse.json({ ok: true });
}
