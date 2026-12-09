import { generateStructuredJson } from "@/lib/llm";
import { WORKHORSE_SYSTEM_PROMPT } from "@/lib/prompts/workhorse";
import {
  WorkhorseOutputSchema,
  type DevilsAdvocateIssue,
  type EventInput,
  type MastermindOutput,
  type PlanValidationReport,
  type WorkhorseOutput,
} from "@/lib/schemas";

export async function runWorkhorse(params: {
  input: EventInput;
  mastermind: MastermindOutput;
  previousPlan?: WorkhorseOutput;
  validationFeedback?: PlanValidationReport;
  daIssues?: DevilsAdvocateIssue[];
}): Promise<WorkhorseOutput> {
  const { input, mastermind, previousPlan, validationFeedback, daIssues } =
    params;

  const isRevision = Boolean(previousPlan);

  const userPrompt = isRevision
    ? `Revise the previous event plan to fix ALL validation errors and Devil's Advocate issues below.
<event_brief_data>
${JSON.stringify(
  {
    eventType: input.eventType,
    date: input.date,
    exactTargetBudgetInr: input.budgetInr,
    guests: input.guests,
    venueType: input.venueType || "unspecified",
    startTime: input.startTime || "flexible",
    notes: input.notes || "none",
  },
  null,
  2
)}
</event_brief_data>

<mastermind_constraints>
${JSON.stringify(mastermind.constraints, null, 2)}
</mastermind_constraints>

<validator_errors>
${JSON.stringify(validationFeedback?.errors ?? [], null, 2)}
</validator_errors>

<devils_advocate_issues>
${JSON.stringify(daIssues ?? [], null, 2)}
</devils_advocate_issues>

<previous_plan>
${JSON.stringify(previousPlan, null, 2)}
</previous_plan>

Ensure the revised budget amounts are integers summing to EXACTLY ${input.budgetInr} INR, including a 5% to 10% Reserve category (isReserve: true), and all schedule times are non-overlapping HH:MM.`
    : `Execute Mastermind's steps for this event brief.
<event_brief_data>
${JSON.stringify(
  {
    eventType: input.eventType,
    date: input.date,
    exactTargetBudgetInr: input.budgetInr,
    guests: input.guests,
    venueType: input.venueType || "unspecified",
    startTime: input.startTime || "flexible",
    notes: input.notes || "none",
  },
  null,
  2
)}
</event_brief_data>

<mastermind_plan>
${JSON.stringify(mastermind, null, 2)}
</mastermind_plan>

Remember: budget category amounts MUST be integers summing to EXACTLY ${input.budgetInr} INR, with an explicit 5% to 10% Reserve line (isReserve: true).`;

  return generateStructuredJson({
    systemPrompt: WORKHORSE_SYSTEM_PROMPT,
    userPrompt,
    schema: WorkhorseOutputSchema,
    temperature: isRevision ? 0.25 : 0.4,
  });
}
