"use client";

import { usePathname } from "next/navigation";
import { LangSwitch } from "@/components/LangSwitch";

export function PublicLangSwitch() {
  const pathname = usePathname() || "";
  if (
    pathname === "/" ||
    pathname === "/pricing" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/board/") ||
    pathname.startsWith("/brief/")
  ) {
    return null;
  }
  return (
    <div className="fixed top-4 right-4 z-50">
      <LangSwitch />
    </div>
  );
}
