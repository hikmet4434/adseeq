import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { planFromUser } from "@/lib/plans";
import { TikTokShopClient } from "./tiktok-shop-client";
import { tiktokOpportunityScore as opportunityScore } from "@/lib/tiktok-score";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";

export default async function TikTokShopPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const plan = planFromUser(user as never);
  const planLimit = user.role === "ADMIN" || plan?.code === "PREMIUM" ? 50 : plan?.code === "STANDARD" ? 25 : plan?.code === "BASIC" ? 10 : 0;
  const resolved = await searchParams;
  const q = resolved.q?.trim();
  const region = resolved.region?.trim();
  const where: Prisma.TikTokProductWhereInput = {
    ...(region ? { region } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { shopName: { contains: q, mode: "insensitive" } }, { category: { contains: q, mode: "insensitive" } }] } : {})
  };
  const products = await prisma.tikTokProduct.findMany({ where, orderBy: [{ soldCount: "desc" }, { lastSeenAt: "desc" }], take: 60 });
  const ranked = products.map((product) => ({ ...product, score: opportunityScore(product) })).sort((a, b) => b.score - a.score);
  const regions = [...new Set(products.map((product) => product.region).filter(Boolean))] as string[];
  return <TikTokShopClient semanticEnabled={isSemanticEnabled()} planLimit={planLimit} q={q} region={region} ranked={ranked} regions={regions} />;
}
