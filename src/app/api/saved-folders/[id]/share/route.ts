import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  const folder = await prisma.savedFolder.findFirst({ where: { id, userId: user.id } });
  if (!folder) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { isPublic?: boolean };
  const nextPublic = typeof body.isPublic === "boolean" ? body.isPublic : !folder.isPublic;
  const shareToken = folder.shareToken || randomBytes(12).toString("hex");

  const updated = await prisma.savedFolder.update({
    where: { id: folder.id },
    data: { isPublic: nextPublic, shareToken }
  });
  return NextResponse.json({ data: updated });
}
