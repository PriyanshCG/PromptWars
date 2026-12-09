import { generateStructuredJson } from "@/lib/llm";
import { DEVILS_ADVOCATE_SYSTEM_PROMPT } from "@/lib/prompts/devils-advocate";
import {
  DevilsAdvocateOutputSchema,
  type DevilsAdvocateOutput,
  type EventInput,
  type PlanValidationReport,
  type WorkhorseOutput,
} from "@/lib/schemas";

export async function runDevilsAdvocate(params: {
  input: EventInput;
  plan: WorkhorseOutput;
  validation: PlanValidationReport;
  round: number;
}): Promise<DevilsAdvocateOutput> {
  const { input, plan, validation, round } = params;

  const userPrompt = `Audit this event plan (Review Round ${round}).
<event_brief_data>
${JSON.stringify(
  {
    eventType: input.eventType,
    date: input.date,
    budgetInr: input.budgetInr,
    guests: input.guests,
    venueType: input.venueType || "unspecified",
    startTime: input.startTime || "flexible",
    notes: input.notes || "none",
  },
  null,
  2
)}
</event_brief_data>

<deterministic_validator_report>
${JSON.stringify(validation, null, 2)}
</deterministic_validator_report>

<workhorse_plan>
${JSON.stringify(plan, null, 2)}
</workhorse_plan>`;

  return generateStructuredJson({
    systemPrompt: DEVILS_ADVOCATE_SYSTEM_PROMPT,
    userPrompt,
    schema: DevilsAdvocateOutputSchema,
    temperature: 0.3,
  });
}
