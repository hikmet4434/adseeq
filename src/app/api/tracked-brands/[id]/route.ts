import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const patchSchema = z.object({
  folderName: z.string().trim().max(60).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional()
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const updated = await prisma.trackedBrand.updateMany({
    where: { id, userId: user.id },
    data: {
      ...(parsed.data.folderName !== undefined ? { folderName: parsed.data.folderName || null } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {})
    }
  });
  if (updated.count === 0) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { id } = await context.params;
  await prisma.trackedBrand.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
