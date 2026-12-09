import type { ScheduleItem, ValidationCheckResult } from "@/lib/schemas";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const MIN_DAY_MINUTES = 6 * 60; // 06:00
const MAX_DAY_MINUTES = 23 * 60 + 59; // 23:59

export function parseTimeToMinutes(hhmm: string): number | null {
  if (!TIME_REGEX.test(hhmm)) return null;
  const [hStr, mStr] = hhmm.split(":");
  const hours = Number(hStr);
  const minutes = Number(mStr);
  return hours * 60 + minutes;
}

export function validateScheduleTimes(
  schedule: ScheduleItem[]
): ValidationCheckResult {
  const warnings: string[] = [];

  if (schedule.length === 0) {
    return {
      name: "Schedule Integrity",
      passed: false,
      details: "Schedule has no items.",
      warnings,
    };
  }

  const parsed: Array<{ item: ScheduleItem; startMin: number; endMin: number }> = [];

  for (const item of schedule) {
    const startMin = parseTimeToMinutes(item.start);
    const endMin = parseTimeToMinutes(item.end);

    if (startMin === null || endMin === null) {
      return {
        name: "Schedule Integrity",
        passed: false,
        details: `Invalid time format in "${item.title}" (${item.start} - ${item.end}).`,
        warnings,
      };
    }

    if (startMin >= endMin) {
      return {
        name: "Schedule Integrity",
        passed: false,
        details: `Invalid duration in "${item.title}": start (${item.start}) must be before end (${item.end}).`,
        warnings,
      };
    }

    if (startMin < MIN_DAY_MINUTES || endMin > MAX_DAY_MINUTES) {
      return {
        name: "Schedule Integrity",
        passed: false,
        details: `"${item.title}" (${item.start}-${item.end}) falls outside sensible event hours (06:00–23:59).`,
        warnings,
      };
    }

    parsed.push({ item, startMin, endMin });
  }

  const sorted = [...parsed].sort((a, b) => a.startMin - b.startMin);

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startMin < prev.endMin) {
      return {
        name: "Schedule Integrity",
        passed: false,
        details: `Time overlap between "${prev.item.title}" (${prev.item.start}-${prev.item.end}) and "${curr.item.title}" (${curr.item.start}-${curr.item.end}).`,
        warnings,
      };
    }
  }

  return {
    name: "Schedule Integrity",
    passed: true,
    details: `${schedule.length} non-overlapping blocks from ${sorted[0].item.start} to ${sorted[sorted.length - 1].item.end}.`,
    warnings,
  };
}
