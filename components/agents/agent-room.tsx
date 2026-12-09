"use client";

import dynamic from "next/dynamic";
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import type {
  AgentId,
  AgentProgressEvent,
  AgentStatus,
  FinalPlanResult,
} from "@/lib/schemas";

const BorderBeam = dynamic(
  () => import("border-beam").then((m) => m.BorderBeam),
  { ssr: false }
);
const ThinkingOrb = dynamic(
  () => import("thinking-orbs").then((m) => m.ThinkingOrb),
  { ssr: false }
);
const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

interface AgentRoomProps {
  events: AgentProgressEvent[];
  currentRound: number;
  isRunning: boolean;
  result?: FinalPlanResult | null;
}

const AGENT_META: Record<
  "mastermind" | "workhorse" | "devils_advocate",
  {
    name: string;
    role: string;
    idleHint: string;
    avatarType: "star" | "droid" | "alien";
    avatarColor: string;
    beamVariant: "sunset" | "ocean" | "colorful";
    orbState: "solving" | "composing" | "searching";
    stitchClass: string;
    seed: number;
  }
> = {
  mastermind: {
    name: "Mastermind",
    role: "Strategist",
    idleHint: "Breaks your event brief into ordered steps and constraints.",
    avatarType: "star",
    avatarColor: "#F4A62A",
    beamVariant: "sunset",
    orbState: "solving",
    stitchClass: "stitch-saffron",
    seed: 0.1,
  },
  workhorse: {
    name: "Workhorse",
    role: "Builder",
    idleHint: "Drafts the schedule, INR budget split, and preparation checklist.",
    avatarType: "droid",
    avatarColor: "#3FD9B0",
    beamVariant: "ocean",
    orbState: "composing",
    stitchClass: "stitch-mint",
    seed: 0.45,
  },
  devils_advocate: {
    name: "Devil's Advocate",
    role: "Critic",
    idleHint: "Audits for overspending, time clashes, and missing essentials.",
    avatarType: "alien",
    avatarColor: "#FF5B3A",
    beamVariant: "colorful",
    orbState: "searching",
    stitchClass: "stitch-vermilion",
    seed: 0.8,
  },
};

function getLatestStatus(
  events: AgentProgressEvent[],
  agent: AgentId
): { status: AgentStatus; message: string } {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].agent === agent) {
      return { status: events[i].status, message: events[i].message };
    }
  }
  return { status: "idle", message: "" };
}

function getAvatarState(
  agentKey: "mastermind" | "workhorse" | "devils_advocate",
  status: AgentStatus,
  isRunning: boolean,
  isApproved: boolean
): "working" | "default" | "sleeping" {
  if (isApproved) return "default";
  if (status === "working" || status === "revising") return "working";
  if (agentKey === "devils_advocate" && status === "rejected") return "working";
  if (isRunning && (status === "idle" || status === "done")) return "sleeping";
  if (!isRunning && status === "idle") return "sleeping";
  return "default";
}

function StatusBadge({
  status,
  orbState,
}: {
  status: AgentStatus;
  orbState: "solving" | "composing" | "searching";
}) {
  switch (status) {
    case "working":
      return (
        <Badge variant="accent">
          <LibraryErrorBoundary fallback={<Loader2 className="h-3 w-3 animate-spin" />}>
            <ThinkingOrb state={orbState} size={20} theme="dark" />
          </LibraryErrorBoundary>
          Thinking…
        </Badge>
      );
    case "revising":
      return (
        <Badge variant="warning">
          <LibraryErrorBoundary fallback={<Loader2 className="h-3 w-3 animate-spin" />}>
            <ThinkingOrb state={orbState} size={20} theme="dark" />
          </LibraryErrorBoundary>
          Revising…
        </Badge>
      );
    case "done":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Done
        </Badge>
      );
    case "rejected":
      return (
        <Badge variant="danger">
          <AlertTriangle className="h-3 w-3" />
          Rejected
        </Badge>
      );
    case "error":
      return <Badge variant="danger">Error</Badge>;
    default:
      return <Badge variant="neutral">Waiting</Badge>;
  }
}

