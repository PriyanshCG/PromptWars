import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; locale: string; label: string; min: number; step: number }
> = {
  INR: { symbol: "₹", locale: "en-IN", label: "INR (₹)", min: 500, step: 500 },
  USD: { symbol: "$", locale: "en-US", label: "USD ($)", min: 10, step: 50 },
  EUR: { symbol: "€", locale: "de-DE", label: "EUR (€)", min: 10, step: 50 },
  GBP: { symbol: "£", locale: "en-GB", label: "GBP (£)", min: 10, step: 50 },
};

/**
 * Formats an amount in the chosen currency (defaults to INR).
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = "INR"
): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.INR;
  return new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/**
 * Formats an amount in Indian Rupees (e.g. ₹1,50,000).
 */
export function formatINR(amount: number): string {
  return formatCurrency(amount, "INR");
}

/**
 * Formats plain number with Indian grouping (e.g. 1,50,000).
 */
export function formatIndianNumber(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
