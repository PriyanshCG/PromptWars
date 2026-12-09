"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  AlertTriangle,
  Printer,
  RefreshCw,
  RotateCcw,
  IndianRupee,
  ListChecks,
  ShieldAlert,
  FileCheck2,
  Lock,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { NumberTicker } from "@/components/magic/number-ticker";
import type { FinalPlanResult } from "@/lib/schemas";
import { formatINR } from "@/lib/utils";

interface ResultViewProps {
  result: FinalPlanResult;
  onRegenerate: () => void;
  onReset: () => void;
  isRegenerating: boolean;
  isSample?: boolean;
  isPro?: boolean;
}

function buildPlainTextSummary(result: FinalPlanResult): string {
  const lines: string[] = [];
  lines.push("THE AGENT TRIO: EVENT PLAN");
  lines.push(`Event: ${result.input.eventType}`);
  lines.push(`Date: ${result.input.date}`);
  lines.push(`Guests: ${result.input.guests}`);
  lines.push(`Total Budget: ${formatINR(result.input.budgetInr)}`);
  lines.push(
    `Verdict: ${
      result.finalVerdict === "approved"
        ? "Approved"
        : "Approved with Open Risks"
    } (${result.roundsCompleted} round(s))`
  );
  lines.push("");
  lines.push("=== SCHEDULE ===");
  for (const item of result.plan.schedule) {
    lines.push(`${item.start} to ${item.end} | ${item.title} (${item.owner})`);
  }
  lines.push("");
  lines.push("=== BUDGET SPLIT (INR) ===");
  for (const b of result.plan.budget) {
    lines.push(
      `- ${b.category}${b.isReserve ? " [RESERVE]" : ""}: ${formatINR(
        b.amount
      )} (${b.percent.toFixed(1)}%) — ${b.rationale}`
    );
  }
  lines.push("");
  lines.push("=== CHECKLIST ===");
  for (const c of result.plan.checklist) {
    lines.push(
      `[ ] (${c.due}, ${c.priority.toUpperCase()}) ${c.title} [${c.category}]`
    );
  }
  lines.push("");
  lines.push("=== RISKS & NOTES ===");
  for (const r of result.openRisks) {
    lines.push(`- ${r}`);
  }
  return lines.join("\n");
}

