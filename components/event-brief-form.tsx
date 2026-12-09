"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Calendar,
  Clock,
  Users,
  Sparkles,
  ChevronDown,
  Wand2,
  Mic,
  Square,
  Check,
  X,
  GraduationCap,
  Hammer,
  Cake,
  Cpu,
  Briefcase,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMicrophone } from "voice-glow";
import { Button } from "@/components/ui/button";
import { GlowButton } from "@/components/ui/glow-button";
import { Input } from "@/components/ui/input";
import { LibraryErrorBoundary } from "@/components/error-boundary";
import {
  EventInputSchema,
  getTodayLocalDateString,
  type EventInput,
} from "@/lib/schemas";
import { getSampleEventInput } from "@/lib/sample-plan";
import { CURRENCY_META, formatCurrency, type CurrencyCode } from "@/lib/utils";

const VoiceBeam = dynamic(
  () => import("voice-glow").then((m) => m.VoiceBeam),
  { ssr: false }
);
const ThinkingOrb = dynamic(
  () => import("thinking-orbs").then((m) => m.ThinkingOrb),
  { ssr: false }
);

const EVENT_CARDS = [
  {
    title: "College Fest",
    subtitle: "Multi-zone campus schedule",
    icon: GraduationCap,
  },
  {
    title: "Workshop",
    subtitle: "Hands-on tables & sprints",
    icon: Hammer,
  },
  {
    title: "Birthday Party",
    subtitle: "Hospitality & dining flow",
    icon: Cake,
  },
  {
    title: "Tech Conference",
    subtitle: "Keynotes, tracks & check-in",
    icon: Cpu,
  },
  {
    title: "Corporate Retreat",
    subtitle: "Offsite sessions & logistics",
    icon: Briefcase,
  },
  {
    title: "Community Meetup",
    subtitle: "Compact networking format",
    icon: Users,
  },
];

type VoiceUiState = "idle" | "listening" | "denied" | "unsupported" | "error";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface EventBriefFormProps {
  onSubmit: (input: EventInput) => void;
  isSubmitting: boolean;
  initialValues?: Partial<EventInput>;
}

