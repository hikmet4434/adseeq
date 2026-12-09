import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth/current-user";
import { hizSiniriAsimi } from "@/lib/rate-limit";
import { mineProductVoc } from "@/lib/voc-miner";

const schema = z.object({
  url: z.string().trim().min(4).max(1000),
  language: z.enum(["en", "tr"]).default("en")
});

export async function POST(request: Request) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  try {
    const report = await mineProductVoc(parsed.data.url, parsed.data.language);
    return NextResponse.json({ data: report });
  } catch (error) {
    const code = error instanceof Error ? error.message : "VOC_MINING_FAILED";
    return NextResponse.json({ error: code }, { status: code === "UNSAFE_URL" ? 400 : 502 });
  }
}