export function ResultView({
  result,
  onRegenerate,
  onReset,
  isRegenerating,
  isSample = false,
  isPro = true,
}: ResultViewProps) {
  const upgradeHref = "/pricing?intent=pro";
  const upgradeLabel = "Upgrade to Pro (demo)";
  const [activeTab, setActiveTab] = useState("schedule");
  const [copied, setCopied] = useState(false);
  const [showUpgradeHint, setShowUpgradeHint] = useState(false);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [deletedMap, setDeletedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`agent-trio-checks-${result.id}`);
      if (saved) {
        setCheckedMap(JSON.parse(saved) as Record<string, boolean>);
      } else {
        setCheckedMap({});
      }
      const savedDeleted = localStorage.getItem(
        `agent-trio-deleted-${result.id}`
      );
      if (savedDeleted) {
        setDeletedMap(JSON.parse(savedDeleted) as Record<string, boolean>);
      } else {
        setDeletedMap({});
      }
    } catch {
      setCheckedMap({});
      setDeletedMap({});
    }
  }, [result.id]);

  function deleteChecklistItem(key: string) {
    setDeletedMap((prev) => {
      const next = { ...prev, [key]: true };
      try {
        localStorage.setItem(
          `agent-trio-deleted-${result.id}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
      return next;
    });
  }

  function toggleCheck(key: string) {
    setCheckedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(
          `agent-trio-checks-${result.id}`,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  const perGuest = Math.round(result.input.budgetInr / result.input.guests);
  const hasBudget =
    Array.isArray(result.plan.budget) && result.plan.budget.length > 0;
  const totalEstimatedBudget = result.plan.budget.reduce(
    (sum, b) => sum + b.amount,
    0
  );
  const reserveBudget = result.plan.budget
    .filter((b) => b.isReserve)
    .reduce((sum, b) => sum + b.amount, 0);
  const remainingAfterAllocated = Math.max(
    0,
    result.input.budgetInr - (totalEstimatedBudget - reserveBudget)
  );
  const maxBudgetAmount = Math.max(
    ...result.plan.budget.map((b) => b.amount),
    1
  );

  // Plan Health Metrics
  const validatorsPassed = result.validation.checks.filter(
    (c) => c.passed
  ).length;
  const validatorsTotal = result.validation.checks.length;
  const totalIssuesFound = result.reviewLog.reduce(
    (sum, r) => sum + r.review.issues.length,
    0
  );
  const lastRoundIssues =
    result.reviewLog[result.reviewLog.length - 1]?.review.issues.length ?? 0;
  const issuesFixed = Math.max(0, totalIssuesFound - lastRoundIssues);

  const groupedChecklist = useMemo(() => {
    const groups = new Map<
      string,
      Array<{ item: (typeof result.plan.checklist)[number]; index: number }>
    >();
    result.plan.checklist.forEach((item, index) => {
      if (deletedMap[`${result.id}-${index}`]) return;
      const dueKey = item.due.trim() || "General";
      const list = groups.get(dueKey) ?? [];
      list.push({ item, index });
      groups.set(dueKey, list);
    });
    return Array.from(groups.entries());
  }, [result.plan.checklist, result.id, deletedMap]);

  const activeChecklistItems = result.plan.checklist.filter(
    (_, idx) => !deletedMap[`${result.id}-${idx}`]
  );
  const completedCount = result.plan.checklist.filter(
    (_, idx) =>
      !deletedMap[`${result.id}-${idx}`] && checkedMap[`${result.id}-${idx}`]
  ).length;
  const checklistRatio =
    activeChecklistItems.length > 0
      ? completedCount / activeChecklistItems.length
      : 0;

  return (
    <section aria-label="Event Plan Results" className="space-y-5">
      {/* Plan Health & Action Header */}
      <SpotlightCard className="p-5 sm:p-6 print-break-inside-avoid">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {isSample && (
                <Badge variant="warning">Sample (not generated live)</Badge>
              )}
              {result.finalVerdict === "approved" ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approved by Devil&apos;s Advocate
                </Badge>
              ) : (
                <Badge variant="warning">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Approved with Open Risks
                </Badge>
              )}
              <Badge variant="neutral">
                {result.roundsCompleted} Review Round
                {result.roundsCompleted > 1 ? "s" : ""}
              </Badge>
            </div>
            <h2 className="print-title font-display text-2xl uppercase text-ink sm:text-4xl">
              {result.input.eventType}
            </h2>
            <p className="font-body text-sm text-stone tabular-nums">
              {result.input.date}, {result.input.guests.toLocaleString("en-IN")}{" "}
              guests, {formatINR(result.input.budgetInr)} total (
              {formatINR(perGuest)} per guest)
            </p>
          </div>

          <div className="no-print flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              aria-label="Copy plan as text"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Text
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isPro) {
                  window.print();
                } else {
                  setShowUpgradeHint((prev) => !prev);
                }
              }}
              aria-label="Print or save event plan as PDF"
            >
              {!isPro && <Lock className="h-3 w-3 text-accent" />}
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
              {!isPro && <Badge variant="accent">Pro</Badge>}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onRegenerate}
              disabled={isRegenerating}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isRegenerating ? "animate-spin" : ""
                }`}
              />
              Regenerate
            </Button>
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              New plan
            </Button>
          </div>
        </div>

        {/* Plan Health Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-subtle pt-4 sm:grid-cols-4">
          <div className="patch-badge p-3">
            <p className="font-mono text-[13px] text-stone">
              Validators passed
            </p>
            <p className="mt-0.5 font-body text-xl font-bold text-ink tabular-nums">
              {validatorsPassed}/{validatorsTotal}
            </p>
          </div>
          <div className="patch-badge p-3">
            <p className="font-mono text-[13px] text-stone">
              Issues found
            </p>
            <p className="mt-0.5 font-body text-xl font-bold text-ink tabular-nums">
              {totalIssuesFound}
            </p>
          </div>
          <div className="patch-badge p-3">
            <p className="font-mono text-[13px] text-stone">
              Issues fixed
            </p>
            <p className="mt-0.5 font-body text-xl font-bold text-workhorse tabular-nums">
              {issuesFixed}
            </p>
          </div>
          <div className="patch-badge p-3">
            <p className="font-mono text-[13px] text-stone">
              Remaining risks
            </p>
            <p className="mt-0.5 font-body text-xl font-bold text-mastermind tabular-nums">
              {result.openRisks.length}
            </p>
          </div>
        </div>

        {showUpgradeHint && !isPro && (
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-soft p-3 text-xs text-ink">
            <span>
              Print / PDF export, full review logs, and saved history are
              available on Pro (demo, no payment taken).
            </span>
            <Link
              href={upgradeHref}
              className="font-semibold text-accent hover:underline"
            >
              {upgradeLabel}
            </Link>
          </div>
        )}
      </SpotlightCard>

      {/* 5 Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="no-print w-full sm:w-auto">
          <TabsTrigger value="schedule">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Schedule ({result.plan.schedule.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="budget">
            <span className="inline-flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5" />
              Budget ({result.plan.budget.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="checklist">
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5" />
              Checklist ({completedCount}/{activeChecklistItems.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="review">
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-3.5 w-3.5" />
              Review Log ({result.reviewLog.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="risks">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5" />
              Risks ({result.openRisks.length})
            </span>
          </TabsTrigger>
        </TabsList>

        {/* SCHEDULE TAB */}
        <TabsContent value="schedule">
          <SpotlightCard>
            <CardHeader>
              <h3 className="font-display text-lg font-semibold text-ink">
                Run-of-Show Timeline
              </h3>
              <p className="text-xs text-stone">
                Verified non-overlapping blocks for {result.input.date}
              </p>
            </CardHeader>
            <CardContent className="p-5">
              <ol className="relative space-y-4 border-l-2 border-subtle pl-5">
                {result.plan.schedule.map((item, idx) => (
                  <motion.li
                    key={`${item.start}-${idx}`}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.04 }}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-accent"
                    />
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold text-accent tabular-nums">
                          {item.start} to {item.end}
                        </p>
                        <p className="text-sm font-semibold text-ink">
                          {item.title}
                        </p>
                      </div>
                      <Badge variant="neutral" className="w-fit">
                        {item.owner}
                      </Badge>
                    </div>
                  </motion.li>
                ))}
              </ol>
            </CardContent>
          </SpotlightCard>
        </TabsContent>

        {/* BUDGET TAB */}
        <TabsContent value="budget" className="print:hidden">
          <SpotlightCard>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    INR Budget Split
                  </h3>
                  <p className="text-xs text-stone">
                    Includes explicit 5% to 10% reserve, {formatINR(perGuest)}{" "}
                    per guest
                  </p>
                </div>
                <span className="font-display text-lg font-semibold text-ink">
                  <NumberTicker value={result.input.budgetInr} currency />
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 p-5">
              {result.plan.budget.map((cat, idx) => {
                const scaleRatio = Math.max(0.08, cat.amount / maxBudgetAmount);
                return (
                  <motion.div
                    key={`${cat.category}-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.05 }}
                    className="space-y-1.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {cat.category}
                        </span>
                        {cat.isReserve && (
                          <Badge variant="success">Reserve</Badge>
                        )}
                      </div>
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        <NumberTicker value={cat.amount} currency />{" "}
                        <span className="text-xs font-normal text-stone">
                          ({cat.percent.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: scaleRatio }}
                        transition={{
                          duration: 0.45,
                          delay: idx * 0.05,
                          ease: "easeOut",
                        }}
                        className={`h-full w-full origin-left rounded-full ${
                          cat.isReserve ? "bg-success" : "bg-accent"
                        }`}
                      />
                    </div>
                    <p className="text-xs text-stone">{cat.rationale}</p>
                  </motion.div>
                );
              })}
            </CardContent>
          </SpotlightCard>
        </TabsContent>

        {/* CHECKLIST TAB */}
        <TabsContent value="checklist">
          <SpotlightCard>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Preparation Checklist
                  </h3>
                  <p className="text-xs text-stone">
                    Grouped by due date, progress saved locally
                  </p>
                </div>
                <Badge variant="neutral" className="tabular-nums">
                  {completedCount} of {activeChecklistItems.length} done
                </Badge>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  animate={{ scaleX: checklistRatio }}
                  transition={{ duration: 0.25 }}
                  className="h-full w-full origin-left rounded-full bg-success"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-6 p-5">
              {groupedChecklist.map(([due, entries]) => (
                <div key={due} className="space-y-2.5">
                  <h4 className="text-xs font-bold text-accent">{due}</h4>
                  <div className="space-y-2">
                    {entries.map(({ item, index }) => {
                      const checkKey = `${result.id}-${index}`;
                      const isChecked = Boolean(checkedMap[checkKey]);
                      return (
                        <div
                          key={checkKey}
                          className={`flex min-h-[44px] items-start gap-3 rounded-lg border p-3 transition-colors ${
                            isChecked
                              ? "border-subtle bg-canvas opacity-75"
                              : "border-subtle bg-surface hover:border-ink/25"
                          }`}
                        >
                          <label className="flex flex-1 cursor-pointer items-start gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleCheck(checkKey)}
                              className="mt-0.5 h-4 w-4 rounded border-subtle accent-accent"
                            />
                            <div className="flex-1 space-y-1">
                              <p
                                className={`text-sm font-medium ${
                                  isChecked
                                    ? "line-through text-stone"
                                    : "text-ink"
                                }`}
                              >
                                {item.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="neutral">{item.category}</Badge>
                                <Badge
                                  variant={
                                    item.priority === "high"
                                      ? "danger"
                                      : item.priority === "medium"
                                      ? "warning"
                                      : "neutral"
                                  }
                                >
                                  {item.priority}
                                </Badge>
                              </div>
                            </div>
                          </label>
                          <button
                            type="button"
                            onClick={() => deleteChecklistItem(checkKey)}
                            aria-label={`Delete ${item.title}`}
                            className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </SpotlightCard>
        </TabsContent>

        {/* REVIEW LOG TAB */}
        <TabsContent value="review">
          <SpotlightCard>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Devil&apos;s Advocate Audit History
                  </h3>
                  <p className="text-xs text-stone">
                    {isPro
                      ? "What was flagged, rejected, and resolved across rounds"
                      : "Summary view on Free plan"}
                  </p>
                </div>
                {!isPro && (
                  <Link href="/pricing">
                    <Badge variant="accent">
                      <Lock className="h-3 w-3" />
                      Pro for full log
                    </Badge>
                  </Link>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {result.reviewLog.map((entry) => (
                <div
                  key={entry.round}
                  className="rounded-lg border border-subtle p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">
                      Round {entry.round}
                    </span>
                    <Badge
                      variant={
                        entry.review.verdict === "approve"
                          ? "success"
                          : "danger"
                      }
                    >
                      {entry.review.verdict.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs text-stone">{entry.review.summary}</p>
                  {isPro && entry.review.issues.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {entry.review.issues.map((issue, idx) => (
                        <li
                          key={idx}
                          className="rounded-md bg-danger-soft px-3 py-2 text-xs text-ink"
                        >
                          <span className="font-semibold text-danger">
                            [{issue.severity.toUpperCase()} | {issue.area}]
                          </span>{" "}
                          {issue.description}{" "}
                          <span className="text-stone">
                            Fix: {issue.suggestedFix}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              {!isPro && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-subtle bg-canvas p-3 text-xs text-stone">
                  <span>
                    Upgrade to Pro (demo) to inspect item-level issues and
                    suggested fixes.
                  </span>
                  <Link
                    href={upgradeHref}
                    className="font-semibold text-accent hover:underline"
                  >
                    {upgradeLabel}
                  </Link>
                </div>
              )}
            </CardContent>
          </SpotlightCard>
        </TabsContent>

        {/* RISKS TAB */}
        <TabsContent value="risks">
          <div className="space-y-4">
            <SpotlightCard>
              <CardHeader>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Deterministic TypeScript Checks
                </h3>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
                {result.validation.checks.map((check) => (
                  <div
                    key={check.name}
                    className="rounded-lg border border-subtle bg-canvas p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {check.name}
                      </span>
                      <Badge variant={check.passed ? "success" : "danger"}>
                        {check.passed ? "Pass" : "Fail"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-stone">{check.details}</p>
                  </div>
                ))}
              </CardContent>
            </SpotlightCard>

            <SpotlightCard>
              <CardHeader>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {result.finalVerdict === "approved"
                    ? "Residual Risks to Monitor"
                    : "Open & Residual Risks"}
                </h3>
              </CardHeader>
              <CardContent className="p-5">
                <ul className="space-y-2 text-sm text-ink">
                  {result.openRisks.map((risk, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-subtle bg-canvas p-3"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </SpotlightCard>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dedicated A4 Print Sections: Run-of-Show (if another tab is active) + Budget Breakdown */}
      {activeTab !== "schedule" && result.plan.schedule.length > 0 && (
        <div className="hidden print:block print-break-inside-avoid rounded-xl border border-subtle p-5">
          <div className="border-b border-subtle pb-3 mb-4">
            <h3 className="font-display text-lg font-semibold text-ink">
              Run-of-Show Timeline
            </h3>
            <p className="text-xs text-stone">
              Verified non-overlapping blocks for {result.input.date}
            </p>
          </div>
          <ol className="relative space-y-3 border-l-2 border-subtle pl-5">
            {result.plan.schedule.map((item, idx) => (
              <li
                key={`print-sched-${item.start}-${idx}`}
                className="relative print-break-inside-avoid"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-accent tabular-nums">
                      {item.start} to {item.end}
                    </p>
                    <p className="text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                  </div>
                  <Badge variant="neutral">{item.owner}</Badge>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {hasBudget && (
        <div className="hidden print:block print-break-inside-avoid rounded-xl border border-subtle p-5">
          <div className="flex items-start justify-between gap-4 border-b border-subtle pb-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-ink">
                Budget Breakdown
              </h3>
              <p className="text-xs text-stone">
                Actual planned allocations for{" "}
                {result.input.guests.toLocaleString("en-IN")} guests (
                {formatINR(perGuest)} per guest)
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className="font-mono text-[11px] uppercase text-stone">
                Total Estimated Budget
              </p>
              <p className="font-display text-lg font-bold text-ink">
                {formatINR(totalEstimatedBudget)}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-subtle font-mono text-[11px] uppercase text-stone">
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Rationale</th>
                <th className="py-2 pr-3 text-right">Share</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {result.plan.budget.map((cat, idx) => (
                <tr
                  key={`print-budget-${cat.category}-${idx}`}
                  className="border-b border-subtle/60 print-break-inside-avoid"
                >
                  <td className="py-2 pr-3 font-semibold text-ink">
                    {cat.category}
                    {cat.isReserve ? " (Reserve)" : ""}
                  </td>
                  <td className="py-2 pr-3 text-stone">{cat.rationale}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-stone">
                    {cat.percent.toFixed(1)}%
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums text-ink">
                    {formatINR(cat.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-subtle pt-3 text-xs tabular-nums">
            <div>
              <span className="font-mono text-[11px] uppercase text-stone block">
                Total Estimated
              </span>
              <span className="font-semibold text-ink">
                {formatINR(totalEstimatedBudget)}
              </span>
            </div>
            <div>
              <span className="font-mono text-[11px] uppercase text-stone block">
                Cost Per Guest
              </span>
              <span className="font-semibold text-ink">
                {formatINR(perGuest)}
              </span>
            </div>
            <div>
              <span className="font-mono text-[11px] uppercase text-stone block">
                {reserveBudget > 0 ? "Reserve / Remaining" : "Remaining Budget"}
              </span>
              <span className="font-semibold text-ink">
                {formatINR(
                  reserveBudget > 0 ? reserveBudget : remainingAfterAllocated
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
