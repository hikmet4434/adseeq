"use client";

import { useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

const KEY = "ui_theme";
const EVENT = "ui_theme_change";

export function useTheme(): [ThemeMode, (next: ThemeMode) => void, () => void] {
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(KEY) as ThemeMode | null;
    const initial: ThemeMode = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const onSync = () => {
      const latest = window.localStorage.getItem(KEY) as ThemeMode | null;
      const mode: ThemeMode = latest === "dark" ? "dark" : "light";
      setTheme(mode);
      document.documentElement.classList.toggle("dark", mode === "dark");
    };
    window.addEventListener(EVENT, onSync);
    return () => window.removeEventListener(EVENT, onSync);
  }, []);

  const updateTheme = (next: ThemeMode) => {
    setTheme(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(KEY, next);
      document.documentElement.classList.toggle("dark", next === "dark");
      window.dispatchEvent(new Event(EVENT));
    }
  };

  const toggleTheme = () => updateTheme(theme === "dark" ? "light" : "dark");

  return [theme, updateTheme, toggleTheme];
}
