import { EventInputSchema, type EventInput, type FinalPlanResult } from "@/lib/schemas";

const ACTIVE_BRIEF_KEY = "agent-trio-active-brief-v1";
const SAVED_PLANS_KEY = "agent-trio-saved-plans-v1";

export function saveActiveBrief(input: EventInput): void {
  try {
    sessionStorage.setItem(ACTIVE_BRIEF_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveBrief(): EventInput | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_BRIEF_KEY);
    if (!raw) return null;
    const parsed = EventInputSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function loadSavedPlans(): FinalPlanResult[] {
  try {
    const raw = localStorage.getItem(SAVED_PLANS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as FinalPlanResult[];
  } catch {
    return [];
  }
}

export function savePlanToHistory(plan: FinalPlanResult): FinalPlanResult[] {
  const prev = loadSavedPlans();
  const next = [plan, ...prev.filter((p) => p.id !== plan.id)].slice(0, 10);
  try {
    localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearSavedPlans(): void {
  try {
    localStorage.removeItem(SAVED_PLANS_KEY);
  } catch {
    // Ignore
  }
}
