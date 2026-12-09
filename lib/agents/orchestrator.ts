import { runMastermind } from "./mastermind";
import { runWorkhorse } from "./workhorse";
import { runDevilsAdvocate } from "./devils-advocate";
import { runAllValidators } from "@/lib/validators";
import type {
  AgentId,
  AgentProgressEvent,
  AgentStatus,
  EventInput,
  FinalPlanResult,
  PlanValidationReport,
  ReviewRoundLog,
  WorkhorseOutput,
} from "@/lib/schemas";

const DEFAULT_MAX_REVISION_ROUNDS = 2;

export type ProgressEmitter = (event: AgentProgressEvent) => void;

function makeProgress(
  agent: AgentId,
  status: AgentStatus,
  message: string,
  round: number
): AgentProgressEvent {
  return {
    type: "agent_update",
    agent,
    status,
    message,
    round,
    timestamp: new Date().toISOString(),
  };
}

export async function runAgentPipeline(
  input: EventInput,
  emit: ProgressEmitter
): Promise<FinalPlanResult> {
  const maxRevisions = input.maxRevisionRounds ?? DEFAULT_MAX_REVISION_ROUNDS;
  // 1. Mastermind
  emit(
    makeProgress(
      "mastermind",
      "working",
      `Breaking down "${input.eventType}" for ${input.guests} guests into structured steps...`,
      1
    )
  );
  const mastermind = await runMastermind(input);
  emit(
    makeProgress(
      "mastermind",
      "done",
      `Created ${mastermind.steps.length} execution steps and ${mastermind.constraints.length} key constraints.`,
      1
    )
  );

  let currentPlan: WorkhorseOutput | undefined;
  let currentValidation: PlanValidationReport | undefined;
  let bestPlan: WorkhorseOutput | undefined;
  let bestValidation: PlanValidationReport | undefined;
  const reviewLog: ReviewRoundLog[] = [];

  const totalAttempts = 1 + maxRevisions; // Initial + 1 or 2 revisions

  for (let round = 1; round <= totalAttempts; round++) {
    const isRevision = round > 1;
    const prevRoundLog = reviewLog[reviewLog.length - 1];

    // 2. Workhorse
    emit(
      makeProgress(
        "workhorse",
        isRevision ? "revising" : "working",
        isRevision
          ? `Revision ${round - 1} of ${maxRevisions}: fixing ${prevRoundLog?.review.issues.length ?? 0} flagged issue(s)...`
          : "Drafting schedule, INR budget split, and preparation checklist...",
        round
      )
    );

    currentPlan = await runWorkhorse({
      input,
      mastermind,
      previousPlan: currentPlan,
      validationFeedback: prevRoundLog?.validation,
      daIssues: prevRoundLog?.review.issues,
    });

    emit(
      makeProgress(
        "workhorse",
        "done",
        `Drafted ${currentPlan.schedule.length} schedule blocks, ${currentPlan.budget.length} budget lines, and ${currentPlan.checklist.length} checklist items.`,
        round
      )
    );

    // 3. Deterministic Validators (pure TypeScript)
    emit(
      makeProgress(
        "validator",
        "working",
        "Running TypeScript checks on budget math, time overlaps, and essentials...",
        round
      )
    );
    currentValidation = runAllValidators(currentPlan, input);
    emit(
      makeProgress(
        "validator",
        currentValidation.allPassed ? "done" : "rejected",
        currentValidation.allPassed
          ? "All deterministic checks passed."
          : `Found ${currentValidation.errors.length} validation error(s).`,
        round
      )
    );

    // Track best plan so far (prefer one where allPassed is true, or fewest errors)
    if (
      !bestPlan ||
      !bestValidation ||
      (currentValidation.allPassed && !bestValidation.allPassed) ||
      currentValidation.errors.length <= bestValidation.errors.length
    ) {
      bestPlan = currentPlan;
      bestValidation = currentValidation;
    }

    // 4. Devil's Advocate
    emit(
      makeProgress(
        "devils_advocate",
        "working",
        `Auditing Round ${round} plan for overspending, timing clashes, and missed items...`,
        round
      )
    );
    let review;
    try {
      review = await runDevilsAdvocate({
        input,
        plan: currentPlan,
        validation: currentValidation,
        round,
      });
    } catch {
      review = {
        verdict: currentValidation.allPassed ? ("approve" as const) : ("reject" as const),
        summary: currentValidation.allPassed
          ? "Deterministic validators passed; approved with standard operational risks."
          : "Deterministic validators flagged issues that need revision.",
        issues: currentValidation.errors.map((err) => ({
          severity: "high" as const,
          area: "logistics",
          description: err,
          suggestedFix: "Adjust the schedule, budget, or checklist to satisfy this check.",
        })),
        residualRisks:
          currentValidation.warnings.length > 0
            ? currentValidation.warnings
            : ["Confirm vendor slots and power/AV backups ahead of the event."],
      };
    }

    // Enforce hard rule: if validators failed, verdict cannot be approve
    const effectiveVerdict =
      !currentValidation.allPassed && review.verdict === "approve"
        ? "reject"
        : review.verdict;

    const effectiveReview = {
      ...review,
      verdict: effectiveVerdict,
    };

    reviewLog.push({
      round,
      validation: currentValidation,
      review: effectiveReview,
    });

    if (effectiveVerdict === "approve") {
      emit(
        makeProgress(
          "devils_advocate",
          "done",
          `Approved on Round ${round}: ${effectiveReview.summary}`,
          round
        )
      );

      return {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        input,
        mastermind,
        plan: currentPlan,
        validation: currentValidation,
        reviewLog,
        finalVerdict: "approved",
        openRisks: effectiveReview.residualRisks,
        roundsCompleted: round,
      };
    }

    // Rejected
    const willRevise = round < totalAttempts;
    emit(
      makeProgress(
        "devils_advocate",
        "rejected",
        willRevise
          ? `Rejected (${effectiveReview.issues.length} issue(s)): sending back to Workhorse for revision ${round} of ${maxRevisions}.`
          : `Max revision rounds (${maxRevisions}) reached. Returning best plan with open risks labelled.`,
        round
      )
    );
  }

  // Fallback after max 2 revisions
  const lastLog = reviewLog[reviewLog.length - 1];
  const finalPlan = bestPlan!;
  const finalValidation = bestValidation!;

  const openRisks = [
    ...finalValidation.errors,
    ...(lastLog?.review.issues.map(
      (i) => `[${i.severity.toUpperCase()} · ${i.area}] ${i.description}`
    ) ?? []),
    ...(lastLog?.review.residualRisks ?? []),
  ];

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    input,
    mastermind,
    plan: finalPlan,
    validation: finalValidation,
    reviewLog,
    finalVerdict: "approved_with_open_risks",
    openRisks: Array.from(new Set(openRisks)),
    roundsCompleted: reviewLog.length,
  };
}
