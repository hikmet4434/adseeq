import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { BriefsClient } from "./briefs-client";

export default async function BriefsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const highlightId = resolved.highlight?.trim() || "";

  const briefs = await prisma.creativeBrief.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 40,
  });

  const serialized = briefs.map((b) => ({
    id: b.id,
    title: b.title,
    brandName: b.brandName,
    productUrl: b.productUrl,
    format: b.format,
    targetMarket: b.targetMarket,
    language: b.language,
    objective: b.objective,
    hookVariations: Array.isArray(b.hookVariations) ? (b.hookVariations as any[]) : [],
    storyboard: Array.isArray(b.storyboard) ? (b.storyboard as any[]) : [],
    copyAngles: Array.isArray(b.copyAngles) ? (b.copyAngles as any[]) : [],
    vocInsights: (b.vocInsights as Record<string, any> | null) ?? null,
    shareToken: b.shareToken,
    isPublic: b.isPublic,
    status: b.status,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  }));

  return <BriefsClient initialBriefs={serialized} initialSelectedId={highlightId || serialized[0]?.id || null} />;
}
