"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n";

const items = [
  ["Ads", "/dashboard/ads"], ["Kazananlar", "/dashboard/winners"], ["Stores", "/dashboard/stores"], ["Store Tracker", "/dashboard/store-tracker"],
  ["Saved Ads", "/dashboard/saved-ads"], ["TikTok Shop", "/dashboard/tiktok-shop"], ["Magic AI", "/dashboard/magic-ai"],
  ["Trends", "/dashboard/trends"], ["Ucuz Dönüşüm", "/dashboard/conversion-finder"], ["Brand Tracker", "/dashboard/brand-tracker"], ["Durmuş Reklamverenler", "/dashboard/stopped-advertisers"], ["Meta Hesabım", "/dashboard/my-meta"], ["Account", "/dashboard/account"]
];

export function DashboardMobileNav({ isAdmin, showSimilar = false }: { isAdmin: boolean; showSimilar?: boolean }) {
  const t = useT();
  const menu = showSimilar ? items.flatMap((item) => (item[1] === "/dashboard/winners" ? [item, ["Benzer Bul", "/dashboard/similar"]] : [item])) : items;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return <div className="lg:hidden"><button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="mobile-dashboard-nav" className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold">{open ? t("nav.close") : t("nav.menu")}</button>{open && <nav id="mobile-dashboard-nav" className="absolute inset-x-4 top-[72px] grid gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">{menu.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${pathname === href ? "bg-violet-50 text-violet-700" : "text-slate-700 hover:bg-slate-50"}`}>{label}</Link>)}{isAdmin && <Link href="/dashboard/admin" onClick={() => setOpen(false)} className="rounded-xl bg-slate-950 px-3 py-2 text-sm font-bold text-white">{t("nav.admin")}</Link>}</nav>}</div>;
}
