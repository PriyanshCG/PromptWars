"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Check, ArrowRight, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlowButton } from "@/components/ui/glow-button";
import { NumberTicker } from "@/components/magic/number-ticker";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import { PLANS, type BillingCycle } from "@/lib/plans";

const DistortionWave = dynamic(
  () => import("distortion-waves").then((m) => m.DistortionWave),
  { ssr: false }
);
const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export function ProUpgradeCard({
  isPro,
  cycle,
  onStartUpgrade,
  onDowngrade,
}: {
  isPro: boolean;
  cycle: BillingCycle;
  onStartUpgrade: () => void;
  onDowngrade: () => void;
}) {
  const router = useRouter();
  const upgradeButtonRef = useRef<HTMLButtonElement>(null);
  const [useWave, setUseWave] = useState(false);
  const [confirmSwitch, setConfirmSwitch] = useState(false);

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const desktop = window.innerWidth >= 768;
      setUseWave(!reduced && desktop && hasWebGL2());
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (!isPro) setConfirmSwitch(false);
  }, [isPro]);

  const pro = PLANS.pro;
  const priceValue =
    cycle === "yearly" ? pro.yearlyPriceInr ?? 4990 : pro.priceInr ?? 499;

  const avatarNode = (
    <LibraryErrorBoundary
      fallback={
        <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl bg-mastermind text-lg font-bold text-accent-ink">
          P
        </div>
      }
    >
      <BotAvatar
        type="clover"
        hat="crown"
        color="#F4A62A"
        shading="plastic"
        size={72}
        seed={0.5}
        theme="dark"
        interactive={true}
        state={isPro ? "working" : "default"}
      />
    </LibraryErrorBoundary>
  );

  const ProCardView = (
    <div className="flex h-[510px] flex-col justify-between bg-surface p-6">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          {avatarNode}
          <span className="fabric-label bg-accent text-accent-ink">
            Most popular
          </span>
        </div>

        <div>
          <h2 className="font-display text-2xl uppercase text-ink">
            {pro.name}
          </h2>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-body text-4xl font-bold text-ink tabular-nums">
              <NumberTicker value={priceValue} currency />
            </span>
            <span className="font-mono text-xs text-stone">
              {cycle === "yearly" ? "/ year (2 months free)" : "/ month"}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone">{pro.billingNote}</p>
        </div>

        <p className="text-sm text-stone">{pro.tagline}</p>

        <ul className="space-y-2 pt-1">
          {pro.features.map((feat) => (
            <li
              key={feat}
              className="flex items-start gap-2 text-xs text-ink"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-workhorse" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-4">
        <div className="h-[48px]" aria-hidden="true" />
      </div>
    </div>
  );

  const ProActiveView = (
    <div className="flex h-[510px] flex-col justify-between bg-surface p-6">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          {avatarNode}
          <Badge variant="success">Active</Badge>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            You&apos;re on Pro (demo)
          </h2>
          <p className="mt-1 text-xs text-stone">
            Demo account: stored only on this device. Demo billing: no payment
            is taken.
          </p>
        </div>

        <ul className="space-y-2 pt-1">
          {pro.features.map((feat) => (
            <li
              key={feat}
              className="flex items-start gap-2 text-xs text-ink"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-workhorse" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2 pt-4">
        <GlowButton
          type="button"
          trigger="always"
          colors={["#38BDF8", "#10B981"]}
          onClick={() => router.push("/plan/new")}
          className="min-h-[48px] w-full font-mono text-[13px] font-bold"
        >
          Plan event
          <ArrowRight className="h-4 w-4" />
        </GlowButton>

        {!confirmSwitch ? (
          <button
            type="button"
            onClick={() => setConfirmSwitch(true)}
            className="block w-full py-1.5 text-center text-xs font-medium text-stone hover:text-ink transition-colors cursor-pointer"
          >
            Switch back to Free
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-xs">
            <span className="text-ink">Switch to Free?</span>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="default"
                onClick={() => {
                  onDowngrade();
                  setConfirmSwitch(false);
                }}
              >
                Confirm
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmSwitch(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const upgradeButtonNode = (
    <GlowButton
      ref={upgradeButtonRef}
      type="button"
      trigger="always"
      colors={["#38BDF8", "#10B981"]}
      onClick={onStartUpgrade}
      className="min-h-[48px] w-full font-mono text-[13px] font-bold"
    >
      <Sparkles className="h-4 w-4 text-accent" />
      Go Pro (demo)
    </GlowButton>
  );

  // Keep source button mounted in overlay while not Pro; keep ref stable
  const upgradeOverlay = (
    <div
      className={`pointer-events-none flex h-full w-full items-end p-6 ${
        isPro ? "hidden" : ""
      }`}
    >
      <div className="pointer-events-auto w-full">{upgradeButtonNode}</div>
    </div>
  );

  return (
    <div className="stitched-card stitch-saffron h-[510px] overflow-hidden border-accent/50 bg-surface">
      {useWave ? (
        <LibraryErrorBoundary fallback={isPro ? ProActiveView : ProCardView}>
          <DistortionWave
            type="vertical"
            palette="#EF4444"
            revealed={isPro}
            source={upgradeButtonRef}
            overlay={upgradeOverlay}
            revealedContent={ProActiveView}
            className="h-[510px] w-full"
          >
            {ProCardView}
          </DistortionWave>
        </LibraryErrorBoundary>
      ) : (
        <div className="relative h-[510px]">
          <AnimatePresence mode="wait">
            {isPro ? (
              <motion.div
                key="pro-active"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {ProActiveView}
              </motion.div>
            ) : (
              <motion.div
                key="pro-card"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative"
              >
                {ProCardView}
                <div className="absolute inset-x-0 bottom-0 p-6">
                  {upgradeButtonNode}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
