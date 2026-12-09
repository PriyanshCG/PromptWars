import type {
  EventInput,
  PlanValidationReport,
  WorkhorseOutput,
} from "@/lib/schemas";
import { validateBudgetTotal } from "./budget";
import { validateScheduleTimes } from "./schedule";
import { validateChecklistCoverage } from "./checklist";
import { validatePerGuestCost } from "./per-guest";

export function runAllValidators(
  plan: WorkhorseOutput,
  input: EventInput
): PlanValidationReport {
  const checks = [
    validateBudgetTotal(plan.budget, input.budgetInr),
    validateScheduleTimes(plan.schedule),
    validateChecklistCoverage(plan.checklist, input.eventType),
    validatePerGuestCost(input.budgetInr, input.guests, input.eventType),
  ];

  const errors = checks
    .filter((check) => !check.passed)
    .map((check) => `${check.name}: ${check.details}`);

  const warnings = checks.flatMap((check) => check.warnings);

  return {
    allPassed: errors.length === 0,
    checks,
    errors,
    warnings,
  };
}
