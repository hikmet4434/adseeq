"use client";

import { useEffect, useState } from "react";

export type CurrencyCode = "EUR" | "USD" | "GBP" | "TRY";

const KEY = "ui_currency";
const EVENT = "ui_currency_change";

const RATES_FROM_EUR: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.85,
  TRY: 38.5
};

const SYMBOLS: Record<CurrencyCode, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  TRY: "₺"
};

export const CURRENCIES: CurrencyCode[] = ["EUR", "USD", "GBP", "TRY"];

export function convertFromEur(amountEur: number, currency: CurrencyCode): number {
  return amountEur * (RATES_FROM_EUR[currency] ?? 1);
}

export function formatMoney(
  amountEur: number | null | undefined,
  currency: CurrencyCode = "EUR",
  options: { compact?: boolean; decimals?: number } = {}
): string {
  if (amountEur === null || amountEur === undefined || !Number.isFinite(amountEur)) return "—";
  const converted = convertFromEur(amountEur, currency);
  const symbol = SYMBOLS[currency] || "€";
  if (options.compact && Math.abs(converted) >= 1000) {
    if (Math.abs(converted) >= 1_000_000) return `${symbol}${(converted / 1_000_000).toFixed(1)}M`;
    return `${symbol}${(converted / 1_000).toFixed(1)}K`;
  }
  const decimals = options.decimals ?? (Math.abs(converted) < 100 && !Number.isInteger(converted) ? 2 : 0);
  return `${symbol}${converted.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

export function useCurrency(): [CurrencyCode, (next: CurrencyCode) => void] {
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(KEY) as CurrencyCode | null;
    if (saved && CURRENCIES.includes(saved)) setCurrency(saved);

    const onSync = () => {
      const latest = window.localStorage.getItem(KEY) as CurrencyCode | null;
      if (latest && CURRENCIES.includes(latest)) setCurrency(latest);
    };
    window.addEventListener(EVENT, onSync);
    return () => window.removeEventListener(EVENT, onSync);
  }, []);

  const updateCurrency = (next: CurrencyCode) => {
    setCurrency(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(KEY, next);
      window.dispatchEvent(new Event(EVENT));
    }
  };

  return [currency, updateCurrency];
}
