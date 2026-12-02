import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/current-user";
import { AD_COUNTRIES } from "@/lib/countries";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";
import { isEntityType } from "@/lib/semantic/sources";
import { SimilarClient } from "./similar-client";

export const dynamic = "force-dynamic";

export default async function SimilarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  // Anahtar yoksa bu sayfa yokmuş gibi davranır: kullanıcı mevcut Kazananlar sayfasına döner.
  if (!isSemanticEnabled()) redirect("/dashboard/winners");
  const params = await searchParams;
  const seed = params.id && isEntityType(params.type || "ad") ? { type: (params.type || "ad") as "ad" | "tiktok_product" | "store_product", id: params.id } : null;
  return <SimilarClient countries={AD_COUNTRIES} seed={seed} initialQuery={params.q?.slice(0, 200) || ""} />;
}
