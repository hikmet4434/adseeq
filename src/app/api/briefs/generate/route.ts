import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/current-user";
import { generateCreativeBrief } from "@/lib/creative-brief";
import { hizSiniriAsimi } from "@/lib/rate-limit";

const schema = z.object({
  sourceAdId: z.string().trim().optional(),
  title: z.string().trim().max(160).optional(),
  brandName: z.string().trim().max(120).optional(),
  productUrl: z.string().trim().max(500).optional(),
  headline: z.string().trim().max(300).optional(),
  primaryText: z.string().trim().max(2000).optional(),
  format: z.enum(["UGC_VIDEO", "STATIC", "CAROUSEL", "FOUNDER_STORY"]).default("UGC_VIDEO"),
  targetMarket: z.string().trim().max(40).default("US"),
  language: z.enum(["en", "tr"]).default("en"),
  vocSummary: z.string().trim().max(1200).optional()
});

export async function POST(request: Request) {
  const limited = hizSiniriAsimi(request, "arama");
  if (limited) return limited;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  let sourceAd = null;
  if (parsed.data.sourceAdId) {
    sourceAd = await prisma.ad.findUnique({
      where: { id: parsed.data.sourceAdId },
      include: { brandPage: true }
    });
  }

  const generated = await generateCreativeBrief({
    title: parsed.data.title || sourceAd?.headline || undefined,
    brandName: parsed.data.brandName || sourceAd?.brandPage?.name || undefined,
    productUrl: parsed.data.productUrl || sourceAd?.landingUrl || sourceAd?.productUrl || undefined,
    headline: parsed.data.headline || sourceAd?.headline || undefined,
    primaryText: parsed.data.primaryText || sourceAd?.primaryText || undefined,
    format: parsed.data.format,
    targetMarket: parsed.data.targetMarket,
    language: parsed.data.language,
    vocSummary: parsed.data.vocSummary
  });

  const saved = await prisma.creativeBrief.create({
    data: {
      userId: user.id,
      sourceAdId: sourceAd?.id || null,
      title: generated.title,
      brandName: parsed.data.brandName || sourceAd?.brandPage?.name || null,
      productUrl: parsed.data.productUrl || sourceAd?.landingUrl || null,
      format: parsed.data.format,
      targetMarket: parsed.data.targetMarket,
      language: parsed.data.language,
      objective: generated.objective,
      hookVariations: generated.hookVariations as Prisma.InputJsonValue,
      storyboard: generated.storyboard as Prisma.InputJsonValue,
      copyAngles: generated.copyAngles as Prisma.InputJsonValue,
      vocInsights: { castingChecklist: generated.castingChecklist, source: generated.source, model: generated.model || null } as Prisma.InputJsonValue,
      status: "READY"
    }
  });

  return NextResponse.json({ data: saved, generated });
}
