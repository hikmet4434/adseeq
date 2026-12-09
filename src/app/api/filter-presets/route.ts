import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const schema = z.object({
  module: z.string().trim().min(1).max(40).default("ads"),
  name: z.string().trim().min(1).max(60),
  filters: z.record(z.unknown())
});

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const mod = new URL(request.url).searchParams.get("module")?.trim() || undefined;
  const rows = await prisma.filterPreset.findMany({
    where: { userId: user.id, ...(mod ? { module: mod } : {}) },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const preset = await prisma.filterPreset.upsert({
    where: { userId_module_name: { userId: user.id, module: parsed.data.module, name: parsed.data.name } },
    create: {
      userId: user.id,
      module: parsed.data.module,
      name: parsed.data.name,
      filters: parsed.data.filters as Prisma.InputJsonValue
    },
    update: { filters: parsed.data.filters as Prisma.InputJsonValue }
  });
  return NextResponse.json({ data: preset });
}
