"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, RefreshCw } from "lucide-react";
import { AgentRoom } from "@/components/agents/agent-room";
import { ResultView } from "@/components/plan/result-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getStaticSamplePlan } from "@/lib/sample-plan";
import { loadActiveBrief } from "@/lib/storage";
import { FREE_DAILY_LIMIT } from "@/lib/plans";
import { useAccount } from "@/lib/account";
import { ACCOUNTS_STORAGE_KEY } from "@/lib/account-store";
import type {
  AgentProgressEvent,
  EventInput,
  FinalPlanResult,
  PlanStreamEvent,
} from "@/lib/schemas";

function RunPipelineContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const savedId = searchParams.get("saved");
  const {
    hydrated,
    isPro,
    remainingToday,
    incrementUsage,
    addHistoryPlan,
  } = useAccount();

  const [brief, setBrief] = useState<EventInput | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [events, setEvents] = useState<AgentProgressEvent[]>([]);
  const [currentRound, setCurrentRound] = useState(1);
  const [result, setResult] = useState<FinalPlanResult | null>(null);
  const [isSampleResult, setIsSampleResult] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const startedRef = useRef(false);

  const runStream = useCallback(
    async (input: EventInput) => {
      let currentPlan = "free";
      try {
        const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { plan?: string };
          if (parsed.plan === "pro") currentPlan = "pro";
        }
      } catch {
        // Ignore
      }
      const maxRevisionRounds: 1 | 2 = currentPlan === "pro" ? 2 : 1;

      setEvents([]);
      setCurrentRound(1);
      setResult(null);
      setIsSampleResult(false);
      setErrorMsg(null);
      setIsRunning(true);

      try {
        const response = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...input,
            maxRevisionRounds,
          }),
        });

        if (!response.ok) {
          let serverError = `Request failed (${response.status}).`;
          try {
            const data = (await response.json()) as { error?: string };
            if (data.error) serverError = data.error;
          } catch {
            // Ignore JSON parse error
          }
          setErrorMsg(serverError);
          setIsRunning(false);
          return;
        }

        if (!response.body) {
          setErrorMsg("Streaming is not supported by this browser.");
          setIsRunning(false);
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";

          for (const part of parts) {
            const line = part.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;

            const jsonStr = line.slice(6);
            const parsed = JSON.parse(jsonStr) as PlanStreamEvent;

            if (parsed.type === "agent_update") {
              setEvents((prev) => [...prev, parsed]);
              setCurrentRound(parsed.round);
            } else if (parsed.type === "final_plan") {
              setResult(parsed.data);
              setIsSampleResult(false);
              addHistoryPlan(parsed.data);
              incrementUsage();
            } else if (parsed.type === "error") {
              setErrorMsg(parsed.message);
            }
          }
        }
      } catch {
        setErrorMsg(
          "Network error while streaming the agent pipeline. Please try again."
        );
      } finally {
        setIsRunning(false);
      }
    },
    [addHistoryPlan, incrementUsage]
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (savedId) {
      try {
        const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as { history?: FinalPlanResult[] }) : null;
        const match = parsed?.history?.find((p) => p.id === savedId);
        if (match) {
          setBrief(match.input);
          setResult(match);
          setCurrentRound(match.roundsCompleted);
          return;
        }
      } catch {
        // Ignore
      }
    }

    const active = loadActiveBrief();
    if (!active) {
      router.replace("/plan/new");
      return;
    }

    setBrief(active);
    void runStream(active);
  }, [router, runStream, savedId]);

  function handleViewSamplePlan() {
    const sample = getStaticSamplePlan();
    setErrorMsg(null);
    setEvents([]);
    setCurrentRound(sample.roundsCompleted);
    setResult(sample);
    setIsSampleResult(true);
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink woven-bg">
      <header className="no-print sticky top-0 z-40 sticky-safe-nav border-b border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/plan/new"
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
              Step 2 of 2: Room &amp; Plan
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        {errorMsg && (
          <div
            role="alert"
            className="no-print rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm text-ink space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <div className="flex-1">
                <p className="font-semibold text-danger">
                  Could not complete the plan
                </p>
                <p className="mt-0.5 text-xs text-stone">{errorMsg}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {brief && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => void runStream(brief)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={handleViewSamplePlan}
              >
                <Eye className="h-3.5 w-3.5" />
                View sample plan (not generated live)
              </Button>
            </div>
          </div>
        )}

        <div className="no-print">
          <AgentRoom
            events={events}
            currentRound={currentRound}
            isRunning={isRunning}
            result={result}
          />
        </div>

        {isRunning && !result && (
          <div
            aria-label="Generating event plan"
            className="no-print space-y-4 rounded-xl border border-subtle bg-surface p-6"
          >
            <div className="h-5 w-44 animate-pulse rounded bg-muted" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="h-16 animate-pulse rounded-lg bg-muted" />
              <div className="h-16 animate-pulse rounded-lg bg-muted" />
              <div className="h-16 animate-pulse rounded-lg bg-muted" />
              <div className="h-16 animate-pulse rounded-lg bg-muted" />
            </div>
            <div className="h-36 animate-pulse rounded-lg bg-muted" />
          </div>
        )}

        {result && (
          <ResultView
            result={result}
            isSample={isSampleResult}
            isPro={isPro}
            onRegenerate={() => {
              if (brief) {
                void runStream(brief);
              }
            }}
            onReset={() => router.push("/plan/new")}
            isRegenerating={isRunning}
          />
        )}
      </main>
    </div>
  );
}

export default function RunPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-canvas p-8 text-sm text-stone">
          Loading Agent Room…
        </div>
      }
    >
      <RunPipelineContent />
    </Suspense>
  );
}
