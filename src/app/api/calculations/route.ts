import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const createSchema = z.object({
  type: z.enum(["PROFIT", "ROAS", "CPA", "SCALING"]).default("PROFIT"),
  name: z.string().trim().min(1).max(120),
  inputs: z.record(z.unknown()),
  outputs: z.record(z.unknown())
});

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const rows = await prisma.savedCalculation.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 40
  });
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const row = await prisma.savedCalculation.create({
    data: {
      userId: user.id,
      type: parsed.data.type,
      name: parsed.data.name,
      inputs: parsed.data.inputs as Prisma.InputJsonValue,
      outputs: parsed.data.outputs as Prisma.InputJsonValue
    }
  });
  return NextResponse.json({ data: row });
}

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  await prisma.savedCalculation.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
