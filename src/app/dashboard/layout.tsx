import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/current-user";
import { planFromUser } from "@/lib/plans";
import { DashboardLayoutClient } from "./dashboard-layout-client";
import type { NavGroup } from "@/components/dashboard-mobile-nav";
import { isSemanticEnabled } from "@/lib/semantic/embeddings";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false, nocache: true }
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const effectivePlan = planFromUser(user as never);
  const semanticOn = isSemanticEnabled();

  const groups: NavGroup[] = [
    {
      groupKey: "nav.group.overview",
      items: [
        { key: "nav.homeDashboard", href: "/dashboard" },
        { key: "brand.title", href: "/dashboard/brand-tracker" },
        { key: "store.title", href: "/dashboard/store-tracker" }
      ]
    },
    {
      groupKey: "nav.group.analyze",
      items: [
        { key: "nav.adsLibrary", href: "/dashboard/ads" },
        { key: "nav.winners", href: "/dashboard/winners" },
        ...(semanticOn ? [{ key: "semantic.nav", href: "/dashboard/similar" }] : []),
        { key: "nav.stores", href: "/dashboard/stores" },
        { key: "nav.landers", href: "/dashboard/landers", badge: "NEW" },
        { key: "tiktok.title", href: "/dashboard/tiktok-shop" },
        { key: "ai.magic", href: "/dashboard/magic-ai" },
        { key: "trends.title", href: "/dashboard/trends" },
        { key: "nav.conversionFinder", href: "/dashboard/conversion-finder" },
        { key: "nav.stoppedAdvertisers", href: "/dashboard/stopped-advertisers" }
      ]
    },
    {
      groupKey: "nav.group.create",
      items: [
        { key: "nav.briefs", href: "/dashboard/briefs", badge: "AI" },
        { key: "nav.xray", href: "/dashboard/xray", badge: "LIVE" },
        { key: "nav.launcher", href: "/dashboard/launcher" },
        { key: "nav.myMeta", href: "/dashboard/my-meta" }
      ]
    },
    {
      groupKey: "nav.group.workspace",
      items: [
        { key: "savedAds.title", href: "/dashboard/saved-ads" },
        { key: "nav.connectAi", href: "/dashboard/connect-ai", badge: "MCP" },
        { key: "nav.account", href: "/dashboard/account" }
      ]
    }
  ];

  return (
    <DashboardLayoutClient
      user={{ id: user.id, email: user.email, name: user.name, role: user.role }}
      planName={effectivePlan.name}
      groups={groups}
    >
      {children}
    </DashboardLayoutClient>
  );
}
