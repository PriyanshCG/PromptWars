"use client";

import { useAccount } from "@/lib/account";
import { PLANS } from "@/lib/plans";

export function usePlan() {
  const ctx = useAccount();
  return {
    hydrated: ctx.hydrated,
    plan: ctx.plan,
    planDef: ctx.isPro ? PLANS.pro : PLANS.free,
    isPro: ctx.isPro,
    usageCountToday: ctx.usageCountToday,
    remainingToday: ctx.remainingToday,
    canCreatePlan: ctx.canCreatePlan,
    upgradeToPro: () => ctx.upgrade("monthly"),
    switchToFree: ctx.downgrade,
    incrementUsage: ctx.incrementUsage,
  };
}
