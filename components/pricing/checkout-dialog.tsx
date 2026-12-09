"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import { PLANS, type BillingCycle } from "@/lib/plans";

const ThinkingOrb = dynamic(
  () => import("thinking-orbs").then((m) => m.ThinkingOrb),
  { ssr: false }
);
const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);

interface CheckoutDialogProps {
  open: boolean;
  cycle: BillingCycle;
  isProcessing: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CheckoutDialog({
  open,
  cycle,
  isProcessing,
  onConfirm,
  onClose,
}: CheckoutDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessing) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, isProcessing, onClose]);

  if (!open) return null;

  const pro = PLANS.pro;
  const priceLabel = cycle === "yearly" ? "₹4,990 / year" : "₹499 / month";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <LibraryErrorBoundary fallback={null}>
              <BotAvatar
                type="clover"
                hat="crown"
                color="#F4A62A"
                shading="plastic"
                size={52}
                seed={0.5}
                theme="dark"
                state={isProcessing ? "working" : "default"}
              />
            </LibraryErrorBoundary>
            <div>
              <h2
                id="checkout-dialog-title"
                className="font-display text-xl font-semibold text-ink"
              >
                Upgrade to Pro (demo)
              </h2>
              <p className="text-xs text-stone">{priceLabel}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close checkout dialog"
            disabled={isProcessing}
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone hover:bg-muted hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-subtle bg-canvas p-4 space-y-2.5">
          <div className="flex items-center justify-between text-sm font-semibold text-ink">
            <span>The Agent Trio Pro ({cycle})</span>
            <span className="tabular-nums">{priceLabel}</span>
          </div>
          <ul className="space-y-1.5">
            {pro.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-xs text-stone">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-workhorse" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <Badge variant="warning" className="w-full justify-center py-1.5">
          Demo account: stored only on this device. Demo billing: no payment is
          taken.
        </Badge>

        <div aria-live="polite" className="sr-only">
          {isProcessing ? "Processing demo upgrade…" : "Ready to confirm demo upgrade"}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button
            ref={confirmRef}
            type="button"
            disabled={isProcessing}
            onClick={onConfirm}
            className="w-full sm:flex-1"
          >
            {isProcessing ? (
              <>
                <LibraryErrorBoundary
                  fallback={<Loader2 className="h-4 w-4 animate-spin" />}
                >
                  <ThinkingOrb size={20} state="solving" theme="dark" />
                </LibraryErrorBoundary>
                Activating Pro…
              </>
            ) : (
              "Confirm upgrade (demo)"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isProcessing}
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
