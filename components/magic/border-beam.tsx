"use client";

import { motion } from "motion/react";

export function BorderBeam({
  active,
  tone = "accent",
}: {
  active: boolean;
  tone?: "accent" | "mastermind" | "workhorse" | "advocate";
}) {
  if (!active) return null;

  const ringClass =
    tone === "mastermind"
      ? "ring-mastermind/70"
      : tone === "workhorse"
      ? "ring-workhorse/70"
      : tone === "advocate"
      ? "ring-advocate/70"
      : "ring-accent/70";

  return (
    <motion.span
      aria-hidden="true"
      initial={{ opacity: 0.35 }}
      animate={{ opacity: [0.35, 0.95, 0.35] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      className={`pointer-events-none absolute inset-0 rounded-xl ring-2 ${ringClass}`}
    />
  );
}
