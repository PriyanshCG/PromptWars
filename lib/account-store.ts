import { z } from "zod";
import type { BillingCycle } from "./plans.ts";
import type { FinalPlanResult } from "./schemas.ts";

export const ACCOUNTS_STORAGE_KEY = "trio:v1";
export const SESSION_STORAGE_KEY = "trio:session:v1";

export const SignUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be 60 characters or fewer"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
});

export const SignInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
});

export interface UsageRecord {
  date: string;
  count: number;
}

export interface DemoAccount {
  name: string;
  email: string;
  plan: "free" | "pro";
  billingCycle?: BillingCycle;
  usage: UsageRecord;
  history: FinalPlanResult[];
}

export interface TrioStore {
  accounts: Record<string, DemoAccount>;
  guestUsage: UsageRecord;
}

export function getLocalDateString(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizeUsage(
  usage: UsageRecord | undefined,
  today: string
): UsageRecord {
  if (!usage || usage.date !== today || typeof usage.count !== "number") {
    return { date: today, count: 0 };
  }
  return { date: today, count: Math.max(0, Math.floor(usage.count)) };
}

export function createEmptyStore(today = getLocalDateString()): TrioStore {
  return {
    accounts: {},
    guestUsage: { date: today, count: 0 },
  };
}
