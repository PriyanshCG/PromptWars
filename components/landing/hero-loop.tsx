"use client";

import { useEffect, useState } from "react";
import { Compass, Layers, ShieldAlert, ArrowRight, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { BorderBeam } from "@/components/magic/border-beam";
import { Badge } from "@/components/ui/badge";

const LOOP_STEPS = [
  {
    active: "mastermind" as const,
    packet: "4 steps + 3 constraints",
    note: "Mastermind breaks the brief into schedule, budget, and checklist tasks.",
  },
  {
    active: "workhorse" as const,
    packet: "Schedule, INR split & tasks",
    note: "Workhorse drafts the full plan with an explicit 8% reserve.",
  },
  {
    active: "devils_advocate" as const,
    packet: "Reject: 09:00 overlap found",
    note: "Devil's Advocate catches a clash and sends it back for revision.",
  },
  {
    active: "workhorse" as const,
    packet: "Revised & verified",
    note: "Workhorse fixes the timing clash; all 4 code checks pass.",
  },
];

export function HeroLoop() {
  const prefersReduced = useReducedMotion();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % LOOP_STEPS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [prefersReduced]);

  const current = LOOP_STEPS[stepIdx];

  const cards = [
    {
      id: "mastermind" as const,
      name: "Mastermind",
      role: "Strategist",
      icon: Compass,
      iconClass: "bg-mastermind text-accent-ink",
      tone: "mastermind" as const,
      line: "Decomposes goals & constraints",
    },
    {
      id: "workhorse" as const,
      name: "Workhorse",
      role: "Builder",
      icon: Layers,
      iconClass: "bg-workhorse text-accent-ink",
      tone: "workhorse" as const,
      line: "Builds schedule, budget & tasks",
    },
    {
      id: "devils_advocate" as const,
      name: "Devil's Advocate",
      role: "Critic",
      icon: ShieldAlert,
      iconClass: "bg-advocate text-accent-ink",
      tone: "advocate" as const,
      line: "Audits math, timings & risks",
    },
  ];

  return (
    <SpotlightCard className="p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-stone">
          Live debate loop preview
        </span>
        <Badge
          variant={
            current.active === "devils_advocate"
              ? "danger"
              : current.active === "workhorse"
              ? "success"
              : "accent"
          }
        >
          {current.packet}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const isActive = current.active === card.id;
          return (
            <div key={card.id} className="relative">
              <div
                className={`relative rounded-xl border p-3.5 transition-colors ${
                  isActive
                    ? "border-subtle bg-muted"
                    : "border-subtle/70 bg-canvas/70"
                }`}
              >
                <BorderBeam active={isActive} tone={card.tone} />
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-ink">
                      {card.name}
                    </p>
                    <p className="text-xs text-stone">{card.role}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-stone">{card.line}</p>
              </div>

              {idx < cards.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden sm:flex absolute -right-2.5 top-1/2 z-10 -translate-y-1/2 h-5 w-5 items-center justify-center rounded-full border border-subtle bg-surface text-stone"
                >
                  <ArrowRight className="h-3 w-3" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <motion.div
        key={stepIdx}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-subtle bg-canvas px-3.5 py-2.5 text-xs text-ink"
      >
        <span>{current.note}</span>
        {stepIdx === 2 && (
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-advocate">
            <RotateCcw className="h-3 w-3" />
            Revise
          </span>
        )}
      </motion.div>
    </SpotlightCard>
  );
}
