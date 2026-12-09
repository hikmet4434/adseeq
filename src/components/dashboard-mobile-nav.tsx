"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n";

export type NavGroup = {
  groupKey: string;
  items: Array<{ key: string; href: string; badge?: string }>;
};

export function DashboardMobileNav({
  isAdmin,
  groups,
}: {
  isAdmin: boolean;
  groups: NavGroup[];
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-dashboard-nav"
        className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
      >
        {open ? t("nav.close") : t("nav.menu")}
      </button>
      {open && (
        <nav
          id="mobile-dashboard-nav"
          className="fixed inset-x-4 top-[72px] z-50 max-h-[78vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
        >
          {groups.map((group) => (
            <div key={group.groupKey} className="mb-3">
              <div className="mb-1 px-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
                {t(group.groupKey)}
              </div>
              <div className="grid gap-1">
                {group.items.map((item) => {
                  const active = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold ${
                        active ? "bg-violet-50 text-violet-700" : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{t(item.key)}</span>
                      {item.badge && (
                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
          {isAdmin && (
            <Link
              href="/dashboard/admin"
              onClick={() => setOpen(false)}
              className="mt-2 block rounded-xl bg-slate-950 px-3 py-2 text-center text-sm font-bold text-white"
            >
              {t("nav.admin")}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
