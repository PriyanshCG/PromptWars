import { z } from "zod";

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const EventInputSchema = z.object({
  eventType: z
    .string()
    .trim()
    .min(2, "Event type must be at least 2 characters")
    .max(80, "Event type must be 80 characters or fewer"),
  date: z
    .string()
    .regex(DATE_REGEX, "Date must be in YYYY-MM-DD format")
    .refine(
      (val) => val >= getTodayLocalDateString(),
      "Event date cannot be in the past"
    ),
  budgetInr: z.coerce
    .number()
    .int("Budget must be a whole number")
    .min(10, "Budget must be at least 10")
    .max(100_000_000, "Budget cannot exceed 10,00,00,000"),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).optional().default("INR"),
  guests: z.coerce
    .number()
    .int("Guest count must be a whole number")
    .min(1, "At least 1 guest is required")
    .max(5000, "Guest count cannot exceed 5,000"),
  venueType: z
    .enum(["indoor", "outdoor", "hybrid", "home", "campus", ""])
    .optional()
    .default(""),
  startTime: z
    .string()
    .refine((val) => val === "" || TIME_REGEX.test(val), {
      message: "Start time must be in HH:MM (24h) format",
    })
    .optional()
    .default(""),
  endTime: z
    .string()
    .refine((val) => val === "" || TIME_REGEX.test(val), {
      message: "End time must be in HH:MM (24h) format",
    })
    .optional()
    .default(""),
  notes: z
    .string()
    .trim()
    .max(1000, "Special notes must be 1,000 characters or fewer")
    .optional()
    .default(""),
  maxRevisionRounds: z
    .union([z.literal(1), z.literal(2)])
    .optional()
    .default(2),
});

export const PolishNotesInputSchema = z.object({
  notes: z
    .string()
    .trim()
    .min(10, "Enter at least 10 characters of notes to improve")
    .max(1000, "Notes must be 1,000 characters or fewer"),
  eventType: z.string().trim().max(80).optional().default(""),
  guests: z.coerce.number().int().min(1).max(5000).optional(),
  budget: z.coerce.number().int().min(500).max(100_000_000).optional(),
});

export const PolishNotesOutputSchema = z.object({
  improved: z
    .string()
    .trim()
    .min(5)
    .max(600, "Improved notes must be under 600 characters"),
});

export type EventInput = z.infer<typeof EventInputSchema>;

export const MastermindStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  assigned_to: z.literal("workhorse"),
  feeds: z.enum(["schedule", "budget", "checklist"]),
});

export const MastermindOutputSchema = z.object({
  steps: z.array(MastermindStepSchema).min(3).max(9),
  constraints: z.array(z.string().min(4)).min(2).max(3),
});

export type MastermindOutput = z.infer<typeof MastermindOutputSchema>;

export const ScheduleItemSchema = z.object({
  start: z.string().regex(TIME_REGEX, "Start must be HH:MM"),
  end: z.string().regex(TIME_REGEX, "End must be HH:MM"),
  title: z.string().min(2),
  owner: z.string().min(2),
});

export const BudgetCategorySchema = z.object({
  category: z.string().min(2),
  amount: z.number().int().nonnegative(),
  percent: z.number().min(0).max(100),
  rationale: z.string().min(4),
  isReserve: z.boolean().optional(),
});

export const ChecklistItemSchema = z.object({
  title: z.string().min(2),
  category: z.string().min(2),
  due: z.string().min(2),
  priority: z.enum(["high", "medium", "low"]),
});

export const WorkhorseOutputSchema = z.object({
  schedule: z.array(ScheduleItemSchema).min(3),
  budget: z.array(BudgetCategorySchema).min(3),
  checklist: z.array(ChecklistItemSchema).min(4),
});

export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type BudgetCategory = z.infer<typeof BudgetCategorySchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;
export type WorkhorseOutput = z.infer<typeof WorkhorseOutputSchema>;

export const DevilsAdvocateIssueSchema = z.object({
  severity: z.enum(["high", "medium", "low"]).catch("medium"),
  area: z.string().min(2).catch("logistics"),
  description: z.string().min(3),
  suggestedFix: z.string().min(3),
});

export const DevilsAdvocateOutputSchema = z.object({
  verdict: z.enum(["approve", "reject"]),
  summary: z.string().min(3),
  issues: z.array(DevilsAdvocateIssueSchema).default([]),
  residualRisks: z
    .array(z.string().min(2))
    .min(1)
    .max(5)
    .default(["Confirm vendor availability and weather backup."]),
});

export type DevilsAdvocateIssue = z.infer<typeof DevilsAdvocateIssueSchema>;
export type DevilsAdvocateOutput = z.infer<typeof DevilsAdvocateOutputSchema>;

export interface ValidationCheckResult {
  name: string;
  passed: boolean;
  details: string;
  warnings: string[];
}

export interface PlanValidationReport {
  allPassed: boolean;
  checks: ValidationCheckResult[];
  errors: string[];
  warnings: string[];
}

export type AgentId =
  | "mastermind"
  | "workhorse"
  | "validator"
  | "devils_advocate";

export type AgentStatus =
  | "idle"
  | "working"
  | "done"
  | "rejected"
  | "revising"
  | "error";

export interface AgentProgressEvent {
  type: "agent_update";
  agent: AgentId;
  status: AgentStatus;
  message: string;
  round: number;
  timestamp: string;
}

export interface ReviewRoundLog {
  round: number;
  validation: PlanValidationReport;
  review: DevilsAdvocateOutput;
}

export interface FinalPlanResult {
  id: string;
  createdAt: string;
  input: EventInput;
  mastermind: MastermindOutput;
  plan: WorkhorseOutput;
  validation: PlanValidationReport;
  reviewLog: ReviewRoundLog[];
  finalVerdict: "approved" | "approved_with_open_risks";
  openRisks: string[];
  roundsCompleted: number;
}

export type PlanStreamEvent =
  | AgentProgressEvent
  | { type: "final_plan"; data: FinalPlanResult }
  | { type: "error"; message: string };
