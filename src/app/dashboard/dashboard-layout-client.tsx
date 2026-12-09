"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { DashboardMobileNav, type NavGroup } from "@/components/dashboard-mobile-nav";
import { LangSwitch } from "@/components/LangSwitch";
import { useT } from "@/lib/i18n";
import { CURRENCIES, useCurrency, type CurrencyCode } from "@/lib/use-currency";
import { useTheme } from "@/lib/use-theme";

type NotifItem = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

export function DashboardLayoutClient({
  user,
  planName,
  groups,
  children,
}: {
  user: { id: string; email: string; name: string | null; role: string };
  planName: string;
  groups: NavGroup[];
  children: React.ReactNode;
}) {
  const t = useT();
  const pathname = usePathname() || "";
  const router = useRouter();
  const [currency, setCurrency] = useCurrency();
  const [theme, , toggleTheme] = useTheme();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setNotifs(json.data || []);
      setUnreadCount(json.unreadCount || 0);
    } catch {
      // ignore transient network errors
    }
  }

  useEffect(() => {
    void fetchNotifications();
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setUnreadCount(0);
    setNotifs((cur) => cur.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  const flatItems = groups.flatMap((g) => g.items);
  const filteredNav = flatItems.filter((item) =>
    t(item.key).toLowerCase().includes(cmdQuery.toLowerCase()) ||
    item.href.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link href="/dashboard">
            <BrandLogo markClassName="h-8 w-8" />
          </Link>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
            v2.0
          </span>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.groupKey}>
              <div className="mb-1.5 px-3 text-[11px] font-black uppercase tracking-wider text-slate-400">
                {t(group.groupKey)}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        active
                          ? "bg-violet-50 text-violet-700"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="truncate">{t(item.key)}</span>
                      {item.badge && (
                        <span className="ml-2 shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {user.role === "ADMIN" && (
            <div className="pt-2">
              <Link
                href="/dashboard/admin"
                className={`block rounded-xl px-3 py-2 text-sm font-black ${
                  pathname.startsWith("/dashboard/admin")
                    ? "bg-violet-700 text-white"
                    : "bg-violet-50 text-violet-700 hover:bg-violet-100"
                }`}
              >
                {t("nav.admin")}
              </Link>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-2xl bg-slate-50 p-3 text-xs">
            <div className="truncate font-black">{user.name || user.email}</div>
            <div className="mt-0.5 flex items-center justify-between text-slate-500">
              <span>{planName}</span>
              <button
                type="button"
                onClick={logout}
                className="font-bold text-rose-600 hover:underline"
              >
                {t("nav.logout")}
              </button>
            </div>
          </div>
          {user.role !== "ADMIN" && (
            <Link
              href="/pricing"
              className="mt-2.5 block rounded-xl bg-violet-700 px-3 py-2 text-center text-xs font-black text-white hover:bg-violet-800"
            >
              {t("nav.upgrade")}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <Link href="/dashboard">
                <BrandLogo markClassName="h-8 w-8" showWordmark={false} />
              </Link>
            </div>
            <DashboardMobileNav isAdmin={user.role === "ADMIN"} groups={groups} />
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 sm:inline-flex"
            >
              <span>🔍</span>
              <span>{t("nav.commandSearch")}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Currency selector */}
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <LangSwitch />

            <button
              type="button"
              onClick={toggleTheme}
              title={t("nav.darkMode")}
              aria-label={t("nav.darkMode")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label={t("nav.notifications")}
                className="relative rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="ml-1 rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-black text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wide text-slate-500">
                      {t("nav.notifications")}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-bold text-violet-700 hover:underline"
                      >
                        {t("nav.markAllRead")}
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifs.length === 0 && (
                      <p className="py-4 text-center text-xs text-slate-400">
                        {t("nav.noNotifications")}
                      </p>
                    )}
                    {notifs.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "/dashboard"}
                        onClick={() => setNotifOpen(false)}
                        className={`block rounded-xl p-2.5 text-xs ${
                          n.readAt ? "bg-slate-50 text-slate-600" : "bg-violet-50/70 text-slate-900"
                        }`}
                      >
                        <div className="font-black">{n.title}</div>
                        <div className="mt-0.5 line-clamp-2 text-slate-500">{n.body}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>

      {/* Command Palette (Cmd/Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-start bg-slate-950/50 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && cmdQuery.trim().length >= 2 && filteredNav.length === 0) {
                  setCmdOpen(false);
                  router.push(`/dashboard/ads?q=${encodeURIComponent(cmdQuery.trim())}`);
                }
              }}
              placeholder={t("nav.commandSearch")}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
              {filteredNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setCmdOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                >
                  <span>{t(item.key)}</span>
                  <span className="text-xs text-slate-400">{item.href}</span>
                </Link>
              ))}
              {cmdQuery.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    router.push(`/dashboard/ads?q=${encodeURIComponent(cmdQuery.trim())}`);
                  }}
                  className="w-full rounded-xl bg-slate-950 px-3 py-2 text-left text-sm font-bold text-white"
                >
                  🔍 {t("ads.search")}: &ldquo;{cmdQuery.trim()}&rdquo;
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}