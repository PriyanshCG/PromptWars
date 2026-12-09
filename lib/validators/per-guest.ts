import type { ValidationCheckResult } from "@/lib/schemas";

export function validatePerGuestCost(
  budgetInr: number,
  guests: number,
  eventType: string
): ValidationCheckResult {
  const warnings: string[] = [];
  const perGuest = Math.round(budgetInr / guests);

  if (perGuest < 100) {
    warnings.push(
      `Tight per-guest budget (₹${perGuest.toLocaleString("en-IN")}/guest for ${guests} guests). Prioritize essentials and free/campus resources for ${eventType}.`
    );
  } else if (perGuest > 25000) {
    warnings.push(
      `High per-guest budget (₹${perGuest.toLocaleString("en-IN")}/guest). Ensure luxury/venue allocations are justified.`
    );
  }

  return {
    name: "Per-Guest Cost Sanity",
    passed: true,
    details: `₹${perGuest.toLocaleString("en-IN")} per guest across ${guests} guests.`,
    warnings,
  };
}
