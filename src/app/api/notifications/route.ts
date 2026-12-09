import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 25
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } })
  ]);
  return NextResponse.json({ data: items, unreadCount });
}

const patchSchema = z.object({
  id: z.string().optional(),
  markAllRead: z.boolean().optional()
});

export async function PATCH(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const now = new Date();
  if (parsed.data.markAllRead) {
    await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: now } });
  } else if (parsed.data.id) {
    await prisma.notification.updateMany({ where: { id: parsed.data.id, userId: user.id }, data: { readAt: now } });
  }
  return NextResponse.json({ ok: true });
}
