"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { FREE_DAILY_LIMIT, type BillingCycle } from "@/lib/plans";
import {
  ACCOUNTS_STORAGE_KEY,
  getLocalDateString,
  normalizeUsage,
  type UsageRecord,
} from "@/lib/account-store";
import type { FinalPlanResult } from "@/lib/schemas";

interface LocalPlanData {
  plan: "free" | "pro";
  billingCycle: BillingCycle;
  usage: UsageRecord;
  history: FinalPlanResult[];
}

function defaultPlanData(today = getLocalDateString()): LocalPlanData {
  return {
    plan: "free",
    billingCycle: "monthly",
    usage: { date: today, count: 0 },
    history: [],
  };
}

function readLocalPlanData(): LocalPlanData {
  const today = getLocalDateString();
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return defaultPlanData(today);
    const parsed = JSON.parse(raw) as Partial<LocalPlanData>;
    return {
      plan: parsed.plan === "pro" ? "pro" : "free",
      billingCycle: parsed.billingCycle === "yearly" ? "yearly" : "monthly",
      usage: normalizeUsage(parsed.usage, today),
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 10) : [],
    };
  } catch {
    return defaultPlanData(today);
  }
}

function writeLocalPlanData(data: LocalPlanData): void {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export interface AccountContextValue {
  hydrated: boolean;
  plan: "free" | "pro";
  isPro: boolean;
  billingCycle: BillingCycle;
  usageCountToday: number;
  remainingToday: number | null;
  canCreatePlan: boolean;
  history: FinalPlanResult[];
  upgrade: (cycle?: BillingCycle) => { ok: boolean };
  downgrade: () => void;
  incrementUsage: () => void;
  addHistoryPlan: (planResult: FinalPlanResult) => void;
  clearData: () => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<LocalPlanData>(() =>
    defaultPlanData("1970-01-01")
  );

  const sync = useCallback(() => {
    setData(readLocalPlanData());
  }, []);

  useEffect(() => {
    sync();
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === ACCOUNTS_STORAGE_KEY || e.key === null) {
        sync();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [sync]);

  const plan: "free" | "pro" = hydrated && data.plan === "pro" ? "pro" : "free";
  const isPro = plan === "pro";
  const today = hydrated ? getLocalDateString() : "1970-01-01";
  const activeUsage = normalizeUsage(data.usage, today);
  const usageCountToday = activeUsage.count;
  const remainingToday = isPro
    ? null
    : Math.max(0, FREE_DAILY_LIMIT - usageCountToday);
  const canCreatePlan = isPro || usageCountToday < FREE_DAILY_LIMIT;

  const upgrade = useCallback((cycle: BillingCycle = "monthly") => {
    const current = readLocalPlanData();
    const next: LocalPlanData = { ...current, plan: "pro", billingCycle: cycle };
    writeLocalPlanData(next);
    setData(next);
    return { ok: true };
  }, []);

  const downgrade = useCallback(() => {
    const current = readLocalPlanData();
    const next: LocalPlanData = { ...current, plan: "free" };
    writeLocalPlanData(next);
    setData(next);
  }, []);

  const incrementUsage = useCallback(() => {
    const currentToday = getLocalDateString();
    const current = readLocalPlanData();
    const u = normalizeUsage(current.usage, currentToday);
    const next: LocalPlanData = {
      ...current,
      usage: { date: currentToday, count: u.count + 1 },
    };
    writeLocalPlanData(next);
    setData(next);
  }, []);

  const addHistoryPlan = useCallback((planResult: FinalPlanResult) => {
    const current = readLocalPlanData();
    const nextHistory = [
      planResult,
      ...current.history.filter((p) => p.id !== planResult.id),
    ].slice(0, 10);
    const next: LocalPlanData = { ...current, history: nextHistory };
    writeLocalPlanData(next);
    setData(next);
  }, []);

  const clearData = useCallback(() => {
    try {
      localStorage.removeItem(ACCOUNTS_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setData(defaultPlanData(getLocalDateString()));
  }, []);

  return (
    <AccountContext.Provider
      value={{
        hydrated,
        plan,
        isPro,
        billingCycle: data.billingCycle,
        usageCountToday,
        remainingToday,
        canCreatePlan,
        history: hydrated ? data.history : [],
        upgrade,
        downgrade,
        incrementUsage,
        addHistoryPlan,
        clearData,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error("useAccount must be used inside AccountProvider");
  }
  return ctx;
}
