import { requireUser } from "@/lib/auth/current-user";
import { hasPaidPlan, planFromUser } from "@/lib/plans";
import { AD_COUNTRY_CODES } from "@/lib/countries";
import { loadConversionRanking, maskRankingForPlan } from "@/lib/conversion-finder-data";
import { ConversionFinderClient } from "./conversion-finder-client";

export default async function ConversionFinderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const rawCountry = (resolved.country || "TR").toUpperCase();
  const country = AD_COUNTRY_CODES.has(rawCountry) && rawCountry !== "ALL" ? rawCountry : "TR";

  const ranking = await loadConversionRanking(country, 100);
  const plan = planFromUser(user as never);
  const isAdmin = user.role === "ADMIN";
  const isPaid = hasPaidPlan(user as never) || isAdmin;
  const items = maskRankingForPlan(ranking.results, plan?.code, isAdmin);

  return (
    <ConversionFinderClient
      country={country}
      adCount={ranking.adCount}
      productCount={ranking.productCount}
      isPaid={isPaid}
      items={items as any[]}
    />
  );
}
