"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Accordion } from "@/components/ui/accordion";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { NumberTicker } from "@/components/magic/number-ticker";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import { ProUpgradeCard } from "@/components/pricing/pro-upgrade-card";
import { CheckoutDialog } from "@/components/pricing/checkout-dialog";
import {
  COMPARISON_ROWS,
  PLANS,
  PRICING_FAQ,
  type BillingCycle,
} from "@/lib/plans";
import { useAccount } from "@/lib/account";

const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const intent = searchParams.get("intent");

  const { hydrated, isPro, upgrade, downgrade } = useAccount();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const handledIntentRef = useRef(false);

  // Auto-open Checkout dialog once if arriving with intent=pro
  useEffect(() => {
    if (!hydrated || handledIntentRef.current) return;
    if (intent === "pro") {
      handledIntentRef.current = true;
      if (!isPro) {
        setCheckoutOpen(true);
      }
      router.replace("/pricing", { scroll: false });
    }
  }, [hydrated, intent, isPro, router]);

  function handleStartUpgrade() {
    if (isPro) return;
    setCheckoutOpen(true);
  }

  function handleConfirmUpgrade() {
    if (isProcessing || isPro) return;
    setIsProcessing(true);
    setStatusMessage("Processing demo upgrade…");

    setTimeout(() => {
      const res = upgrade(cycle);
      setIsProcessing(false);
      setCheckoutOpen(false);
      if (res.ok) {
        setStatusMessage("Upgraded to Pro (demo).");
      }
    }, 650);
  }

  const free = PLANS.free;
  const org = PLANS.organisations;

  return (
    <div className="min-h-dvh bg-canvas text-ink woven-bg">
      <header className="sticky top-0 z-40 sticky-safe-nav border-b border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-[13px] text-stone hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <Badge variant={isPro ? "success" : "neutral"}>
            {isPro ? "Pro (demo)" : "Free"}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 space-y-14">
        {/* Hero + Monthly/Yearly Toggle */}
        <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="fabric-label bg-warning-soft text-warning border border-warning/40">
              Demo account: stored only on this device. Demo billing: no payment
              is taken.
            </span>
            <h1 className="font-display text-4xl uppercase leading-[0.95] tracking-tight text-ink sm:text-5xl">
              SIMPLE PLANS FOR EVERY{" "}
              <span className="font-serif text-5xl italic lowercase text-mastermind">
                event desk
              </span>
            </h1>
            <p className="font-body text-base text-stone">
              Start free without an account, or create a local demo account to
              unlock 2 Devil&apos;s Advocate rounds, PDF export, and history.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex w-fit rounded-xl border border-subtle bg-surface p-1"
          >
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                cycle === "monthly"
                  ? "bg-accent text-accent-ink"
                  : "text-stone hover:text-ink"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                cycle === "yearly"
                  ? "bg-accent text-accent-ink"
                  : "text-stone hover:text-ink"
              }`}
            >
              Yearly (2 months free)
            </button>
          </div>
        </section>

        <div aria-live="polite" className="sr-only">
          {statusMessage}
        </div>

        {/* Three Plan Cards */}
        <section
          aria-label="Pricing tiers"
          className="grid grid-cols-1 gap-6 md:grid-cols-3 md:items-stretch"
        >
          {/* Free */}
          <div className="stitched-card stitch-mint flex min-h-[510px] flex-col justify-between p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <LibraryErrorBoundary
                  fallback={
                    <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl bg-workhorse text-lg font-bold text-accent-ink">
                      F
                    </div>
                  }
                >
                  <BotAvatar
                    type="pebble"
                    color="#3FD9B0"
                    shading="plastic"
                    size={72}
                    seed={0.2}
                    theme="dark"
                    state="default"
                  />
                </LibraryErrorBoundary>
                {!isPro && <Badge variant="neutral">Current</Badge>}
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {free.name}
                </h2>
                <div className="mt-1">
                  <span className="font-display text-4xl font-semibold text-ink tabular-nums">
                    <NumberTicker value={0} currency />
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone">{free.billingNote}</p>
              </div>

              <p className="text-sm text-stone">{free.tagline}</p>

              <ul className="space-y-2 pt-1">
                {free.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-ink"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4">
              <Link
                href="/plan/new"
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg border border-subtle bg-canvas px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-muted"
              >
                Start free
              </Link>
            </div>
          </div>

          {/* Pro with DistortionWave + Checkout */}
          <ProUpgradeCard
            isPro={isPro}
            cycle={cycle}
            onStartUpgrade={handleStartUpgrade}
            onDowngrade={downgrade}
          />

          {/* Organisations */}
          <div className="stitched-card flex min-h-[510px] flex-col justify-between p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <LibraryErrorBoundary
                  fallback={
                    <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl bg-ink text-lg font-bold text-canvas">
                      O
                    </div>
                  }
                >
                  <BotAvatar
                    type="hexagon"
                    glasses="round"
                    bowTie={true}
                    color="#ECE7DA"
                    shading="plastic"
                    size={72}
                    seed={0.8}
                    theme="dark"
                    state="default"
                  />
                </LibraryErrorBoundary>
                <Badge variant="neutral">Teams</Badge>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {org.name}
                </h2>
                <div className="mt-1">
                  <span className="font-display text-4xl font-semibold text-ink">
                    {org.priceLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone">{org.billingNote}</p>
              </div>

              <p className="text-sm text-stone">{org.tagline}</p>

              <ul className="space-y-2 pt-1">
                {org.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-ink"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mastermind" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4">
              <a
                href="mailto:hello@agenttrio.example?subject=The%20Agent%20Trio%20for%20Organisations"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-subtle bg-canvas px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-muted"
              >
                <Mail className="h-4 w-4" />
                Contact us
              </a>
            </div>
          </div>
        </section>

        {/* Comparison Table with Sticky Header */}
        <section aria-label="Feature comparison" className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Compare plans
          </h2>
          <div className="max-h-[420px] overflow-x-auto overflow-y-auto rounded-xl border border-subtle bg-surface">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_var(--color-subtle)]">
                <tr className="text-xs text-stone">
                  <th className="px-4 py-3.5 font-semibold">Feature</th>
                  <th className="px-4 py-3.5 font-semibold">Free</th>
                  <th className="px-4 py-3.5 font-semibold text-accent">
                    Pro (demo)
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Organisations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle text-xs sm:text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-4 py-3 font-medium text-ink">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 text-stone">{row.free}</td>
                    <td className="px-4 py-3 font-medium text-ink">
                      {row.pro}
                    </td>
                    <td className="px-4 py-3 text-stone">
                      {row.organisations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section aria-label="Frequently asked questions" className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Questions &amp; honest answers
          </h2>
          <Accordion
            items={PRICING_FAQ.map((item, idx) => ({
              id: `faq-${idx}`,
              trigger: item.q,
              content: item.a,
            }))}
          />
        </section>
      </main>

      <CheckoutDialog
        open={checkoutOpen}
        cycle={cycle}
        isProcessing={isProcessing}
        onConfirm={handleConfirmUpgrade}
        onClose={() => setCheckoutOpen(false)}
      />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-canvas p-8 text-sm text-stone">
          Loading pricing…
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
