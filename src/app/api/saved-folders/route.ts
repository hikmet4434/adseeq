import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().trim().min(1).max(32).optional().nullable(),
});

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  return NextResponse.json({ data: await prisma.savedFolder.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } }) });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = createFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  }
  try {
    const folder = await prisma.savedFolder.create({
      data: { userId: user.id, name: parsed.data.name, color: parsed.data.color ?? undefined },
    });
    return NextResponse.json({ data: folder });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "FOLDER_EXISTS" }, { status: 409 });
    }
    throw error;
  }
}
