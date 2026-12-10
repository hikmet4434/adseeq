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
  const data: { folderId?: string | null; note?: string | null } = {};
  if (body.folderId !== undefined) {
    data.folderId = typeof body.folderId === "string" && body.folderId.trim() ? body.folderId.trim() : null;
  }
  if (body.note !== undefined) {
    data.note = typeof body.note === "string" ? body.note : null;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "NO_UPDATES" }, { status: 400 });
  }
  const saved = await prisma.savedAd.updateMany({ where: { id: params.id, userId: user.id }, data });
  if (saved.count === 0) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ data: saved });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  await prisma.savedAd.deleteMany({ where: { id: params.id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
