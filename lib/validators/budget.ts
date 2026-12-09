import type { BudgetCategory, ValidationCheckResult } from "@/lib/schemas";

const RESERVE_PATTERN = /\b(reserve|contingency|buffer|emergency)\b/i;

export function validateBudgetTotal(
  budget: BudgetCategory[],
  targetBudgetInr: number
): ValidationCheckResult {
  const warnings: string[] = [];

  if (budget.length === 0) {
    return {
      name: "Budget Total & Reserve",
      passed: false,
      details: "Budget list is empty.",
      warnings,
    };
  }

  const totalAmount = budget.reduce((sum, item) => sum + item.amount, 0);
  if (totalAmount !== targetBudgetInr) {
    const diff = totalAmount - targetBudgetInr;
    return {
      name: "Budget Total & Reserve",
      passed: false,
      details: `Budget sum (₹${totalAmount.toLocaleString("en-IN")}) does not equal target budget (₹${targetBudgetInr.toLocaleString("en-IN")}), difference: ${diff > 0 ? "+" : ""}₹${diff.toLocaleString("en-IN")}.`,
      warnings,
    };
  }

  const reserveItems = budget.filter(
    (item) => item.isReserve === true || RESERVE_PATTERN.test(item.category)
  );

  if (reserveItems.length === 0) {
    return {
      name: "Budget Total & Reserve",
      passed: false,
      details:
        "Missing an explicit 5% to 10% Reserve / Contingency line item.",
      warnings,
    };
  }

  const reserveAmount = reserveItems.reduce((sum, item) => sum + item.amount, 0);
  const reservePercent = (reserveAmount / targetBudgetInr) * 100;

  if (reservePercent < 4.5 || reservePercent > 10.5) {
    return {
      name: "Budget Total & Reserve",
      passed: false,
      details: `Reserve allocation is ${reservePercent.toFixed(1)}% (₹${reserveAmount.toLocaleString("en-IN")}), which must be between 5% and 10% of the total budget.`,
      warnings,
    };
  }

  const percentSum = budget.reduce((sum, item) => sum + item.percent, 0);
  if (Math.abs(percentSum - 100) > 1.5) {
    warnings.push(
      `Category percentages sum to ${percentSum.toFixed(1)}% instead of 100%.`
    );
  }

  return {
    name: "Budget Total & Reserve",
    passed: true,
    details: `Exact match at ₹${targetBudgetInr.toLocaleString("en-IN")} with ${reservePercent.toFixed(1)}% explicit reserve.`,
    warnings,
  };
}
