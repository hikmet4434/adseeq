import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";

const schema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(["tr", "en"]).optional(),
  currency: z.enum(["EUR", "USD", "GBP", "TRY"]).optional(),
  theme: z.enum(["light", "dark", "system"]).optional()
});

export async function PATCH(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.locale !== undefined ? { locale: parsed.data.locale } : {}),
      ...(parsed.data.currency !== undefined ? { currency: parsed.data.currency } : {}),
      ...(parsed.data.theme !== undefined ? { theme: parsed.data.theme } : {})
    },
    select: { id: true, name: true, email: true, locale: true, currency: true, theme: true }
  });
  return NextResponse.json({ data: updated });
}
