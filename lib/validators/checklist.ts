import type { ChecklistItem, ValidationCheckResult } from "@/lib/schemas";

const ESSENTIAL_DOMAINS: Array<{ label: string; pattern: RegExp }> = [
  {
    label: "venue or space setup",
    pattern: /\b(venue|space|hall|room|seating|stage|decor|layout|permit)\b/i,
  },
  {
    label: "food or refreshments",
    pattern: /\b(food|catering|refreshment|snack|dinner|lunch|beverage|water|cake|tea|coffee)\b/i,
  },
  {
    label: "equipment, AV, or logistics",
    pattern: /\b(av|audio|mic|sound|projector|wifi|power|equipment|kit|print|badge|signage|registration)\b/i,
  },
  {
    label: "safety, backup, or guest coordination",
    pattern: /\b(safety|first aid|backup|contingency|volunteer|usher|guest|rsvp|invite|cleanup|security)\b/i,
  },
];

export function validateChecklistCoverage(
  checklist: ChecklistItem[],
  eventType: string
): ValidationCheckResult {
  const warnings: string[] = [];

  if (checklist.length < 4) {
    return {
      name: "Checklist Coverage",
      passed: false,
      details: `Checklist has only ${checklist.length} items; at least 4 actionable items are required for ${eventType}.`,
      warnings,
    };
  }

  const combinedText = checklist
    .map((item) => `${item.title} ${item.category}`)
    .join(" ");

  const missingDomains = ESSENTIAL_DOMAINS.filter(
    (domain) => !domain.pattern.test(combinedText)
  ).map((d) => d.label);

  if (missingDomains.length >= 2) {
    return {
      name: "Checklist Coverage",
      passed: false,
      details: `Checklist for "${eventType}" is missing essentials: ${missingDomains.join(", ")}.`,
      warnings,
    };
  }

  if (missingDomains.length === 1) {
    warnings.push(
      `Consider adding a checklist item covering ${missingDomains[0]}.`
    );
  }

  return {
    name: "Checklist Coverage",
    passed: true,
    details: `${checklist.length} tasks covering core essentials for ${eventType}.`,
    warnings,
  };
}
