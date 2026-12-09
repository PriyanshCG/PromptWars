"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, History, Lock } from "lucide-react";
import { EventBriefForm } from "@/components/event-brief-form";
import { Badge } from "@/components/ui/badge";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import { loadActiveBrief, saveActiveBrief } from "@/lib/storage";
import { FREE_DAILY_LIMIT } from "@/lib/plans";
import { useAccount } from "@/lib/account";
import type { EventInput } from "@/lib/schemas";
import { formatINR } from "@/lib/utils";

const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

export default function NewPlanPage() {
  const router = useRouter();
  const { hydrated, isPro, remainingToday, canCreatePlan, history } =
    useAccount();

  const [initialBrief, setInitialBrief] = useState<Partial<EventInput> | undefined>(
    undefined
  );
  const [isNavigating, setIsNavigating] = useState(false);
  const [limitError, setLimitError] = useState(false);

  useEffect(() => {
    const existing = loadActiveBrief();
    if (existing) {
      setInitialBrief(existing);
    }
  }, []);

  function handleSubmit(input: EventInput) {
    if (!canCreatePlan) {
      setLimitError(true);
      return;
    }
    setLimitError(false);
    setIsNavigating(true);
    saveActiveBrief({
      ...input,
      maxRevisionRounds: isPro ? 2 : 1,
    });
    router.push("/plan/run");
  }

  const upgradeCopy = "Upgrade to Pro (demo)";
  const upgradeHref = "/pricing?intent=pro";

  return (
    <div className="min-h-dvh bg-canvas text-ink woven-bg">
      <header className="sticky top-0 z-40 sticky-safe-nav border-b border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-[13px] text-stone hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {hydrated && !isPro && (
              <Link href="/pricing">
                <Badge variant="neutral" className="font-mono">
                  {remainingToday} of {FREE_DAILY_LIMIT} plans left today
                </Badge>
              </Link>
            )}
            <span className="fabric-label bg-accent text-accent-ink">
              Step 1 of 2: Brief
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl uppercase leading-[0.95] text-ink sm:text-5xl">
            BRIEF THE{" "}
            <span className="font-serif text-4xl italic lowercase text-mastermind sm:text-5xl">
              trio
            </span>
          </h1>
          <p className="font-body text-base text-stone">
            Give Mastermind, Workhorse, and Devil&apos;s Advocate your event
            constraints.
          </p>
        </div>

        {limitError && (
          <div
            role="alert"
            className="flex flex-col gap-4 rounded-xl border border-danger/40 bg-danger-soft p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3.5">
              <LibraryErrorBoundary fallback={null}>
                <BotAvatar
                  type="pebble"
                  color="#3FD9B0"
                  shading="plastic"
                  size={48}
                  seed={0.3}
                  theme="dark"
                  state="sleeping"
                />
              </LibraryErrorBoundary>
              <div>
                <p className="text-sm font-semibold text-danger">
                  Daily free limit reached
                </p>
                <p className="mt-0.5 text-xs text-stone">
                  You have used all {FREE_DAILY_LIMIT} Free plans for today.
                </p>
              </div>
            </div>
            <Link
              href={upgradeHref}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
            >
              {upgradeCopy}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <EventBriefForm
          onSubmit={handleSubmit}
          isSubmitting={isNavigating}
          initialValues={initialBrief}
        />

        {/* Saved Plan History */}
        {hydrated && history.length > 0 && (
          <section aria-label="Saved Plans" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
                  <History className="h-4 w-4 text-stone" />
                  History ({history.length}/10)
                </h2>
                {!isPro && (
                  <Link href={upgradeHref}>
                    <Badge variant="accent">
                      <Lock className="h-3 w-3" />
                      Pro
                    </Badge>
                  </Link>
                )}
              </div>
            </div>

            {isPro ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {history.map((saved) => (
                  <button
                    key={saved.id}
                    type="button"
                    onClick={() => {
                      saveActiveBrief(saved.input);
                      router.push(
                        `/plan/run?saved=${encodeURIComponent(saved.id)}`
                      );
                    }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-subtle bg-surface p-4 text-left transition-colors hover:border-accent cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-ink">
                        {saved.input.eventType}
                      </p>
                      <p className="text-xs text-stone tabular-nums">
                        {saved.input.date}, {saved.input.guests} guests,{" "}
                        {formatINR(saved.input.budgetInr)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        saved.finalVerdict === "approved"
                          ? "success"
                          : "warning"
                      }
                    >
                      {saved.finalVerdict === "approved"
                        ? "Approved"
                        : "Open Risks"}
                    </Badge>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-surface p-4 text-xs text-stone">
                <span>
                  {history.length} saved plan(s) on this device. Reopen past
                  plans without re-running the agents.
                </span>
                <Link
                  href={upgradeHref}
                  className="font-semibold text-accent hover:underline"
                >
                  {upgradeCopy}
                </Link>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
