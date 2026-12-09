import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/current-user";
import { XrayClient } from "./xray-client";

export default async function XrayPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const resolved = await searchParams;
  const initialUrl = resolved.url?.trim() || "";

  const quickStores = await prisma.store.findMany({
    orderBy: { estRevenue30dMax: "desc" },
    take: 6,
    select: { id: true, name: true, domain: true, platform: true },
  });

  return <XrayClient initialUrl={initialUrl} quickStores={quickStores} />;
}
