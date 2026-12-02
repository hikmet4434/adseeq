import Link from "next/link";
import { requireUser } from "@/lib/auth/current-user";
import { planFromUser } from "@/lib/plans";
import { DashboardLayoutClient } from "./dashboard-layout-client";
import { BrandLogo } from "@/components/brand-logo";
import type { Metadata } from "next";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false, nocache: true }
};

const nav: [string, string][] = [
  ["Ads", "/dashboard/ads"],
  ["Kazananlar", "/dashboard/winners"],
  ["Stores", "/dashboard/stores"],
  ["Store Tracker", "/dashboard/store-tracker"],
  ["Saved Ads", "/dashboard/saved-ads"],
  ["Account", "/dashboard/account"],
  ["TikTok Shop", "/dashboard/tiktok-shop"],
  ["Magic AI", "/dashboard/magic-ai"],
  ["Trends", "/dashboard/trends"],
  ["Ucuz Dönüşüm", "/dashboard/conversion-finder"],
  ["Brand Tracker", "/dashboard/brand-tracker"],
  ["Durmuş Reklamverenler", "/dashboard/stopped-advertisers"],
  ["Meta Hesabım", "/dashboard/my-meta"]
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const effectivePlan = planFromUser(user as never);
  // "Benzer Bul" yalnızca akıllı arama anahtarı tanımlıysa menüde görünür.
  const items: [string, string][] = isSemanticEnabled()
    ? nav.flatMap((item) => (item[1] === "/dashboard/winners" ? [item, ["Benzer Bul", "/dashboard/similar"] as [string, string]] : [item]))
    : nav;
  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardLayoutClient user={user} nav={items} planName={effectivePlan.name}>
        {children}
      </DashboardLayoutClient>
    </div>
  );
}
