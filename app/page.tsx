"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { GlowButton } from "@/components/ui/glow-button";
import { Badge } from "@/components/ui/badge";
import { PLANS } from "@/lib/plans";
import { useAccount } from "@/lib/account";

const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

const HERO_AGENTS = [
  {
    name: "Mastermind",
    role: "Strategist",
    avatarType: "star" as const,
    color: "#EF4444",
    stitchClass: "stitch-saffron",
    line: "Breaks the brief into ordered steps and sets 2 to 3 hard rules.",
  },
  {
    name: "Workhorse",
    role: "Builder",
    avatarType: "droid" as const,
    color: "#FB7185",
    stitchClass: "stitch-mint",
    line: "Drafts HH:MM timelines, exact INR splits, and T-minus checklists.",
  },
  {
    name: "Devil's Advocate",
    role: "Critic",
    avatarType: "alien" as const,
    color: "#DC2626",
    stitchClass: "stitch-vermilion",
    line: "Catches overspending, time clashes, and missing essentials.",
  },
];

const MARQUEE_ITEMS = [
  { text: "COLLEGE FEST", serif: false },
  { text: "workshop", serif: true },
  { text: "BIRTHDAY PARTY", serif: false },
  { text: "hackathon", serif: true },
  { text: "HOUSEWARMING", serif: false },
  { text: "meetup", serif: true },
];

const HOW_STEPS = [
  {
    num: "01",
    italic: "Share the brief",
    title: "SET YOUR CONSTRAINTS",
    body: "Event type, future date, INR budget, and guest count. Speak or type rough notes and let AI tidy them.",
  },
  {
    num: "02",
    italic: "Watch them argue",
    title: "DEBATE & REVISION",
    body: "Mastermind plans, Workhorse builds, and Devil's Advocate rejects flaws for targeted fix rounds.",
  },
  {
    num: "03",
    italic: "Take it to the venue",
    title: "SHIP A CHECKED PLAN",
    body: "Copy as text, check off tasks locally, or print a clean light-mode PDF run-of-show.",
  },
];