export function AgentRoom({
  events,
  currentRound,
  isRunning,
  result,
}: AgentRoomProps) {
  const agents: Array<"mastermind" | "workhorse" | "devils_advocate"> = [
    "mastermind",
    "workhorse",
    "devils_advocate",
  ];

  const validatorState = getLatestStatus(events, "validator");
  const daState = getLatestStatus(events, "devils_advocate");
  const isApproved = !isRunning && result?.finalVerdict === "approved";

  const hasRejectionEvent = events.some(
    (e) => e.agent === "devils_advocate" && e.status === "rejected"
  );
  const latestRejectedRound = result?.reviewLog.find(
    (r) => r.review.verdict === "reject"
  );

  const checkLabels = [
    { key: "Budget Total & Reserve", label: "Budget adds up" },
    { key: "Schedule Integrity", label: "No time clashes" },
    { key: "Checklist Coverage", label: "Checklist complete" },
    { key: "Per-Guest Cost Sanity", label: "Per-guest cost sane" },
  ];

  return (
    <section aria-label="Agent Room" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl uppercase text-ink sm:text-3xl">
            THE AGENT{" "}
            <span className="font-serif text-3xl italic lowercase text-mastermind">
              room
            </span>
          </h2>
          <p className="font-body text-sm text-stone">
            {isRunning
              ? "Live collaboration and adversarial audit in progress"
              : result
              ? "Audit complete. Inspect the handoffs or review the plan below."
              : "Three specialists ready to plan, validate, and stress-test your event."}
          </p>
        </div>
        <Badge
          variant={isRunning ? "accent" : result ? "success" : "neutral"}
          className="font-mono uppercase"
        >
          {events.length === 0 && !result
            ? "Standby"
            : currentRound <= 1
            ? "Round 1: Initial Draft"
            : `Round ${currentRound}: Revision ${Math.min(currentRound - 1, 2)}/2`}
        </Badge>
      </div>

      {/* 3 Vertical Agent Character Cards with BotAvatar (56px, plastic) & Bottom Status */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {agents.map((agentKey, idx) => {
          const meta = AGENT_META[agentKey];
          const state = getLatestStatus(events, agentKey);
          const isActive =
            state.status === "working" || state.status === "revising";
          const avatarState = getAvatarState(
            agentKey,
            state.status,
            isRunning,
            isApproved
          );

          const cardInner = (
            <div
              className={`stitched-card ${meta.stitchClass} relative flex h-full min-h-[256px] flex-col p-5 transition-colors ${
                isActive
                  ? "border-accent"
                  : state.status === "rejected"
                  ? "border-danger/60"
                  : state.status === "done"
                  ? "border-success/40"
                  : ""
              }`}
            >
              {/* Top: Avatar */}
              <div className="mb-3.5">
                <LibraryErrorBoundary
                  fallback={
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-bold text-ink">
                      {meta.name[0]}
                    </div>
                  }
                >
                  <BotAvatar
                    type={meta.avatarType}
                    color={meta.avatarColor}
                    shading="plastic"
                    face={agentKey === "devils_advocate" ? "mouth" : "eyes"}
                    state={avatarState}
                    size={56}
                    seed={meta.seed}
                    theme="dark"
                  />
                </LibraryErrorBoundary>
              </div>

              {/* Below avatar: Name & Role */}
              <div className="mb-2.5">
                <p className="font-mono text-sm font-bold text-ink">
                  {meta.name}
                </p>
                <p className="font-body text-xs text-stone">{meta.role}</p>
              </div>

              {/* Middle: Description */}
              <p className="font-body text-xs leading-relaxed text-stone">
                {state.message || meta.idleHint}
              </p>

              {/* Bottom: Status Badge anchored with mt-auto */}
              <div className="mt-auto pt-4">
                <StatusBadge status={state.status} orbState={meta.orbState} />
              </div>
            </div>
          );

          return (
            <div key={agentKey} className="relative h-full">
              <LibraryErrorBoundary fallback={cardInner}>
                <BorderBeam
                  size="sm"
                  colorVariant={meta.beamVariant}
                  strength={0.75}
                  active={isActive}
                  theme="dark"
                >
                  {cardInner}
                </BorderBeam>
              </LibraryErrorBoundary>

              {idx < agents.length - 1 && isRunning && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex absolute -right-3 top-1/2 z-10 -translate-y-1/2 h-6 w-6 items-center justify-center rounded-full border border-subtle bg-surface text-stone"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dramatic Rejection / Approval Banner */}
      <AnimatePresence mode="wait">
        {(daState.status === "rejected" ||
          (hasRejectionEvent && isRunning)) && (
          <motion.div
            key="reject-banner"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="stitched-card stitch-vermilion border-danger/50 bg-danger-soft p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="space-y-1.5 text-xs">
                <span className="fabric-label bg-danger text-accent-ink">
                  Sent back for fixes · Round {Math.min(currentRound, 2)} of 2
                </span>
                <p className="font-body text-sm text-ink">
                  Devil&apos;s Advocate rejected the draft and sent targeted
                  issues back to Workhorse for revision.
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {isApproved && (
          <motion.div
            key="approve-banner"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-success/40 bg-success-soft p-3.5"
          >
            <div className="flex items-center gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              <p className="font-semibold text-success">
                Approved by Devil&apos;s Advocate
                {latestRejectedRound
                  ? ` after fixing Round ${latestRejectedRound.round} issues`
                  : " on Round 1"}
                .
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deterministic Checks Strip */}
      <div className="rounded-xl border border-subtle bg-surface p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-stone">
          <ShieldCheck className="h-3.5 w-3.5 text-ink" />
          Checks (TypeScript Validators)
        </div>
        <div className="flex flex-wrap gap-2">
          {checkLabels.map((item) => {
            const matched = result?.validation.checks.find(
              (c) => c.name === item.key
            );
            const variant = matched
              ? matched.passed
                ? "success"
                : "danger"
              : validatorState.status === "done"
              ? "success"
              : validatorState.status === "rejected"
              ? "danger"
              : "neutral";

            return (
              <Badge key={item.key} variant={variant}>
                {variant === "success" && (
                  <CheckCircle2 className="h-3 w-3" />
                )}
                {variant === "danger" && (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {item.label}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* Animated Live Feed (max 3 recent BotAvatar canvases to stay <= 6 on screen) */}
      <SpotlightCard className="p-4">
        <p className="mb-2.5 text-xs font-semibold text-stone">
          Live agent feed
        </p>
        <div
          aria-live="polite"
          className="max-h-60 space-y-2 overflow-y-auto pr-1 text-xs"
        >
          {events.length === 0 ? (
            <div className="space-y-2">
              {isRunning ? (
                <>
                  <div className="h-8 animate-pulse rounded-lg bg-muted" />
                  <div className="h-8 animate-pulse rounded-lg bg-muted" />
                </>
              ) : (
                <p className="text-stone">
                  Submit your brief to watch Mastermind, Workhorse, and
                  Devil&apos;s Advocate collaborate live.
                </p>
              )}
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {events.map((ev, idx) => {
                const isRecentAgentRow =
                  ev.agent !== "validator" && idx >= events.length - 3;
                const meta =
                  ev.agent !== "validator" ? AGENT_META[ev.agent] : null;
                const label =
                  ev.agent === "devils_advocate"
                    ? "Devil's Advocate"
                    : ev.agent === "validator"
                    ? "TS Validator"
                    : ev.agent === "mastermind"
                    ? "Mastermind"
                    : "Workhorse";

                const markerClass =
                  ev.agent === "mastermind"
                    ? "text-mastermind"
                    : ev.agent === "workhorse"
                    ? "text-workhorse"
                    : ev.agent === "devils_advocate"
                    ? "text-advocate"
                    : "text-ink";

                return (
                  <motion.div
                    key={`${ev.timestamp}-${idx}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 ${
                      ev.status === "rejected"
                        ? "border-danger/35 bg-danger-soft"
                        : "border-subtle/80 bg-canvas"
                    }`}
                  >
                    {isRecentAgentRow && meta ? (
                      <LibraryErrorBoundary fallback={null}>
                        <BotAvatar
                          type={meta.avatarType}
                          color={meta.avatarColor}
                          shading="plastic"
                          size={28}
                          theme="dark"
                          interactive={false}
                        />
                      </LibraryErrorBoundary>
                    ) : (
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-ink tabular-nums">
                        R{ev.round}
                      </span>
                    )}
                    <span className={`shrink-0 font-semibold ${markerClass}`}>
                      {label}:
                    </span>
                    <span className="text-ink">{ev.message}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </SpotlightCard>
    </section>
  );
}
