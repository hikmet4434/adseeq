import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const data: { name?: string; color?: string | null } = {};
  if (typeof body.name === "string") {
    const trimmed = body.name.trim();
    if (!trimmed || trimmed.length > 80) {
      return NextResponse.json({ error: "INVALID_NAME" }, { status: 400 });
    }
    data.name = trimmed;
  }
  if (body.color !== undefined) {
    data.color = typeof body.color === "string" && body.color.trim() ? body.color.trim().slice(0, 32) : null;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "NO_UPDATES" }, { status: 400 });
  }
  try {
    const updated = await prisma.savedFolder.updateMany({ where: { id: params.id, userId: user.id }, data });
    if (updated.count === 0) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "FOLDER_EXISTS" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  await prisma.savedFolder.deleteMany({ where: { id: params.id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