const VALIDATOR_PATCHES = [
  {
    title: "Budget adds up",
    detail: "Exact INR match + 5% to 10% explicit reserve.",
  },
  {
    title: "No time clashes",
    detail: "Valid HH:MM blocks with zero overlaps.",
  },
  {
    title: "Checklist complete",
    detail: "Venue, food, AV, and safety essentials covered.",
  },
  {
    title: "Per-guest cost sane",
    detail: "Flags tight or skewed per-head allocations.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const { hydrated, isPro } = useAccount();

  const lineAnim = (delay: number) =>
    prefersReduced
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: "easeOut" as const },
        };

  return (
    <div className="relative min-h-dvh bg-canvas text-ink">
      {/* Sticky Safe-Area Nav */}
      <header className="sticky top-0 z-40 sticky-safe-nav border-b border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center font-display text-lg uppercase tracking-tight text-ink"
          >
            THE AGENT TRIO
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/pricing"
              className="inline-flex min-h-[44px] items-center px-2.5 font-mono text-[13px] text-stone hover:text-ink transition-colors"
            >
              Pricing
            </Link>
            {hydrated && isPro && <Badge variant="success">Pro (demo)</Badge>}
            <GlowButton
              type="button"
              trigger="always"
              colors={["#EF4444", "#FB7185"]}
              onClick={() => router.push("/plan/new")}
              className="hidden sm:inline-flex min-h-[44px] px-5 py-2 font-mono text-xs font-bold"
            >
              Use the Trio
              <ArrowRight className="h-3.5 w-3.5" />
            </GlowButton>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* 1. TYPOGRAPHIC POSTER HERO */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <span className="fabric-label bg-surface text-accent border border-accent/40">
              Three-Agent Event Desk
            </span>
            <span className="font-hand text-xl text-mastermind">
              yes, they actually argue
            </span>
          </div>

          <h1 className="max-w-5xl leading-[0.92] tracking-tight">
            <motion.span
              {...lineAnim(0.02)}
              className="block font-display text-[clamp(2.35rem,6.5vw,4.9rem)] uppercase text-ink"
            >
              THREE AI AGENTS
            </motion.span>
            <motion.span
              {...lineAnim(0.1)}
              className="block font-serif text-[clamp(2.9rem,8vw,6rem)] italic text-mastermind leading-[0.88]"
            >
              plan{" "}
              <span className="font-display text-[clamp(2.2rem,6vw,4.6rem)] not-italic uppercase text-ink">
                YOUR EVENT, THEN
              </span>
            </motion.span>
            <motion.span
              {...lineAnim(0.18)}
              className="mt-1 flex flex-wrap items-baseline gap-x-4"
            >
              <span className="relative inline-block font-serif text-[clamp(3rem,8.2vw,6.2rem)] italic text-advocate leading-[0.88]">
                argue
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 18"
                  className="absolute -bottom-1.5 left-0 w-full h-3.5 text-advocate"
                  fill="none"
                >
                  <path
                    d="M3 12C48 4 112 16 216 6"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="font-display text-[clamp(2.2rem,6vw,4.6rem)] uppercase text-ink">
                UNTIL IT HOLDS UP.
              </span>
            </motion.span>
          </h1>

          <p className="mt-6 max-w-xl font-body text-base leading-relaxed text-stone">
            Mastermind maps the steps, Workhorse builds the schedule, INR budget,
            and checklist, and Devil&apos;s Advocate rejects weak drafts before
            you commit.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <GlowButton
              type="button"
              trigger="always"
              colors={["#EF4444", "#FB7185"]}
              onClick={() => router.push("/plan/new")}
              className="min-h-[48px] px-7 py-3 font-mono text-[13px] font-bold"
            >
              Use the Trio
              <ArrowRight className="h-4 w-4" />
            </GlowButton>
            <a
              href="#how-it-works"
              className="inline-flex min-h-[48px] items-center rounded-full border border-subtle bg-surface px-5 py-3 font-mono text-[13px] text-ink transition-transform duration-200 hover:border-accent hover:-translate-y-0.5"
            >
              See how it works
            </a>
          </div>

          {/* Three Agent Cards (smooth elevation + spotlight, no dashed hover) */}
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {HERO_AGENTS.map((agent) => (
              <SpotlightCard
                key={agent.name}
                className={`stitched-card ${agent.stitchClass} h-full p-5`}
              >
                <div className="flex items-center gap-3.5">
                  <LibraryErrorBoundary
                    fallback={
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-muted font-display text-lg text-ink">
                        {agent.name[0]}
                      </div>
                    }
                  >
                    <BotAvatar
                      type={agent.avatarType}
                      color={agent.color}
                      shading="plastic"
                      face={agent.name === "Devil's Advocate" ? "mouth" : "eyes"}
                      size={56}
                      theme="dark"
                    />
                  </LibraryErrorBoundary>
                  <div>
                    <p className="font-display text-lg uppercase text-ink">
                      {agent.name}
                    </p>
                    <span className="font-mono text-[13px] text-stone">
                      {agent.role}
                    </span>
                  </div>
                </div>
                <p className="mt-3.5 font-body text-sm text-stone">
                  {agent.line}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* FULL-WIDTH MARQUEE TICKER (Lucide Sparkles icon instead of emoji) */}
        <div className="marquee-wrap overflow-hidden border-y border-subtle bg-surface py-3.5">
          <div className="marquee-track items-center gap-6">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <div key={idx} className="flex items-center gap-6">
                <span
                  className={
                    item.serif
                      ? "font-serif text-2xl italic text-mastermind"
                      : "font-display text-lg uppercase tracking-wide text-ink"
                  }
                >
                  {item.text}
                </span>
                <Sparkles
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-accent"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 2. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18"
        >
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl uppercase leading-[0.95] text-ink sm:text-5xl">
              HOW IT{" "}
              <span className="font-serif text-4xl italic lowercase text-workhorse sm:text-5xl">
                works
              </span>
            </h2>
            <span className="font-hand text-xl text-workhorse">
              max 2 fix rounds
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_STEPS.map((s) => (
              <SpotlightCard key={s.num} className="stitched-card p-6">
                <span className="outlined-numeral block text-6xl sm:text-7xl">
                  {s.num}
                </span>
                <p className="mt-2 font-serif text-2xl italic text-mastermind">
                  {s.italic}
                </p>
                <h3 className="mt-1 font-display text-lg uppercase text-ink">
                  {s.title}
                </h3>
                <p className="mt-2 font-body text-sm text-stone">{s.body}</p>
              </SpotlightCard>
            ))}
          </div>
        </section>

        <hr className="stitch-divider mx-auto max-w-6xl" />

        {/* 3. CHECKED BY CODE, NOT JUST AI */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-3xl uppercase leading-[0.95] text-ink sm:text-4xl">
              CHECKED BY{" "}
              <span className="font-serif text-4xl italic lowercase text-mastermind">
                code,
              </span>{" "}
              NOT JUST AI
            </h2>
            <span className="patch-badge px-3 py-1.5 font-mono text-[13px] text-workhorse">
              4 checks run by code
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALIDATOR_PATCHES.map((p) => (
              <div key={p.title} className="patch-badge p-4">
                <p className="font-mono text-[13px] font-bold text-ink">
                  {p.title}
                </p>
                <p className="mt-1.5 font-body text-sm text-stone">
                  {p.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <hr className="stitch-divider mx-auto max-w-6xl" />

        {/* 4. PRICING PREVIEW */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl uppercase leading-[0.95] text-ink sm:text-4xl">
                SIMPLE{" "}
                <span className="font-serif text-4xl italic lowercase text-accent">
                  pricing
                </span>
              </h2>
              <p className="mt-1.5 font-body text-sm text-stone">
                Demo billing: no payment is taken.
              </p>
            </div>
            <Link
              href="/pricing"
              className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-[13px] font-bold text-accent hover:underline"
            >
              See full pricing
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <SpotlightCard className="stitched-card stitch-mint flex flex-col justify-between p-6">
              <div className="space-y-3">
                <h3 className="font-display text-2xl uppercase text-ink">
                  {PLANS.free.name}
                </h3>
                <p className="font-body text-3xl font-bold text-ink tabular-nums">
                  {PLANS.free.priceLabel}
                </p>
                <ul className="space-y-2 pt-2">
                  {PLANS.free.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 font-body text-sm text-stone"
                    >
                      <Check className="mt-1 h-4 w-4 shrink-0 text-workhorse" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-6">
                <Link
                  href="/plan/new"
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-subtle bg-canvas px-4 py-2 font-mono text-[13px] font-bold text-ink transition-colors hover:border-workhorse"
                >
                  Start free
                </Link>
              </div>
            </SpotlightCard>

            <SpotlightCard className="stitched-card stitch-saffron flex flex-col justify-between p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl uppercase text-ink">
                    {PLANS.pro.name}
                  </h3>
                  <Badge variant="accent">Most popular</Badge>
                </div>
                <p className="font-body text-3xl font-bold text-ink tabular-nums">
                  {PLANS.pro.priceLabel}{" "}
                  <span className="text-xs font-normal text-stone">
                    / month (demo)
                  </span>
                </p>
                <ul className="space-y-2 pt-2">
                  {PLANS.pro.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 font-body text-sm text-ink"
                    >
                      <Check className="mt-1 h-4 w-4 shrink-0 text-mastermind" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-6">
                <GlowButton
                  type="button"
                  trigger="always"
                  colors={["#EF4444", "#FB7185"]}
                  onClick={() => router.push("/pricing?intent=pro")}
                  className="min-h-[48px] w-full font-mono text-[13px] font-bold"
                >
                  {isPro ? "Active on Pro (demo)" : "Upgrade to Pro (demo)"}
                  <ArrowRight className="h-4 w-4" />
                </GlowButton>
              </div>
            </SpotlightCard>
          </div>
        </section>

        {/* 5. FINAL CTA BAND */}
        <section className="gingham-band border-t border-subtle">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="font-display text-3xl uppercase leading-[0.95] text-ink sm:text-4xl">
                READY TO BRIEF{" "}
                <span className="font-serif text-4xl italic lowercase text-mastermind">
                  the trio?
                </span>
              </h2>
              <p className="mt-2 font-body text-sm text-stone">
                All three agents converge on one checked plan in under a minute.
              </p>
            </div>
            <GlowButton
              type="button"
              trigger="always"
              colors={["#EF4444", "#FB7185"]}
              onClick={() => router.push("/plan/new")}
              className="min-h-[48px] px-7 py-3 font-mono text-[13px] font-bold"
            >
              Use the Trio
              <ArrowRight className="h-4 w-4" />
            </GlowButton>
          </div>
        </section>
      </main>

      {/* CLEAN FOOTER */}
      <footer className="relative z-10 border-t border-subtle bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 font-mono text-[13px] text-stone sm:px-6">
          <span>The Agent Trio</span>
          <div className="flex items-center gap-4">
            <Link href="/pricing" className="hover:text-ink transition-colors">
              Pricing
            </Link>
            <span>Obsidian Studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