export function EventBriefForm({
  onSubmit,
  isSubmitting,
  initialValues,
}: EventBriefFormProps) {
  const today = getTodayLocalDateString();
  const prefersReduced = useReducedMotion();
  const mic = useMicrophone();

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [eventType, setEventType] = useState(
    initialValues?.eventType ?? "College Fest"
  );
  const [date, setDate] = useState(initialValues?.date ?? today);
  const [startTime, setStartTime] = useState(
    initialValues?.startTime ?? "09:00"
  );
  const [endTime, setEndTime] = useState(initialValues?.endTime ?? "17:30");
  const [currency, setCurrency] = useState<CurrencyCode>(
    (initialValues?.currency as CurrencyCode) ?? "INR"
  );
  const [budgetInr, setBudgetInr] = useState(
    initialValues?.budgetInr ? String(initialValues.budgetInr) : "50000"
  );
  const [guests, setGuests] = useState(
    initialValues?.guests ? String(initialValues.guests) : "80"
  );
  const [showOptional, setShowOptional] = useState(
    Boolean(initialValues?.venueType)
  );
  const [venueType, setVenueType] = useState<EventInput["venueType"]>(
    initialValues?.venueType ?? ""
  );
  const [notes, setNotes] = useState(initialValues?.notes ?? "");
  const [interimText, setInterimText] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceUiState>("idle");
  const [voiceStatusMsg, setVoiceStatusMsg] = useState<string>("");

  const [isPolishing, setIsPolishing] = useState(false);
  const [polishPreview, setPolishPreview] = useState<string | null>(null);
  const [polishError, setPolishError] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const numericBudget = Number(budgetInr) || 0;
  const numericGuests = Number(guests) || 0;
  const perGuest =
    numericBudget > 0 && numericGuests > 0
      ? Math.round(numericBudget / numericGuests)
      : 0;
  const currencyMeta = CURRENCY_META[currency];

  const stopVoiceCapture = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
    mic.stop();
    setInterimText("");
    setVoiceState((prev) => (prev === "listening" ? "idle" : prev));
  }, [mic]);

  useEffect(() => {
    const onPageHide = () => stopVoiceCapture();
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("popstate", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("popstate", onPageHide);
      stopVoiceCapture();
    };
  }, [stopVoiceCapture]);

  function handleFillSample() {
    const sample = getSampleEventInput();
    setEventType(sample.eventType);
    setDate(sample.date);
    setStartTime(sample.startTime || "09:30");
    setEndTime("17:30");
    setCurrency("INR");
    setBudgetInr(String(sample.budgetInr));
    setGuests(String(sample.guests));
    setVenueType(sample.venueType);
    setNotes(sample.notes);
    setPolishPreview(null);
    setPolishError(null);
    setShowOptional(true);
    setFieldErrors({});
  }

  async function handleToggleVoice() {
    if (voiceState === "listening" || mic.state === "live") {
      stopVoiceCapture();
      setVoiceStatusMsg("Voice input stopped.");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceState("unsupported");
      setVoiceStatusMsg(
        "Voice transcription isn't supported in this browser. Type your notes instead."
      );
      return;
    }

    setVoiceStatusMsg("");
    setInterimText("");

    try {
      await mic.start();
    } catch {
      setVoiceState("denied");
      setVoiceStatusMsg(
        "Microphone access was denied or no microphone was found."
      );
      return;
    }

    setVoiceState("listening");
    setVoiceStatusMsg("Listening… speak your event requirements.");

    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";

    rec.onresult = (ev) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const txt = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalChunk += txt;
        } else {
          interimChunk += txt;
        }
      }
      if (finalChunk.trim()) {
        setNotes((prev) => {
          const prefix = prev.trimEnd();
          const joined = prefix ? `${prefix} ${finalChunk.trim()}` : finalChunk.trim();
          return joined.slice(0, 1000);
        });
      }
      setInterimText(interimChunk.trim());
    };

    rec.onerror = (ev) => {
      const code = ev.error ?? "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setVoiceState("denied");
        setVoiceStatusMsg("Microphone permission was denied.");
        stopVoiceCapture();
      } else if (code === "audio-capture") {
        setVoiceState("error");
        setVoiceStatusMsg("No microphone found on this device.");
        stopVoiceCapture();
      } else if (code === "network") {
        setVoiceState("error");
        setVoiceStatusMsg("Browser speech service network error.");
        stopVoiceCapture();
      }
    };

    rec.onend = () => {
      setInterimText("");
      setVoiceState((prev) => (prev === "listening" ? "idle" : prev));
    };

    try {
      rec.start();
      recognitionRef.current = rec;

      autoStopTimerRef.current = setTimeout(() => {
        stopVoiceCapture();
        setVoiceStatusMsg("Stopped automatically after 60 seconds.");
      }, 60_000);
    } catch {
      stopVoiceCapture();
      setVoiceState("error");
      setVoiceStatusMsg("Could not start voice transcription.");
    }
  }

  async function handlePolishNotes() {
    if (notes.trim().length < 10 || isPolishing) return;

    setIsPolishing(true);
    setPolishError(null);
    setPolishPreview(null);

    try {
      const res = await fetch("/api/notes/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          eventType: eventType.trim() || undefined,
          guests: numericGuests > 0 ? numericGuests : undefined,
          budget: numericBudget >= 10 ? numericBudget : undefined,
        }),
      });

      const data = (await res.json()) as {
        improved?: string;
        error?: string;
      };

      if (!res.ok || !data.improved) {
        setPolishError(
          data.error || "Could not polish notes right now. Please try again."
        );
        return;
      }

      setPolishPreview(data.improved);
    } catch {
      setPolishError("Network error while polishing notes. Please try again.");
    } finally {
      setIsPolishing(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    stopVoiceCapture();

    const parsed = EventInputSchema.safeParse({
      eventType,
      date,
      budgetInr,
      currency,
      guests,
      venueType,
      startTime,
      endTime,
      notes,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit(parsed.data);
  }

  const notesBox = (
    <div
      className={`rounded-xl border bg-surface p-3 pb-6 transition-colors ${
        voiceState === "listening"
          ? "border-accent/70"
          : "border-subtle focus-within:border-accent"
      }`}
    >
      <textarea
        id="notes"
        rows={3}
        maxLength={1000}
        disabled={isSubmitting}
        placeholder={
          voiceState === "listening"
            ? "Listening…"
            : "e.g. Vegetarian catering only, need stage mic & projector, quiet acoustic corner"
        }
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="block w-full resize-none bg-transparent text-sm text-ink placeholder:text-stone/60 focus:outline-none"
      />
      {interimText && (
        <p className="mt-1 text-xs italic text-stone">{interimText}</p>
      )}
    </div>
  );

  const submitButton = (
    <GlowButton
      type="submit"
      disabled={isSubmitting}
      trigger="always"
      colors={["#38BDF8", "#10B981"]}
      className="min-h-[48px] w-full font-mono text-[13px] font-bold"
    >
      {isSubmitting ? (
        <>
          <LibraryErrorBoundary
            fallback={<Sparkles className="h-4 w-4 animate-pulse" />}
          >
            <ThinkingOrb size={20} state="connecting" theme="dark" />
          </LibraryErrorBoundary>
          Calling the team
        </>
      ) : (
        <>
          <Sparkles className="h-4 w-4 text-accent" />
          Assemble the team
        </>
      )}
    </GlowButton>
  );

  return (
    <div className="stitched-card overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-4">
          <div>
            <h2 className="font-display text-xl uppercase text-ink">
              EVENT BRIEF
            </h2>
            <p className="font-body text-sm text-stone">
              Fill in your constraints or load a sample.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleFillSample}
            disabled={isSubmitting}
          >
            <Wand2 className="h-3.5 w-3.5 text-accent" />
            Try a sample event
          </Button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6 font-body">
          {/* 6 Event Type Cards + Custom Input */}
          <div className="space-y-3">
            <label
              htmlFor="eventType"
              className="block font-mono text-[13px] font-bold text-ink"
            >
              Event type <span className="text-accent">*</span>
            </label>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {EVENT_CARDS.map((card) => {
                const Icon = card.icon;
                const active =
                  eventType.trim().toLowerCase() === card.title.toLowerCase();
                return (
                  <button
                    key={card.title}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setEventType(card.title)}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-accent bg-accent-soft"
                        : "border-subtle bg-canvas hover:border-ink/30"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-accent" : "text-stone"
                        }`}
                      />
                      <span
                        className={`h-2.5 w-2.5 rounded-full border ${
                          active
                            ? "border-accent bg-accent"
                            : "border-subtle bg-transparent"
                        }`}
                      />
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      {card.title}
                    </p>
                    <p className="text-xs text-stone">{card.subtitle}</p>
                  </button>
                );
              })}
            </div>

            <Input
              id="eventType"
              name="eventType"
              placeholder="Or type any custom event type…"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.eventType)}
            />
            {fieldErrors.eventType && (
              <p className="text-xs font-medium text-danger" role="alert">
                {fieldErrors.eventType}
              </p>
            )}
          </div>

          {/* Date, Start Time, End Time */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="eventDate"
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold text-ink"
              >
                <Calendar className="h-3.5 w-3.5 text-stone" />
                Event date <span className="text-accent">*</span>
              </label>
              <Input
                id="eventDate"
                name="date"
                type="date"
                min={today}
                value={date}
                disabled={isSubmitting}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(fieldErrors.date)}
              />
              {fieldErrors.date && (
                <p className="text-xs font-medium text-danger" role="alert">
                  {fieldErrors.date}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="startTime"
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold text-ink"
              >
                <Clock className="h-3.5 w-3.5 text-stone" />
                Start time
              </label>
              <Input
                id="startTime"
                type="time"
                value={startTime}
                disabled={isSubmitting}
                onChange={(e) => setStartTime(e.target.value)}
                aria-invalid={Boolean(fieldErrors.startTime)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="endTime"
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold text-ink"
              >
                <Clock className="h-3.5 w-3.5 text-stone" />
                End time
              </label>
              <Input
                id="endTime"
                type="time"
                value={endTime}
                disabled={isSubmitting}
                onChange={(e) => setEndTime(e.target.value)}
                aria-invalid={Boolean(fieldErrors.endTime)}
              />
            </div>
          </div>

          {/* Total Budget (with Currency selector) & Guests */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="currency"
                className="block font-mono text-[13px] font-bold text-ink"
              >
                Currency
              </label>
              <select
                id="currency"
                value={currency}
                disabled={isSubmitting}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="flex min-h-[44px] w-full rounded-lg border border-subtle bg-surface px-3.5 py-2 text-sm text-ink"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="budgetInr"
                className="block font-mono text-[13px] font-bold text-ink"
              >
                Total budget <span className="text-accent">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone">
                  {currencyMeta.symbol}
                </span>
                <Input
                  id="budgetInr"
                  name="budgetInr"
                  type="number"
                  min={currencyMeta.min}
                  step={currencyMeta.step}
                  value={budgetInr}
                  disabled={isSubmitting}
                  onChange={(e) => setBudgetInr(e.target.value)}
                  className="pl-8 tabular-nums"
                  aria-invalid={Boolean(fieldErrors.budgetInr)}
                />
              </div>
              {numericBudget > 0 && (
                <p className="text-xs text-stone tabular-nums">
                  {formatCurrency(numericBudget, currency)}
                  {perGuest > 0 &&
                    ` (~${formatCurrency(perGuest, currency)}/guest)`}
                </p>
              )}
              {fieldErrors.budgetInr && (
                <p className="text-xs font-medium text-danger" role="alert">
                  {fieldErrors.budgetInr}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="guests"
                className="flex items-center gap-1.5 font-mono text-[13px] font-bold text-ink"
              >
                <Users className="h-3.5 w-3.5 text-stone" />
                Number of guests <span className="text-accent">*</span>
              </label>
              <Input
                id="guests"
                name="guests"
                type="number"
                min={1}
                max={5000}
                value={guests}
                disabled={isSubmitting}
                onChange={(e) => setGuests(e.target.value)}
                className="tabular-nums"
                aria-invalid={Boolean(fieldErrors.guests)}
              />
              {fieldErrors.guests && (
                <p className="text-xs font-medium text-danger" role="alert">
                  {fieldErrors.guests}
                </p>
              )}
            </div>
          </div>

          {/* NOTES FOR THE TEAM + DITHERED VOICEBEAM + TOOLBAR */}
          <div className="space-y-2.5 border-t border-subtle pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <label
                  htmlFor="notes"
                  className="block font-mono text-[13px] font-bold text-ink"
                >
                  Notes for the team
                </label>
                <span className="font-hand text-base text-workhorse">
                  talk, we&apos;ll tidy it
                </span>
              </div>
              <span className="font-mono text-xs text-stone tabular-nums">
                {notes.length}/1000
              </span>
            </div>

            <LibraryErrorBoundary fallback={notesBox}>
              <VoiceBeam
                type="default"
                look="dither"
                colorVariant="colorful"
                theme="dark"
                stream={mic.stream}
                level={
                  isPolishing
                    ? 0.75
                    : voiceState === "listening"
                    ? 0.55
                    : 0
                }
                idle={voiceState === "listening" ? 0.42 : 0}
                active={voiceState === "listening" || isPolishing}
                strength={voiceState === "listening" || isPolishing ? 1 : 0}
                pixelGlow={0.6}
              >
                {notesBox}
              </VoiceBeam>
            </LibraryErrorBoundary>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant={voiceState === "listening" ? "default" : "outline"}
                onClick={() => void handleToggleVoice()}
                disabled={isSubmitting}
                className="min-h-[44px]"
              >
                {voiceState === "listening" ? (
                  <>
                    <Square className="h-3 w-3" />
                    Stop
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 text-accent" />
                    Speak notes
                  </>
                )}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={
                  isSubmitting || isPolishing || notes.trim().length < 10
                }
                onClick={() => void handlePolishNotes()}
                className="min-h-[44px]"
              >
                {isPolishing ? (
                  <>
                    <LibraryErrorBoundary
                      fallback={<Sparkles className="h-3.5 w-3.5 animate-pulse" />}
                    >
                      <ThinkingOrb size={20} state="composing" theme="dark" />
                    </LibraryErrorBoundary>
                    Improving…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    Improve with AI
                  </>
                )}
              </Button>
            </div>

            <div aria-live="polite" className="space-y-1 text-xs">
              {voiceStatusMsg && (
                <p
                  className={
                    voiceState === "denied" || voiceState === "error"
                      ? "text-danger"
                      : "text-stone"
                  }
                >
                  {voiceStatusMsg}
                </p>
              )}
              {polishError && <p className="text-danger">{polishError}</p>}
              <p className="text-stone">
                Voice is transcribed by your browser&apos;s speech service.
              </p>
            </div>

            {polishPreview && (
              <div className="rounded-xl border border-accent/40 bg-accent-soft p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-accent">
                    Suggested rewrite
                  </span>
                  <span className="text-xs text-stone tabular-nums">
                    {polishPreview.length}/600
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  {polishPreview}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="default"
                    onClick={() => {
                      setNotes(polishPreview);
                      setPolishPreview(null);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Use this
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPolishPreview(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                    Keep mine
                  </Button>
                </div>
              </div>
            )}

            {fieldErrors.notes && (
              <p className="text-xs font-medium text-danger" role="alert">
                {fieldErrors.notes}
              </p>
            )}
          </div>

          {/* ANIMATED VENUE ACCORDION */}
          <div className="border-t border-subtle pt-3">
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              aria-expanded={showOptional}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-stone hover:text-ink cursor-pointer"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  showOptional ? "rotate-180" : ""
                }`}
              />
              Optional details
            </button>

            <AnimatePresence initial={false}>
              {showOptional && (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 space-y-1.5">
                    <label
                      htmlFor="venueType"
                      className="block text-sm font-medium text-ink"
                    >
                      Venue Type
                    </label>
                    <select
                      id="venueType"
                      value={venueType}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        setVenueType(e.target.value as EventInput["venueType"])
                      }
                      className="flex min-h-[44px] w-full rounded-lg border border-subtle bg-surface px-3.5 py-2 text-sm text-ink"
                    >
                      <option value="">Any / Flexible</option>
                      <option value="indoor">Indoor Hall / Banquet</option>
                      <option value="outdoor">Outdoor / Lawn</option>
                      <option value="campus">College Campus</option>
                      <option value="home">Home / Rooftop</option>
                      <option value="hybrid">Hybrid (In-person + Stream)</option>
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {submitButton}
        </form>
      </div>
    </div>
  );
}
