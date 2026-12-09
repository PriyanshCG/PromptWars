"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { MessageSquare, Send, X, Mic, Square } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMicrophone } from "voice-glow";
import { Button } from "@/components/ui/button";
import { GlowButton } from "@/components/ui/glow-button";
import { LibraryErrorBoundary } from "@/components/error-boundary";

const BotAvatar = dynamic(
  () => import("bot-avatars").then((m) => m.BotAvatar),
  { ssr: false }
);
const ThinkingOrb = dynamic(
  () => import("thinking-orbs").then((m) => m.ThinkingOrb),
  { ssr: false }
);
const VoiceBeam = dynamic(
  () => import("voice-glow").then((m) => m.VoiceBeam),
  { ssr: false }
);

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Estimate INR budget for 100 guests",
  "How does Devil's Advocate work?",
  "What is in Pro (demo)?",
];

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
  abort?: () => void;
}

export function EventChatbot() {
  const prefersReduced = useReducedMotion();
  const mic = useMicrophone();
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const startingRef = useRef(false);
  const hasSpeechRef = useRef(false);
  const baseInputRef = useRef("");
  const inputRef = useRef("");
  const micStopRef = useRef(mic.stop);
  micStopRef.current = mic.stop;
  const listRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  inputRef.current = input;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! Ask me about INR event budgets, timelines, or how Mastermind, Workhorse, and Devil's Advocate work.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    return () => {
      recRef.current?.abort?.();
      recRef.current?.stop();
      recRef.current = null;
      micStopRef.current();
    };
  }, []);

  function stopVoiceSession() {
    startingRef.current = false;
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    micStopRef.current();
    setListening(false);
  }

  async function toggleMic() {
    if (listening || recRef.current || startingRef.current) {
      stopVoiceSession();
      return;
    }

    if (typeof window === "undefined") return;

    if (!window.isSecureContext) {
      setErrorMsg("Voice input requires HTTPS or localhost.");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setErrorMsg(
        "Voice recognition isn't supported in this browser (try Chrome, Edge, or Safari). You can type your message instead."
      );
      return;
    }

    startingRef.current = true;
    hasSpeechRef.current = false;
    setErrorMsg(null);

    // Request mic permission / stream for visual VoiceBeam on desktop;
    // if getUserMedia conflicts or isn't needed on mobile, SpeechRecognition still runs.
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile) {
      try {
        await mic.start();
      } catch {
        // Check explicit permission denial via Permissions API or let SpeechRecognition report not-allowed
      }
    }

    // Guard in case user clicked stop while mic.start() was awaiting
    if (!startingRef.current) {
      micStopRef.current();
      return;
    }

    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    baseInputRef.current = inputRef.current.trim();

    rec.onresult = (ev) => {
      let transcript = "";
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0]?.transcript ?? "";
      }
      const cleaned = transcript.trim();
      if (cleaned) {
        hasSpeechRef.current = true;
        const combined = baseInputRef.current
          ? `${baseInputRef.current} ${cleaned}`
          : cleaned;
        setInput(combined.slice(0, 600));
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error ?? "unknown";
      stopVoiceSession();
      if (code === "not-allowed" || code === "service-not-allowed") {
        setErrorMsg(
          "Microphone permission denied. Please allow microphone access in your browser settings."
        );
      } else if (code === "audio-capture") {
        setErrorMsg("No microphone detected. Check your audio input device.");
      } else if (code === "no-speech") {
        setErrorMsg("No speech detected. Try speaking closer to the mic.");
      } else if (code === "network") {
        setErrorMsg(
          "Speech service network error. Check your connection or type your message."
        );
      } else if (code !== "aborted") {
        setErrorMsg("Voice recognition stopped unexpectedly. Please try again.");
      }
    };

    rec.onend = () => {
      const captured = hasSpeechRef.current;
      stopVoiceSession();
      if (!captured) {
        setErrorMsg((prev) =>
          prev ?? "No speech detected. Click Voice and speak clearly, or type your message."
        );
      }
    };

    try {
      rec.start();
      recRef.current = rec;
      startingRef.current = false;
      setListening(true);
    } catch {
      stopVoiceSession();
      setErrorMsg("Could not start voice recognition. Please try again.");
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    if (listening || recRef.current) {
      stopVoiceSession();
    }

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user" as const, content: trimmed },
    ].slice(-12);

    setMessages(nextMessages);
    setInput("");
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setErrorMsg(data.error ?? "Could not get a reply.");
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply! },
        ]);
      }
    } catch {
      setErrorMsg("Network error while contacting Trio Assistant.");
    } finally {
      setLoading(false);
    }
  }

  const chatInputField = (
    <input
      type="text"
      value={input}
      onChange={(e) => setInput(e.target.value)}
      maxLength={600}
      disabled={loading}
      placeholder="Ask about budgets, timings, or plans…"
      aria-label="Ask Trio Assistant"
      className="min-h-[44px] w-full rounded-lg border border-subtle bg-canvas px-3 py-2 text-sm text-ink placeholder:text-stone/70"
    />
  );

  return (
    <div className="no-print fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="Trio AI Assistant"
            initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="stitched-card stitch-saffron flex w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden bg-surface shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-subtle px-4 py-3">
              <div className="flex items-center gap-2.5">
                <LibraryErrorBoundary
                  fallback={
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mastermind text-xs font-bold text-accent-ink">
                      AI
                    </div>
                  }
                >
                  <BotAvatar
                    type="clover"
                    color="#F4A62A"
                    shading="plastic"
                    size={32}
                    theme="dark"
                    state={loading ? "working" : "default"}
                  />
                </LibraryErrorBoundary>
                <div>
                  <p className="font-mono text-xs font-bold text-ink">
                    Trio Assistant
                  </p>
                  <p className="text-[11px] text-stone">
                    Event planning &amp; INR guide
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {loading && (
                  <LibraryErrorBoundary fallback={null}>
                    <ThinkingOrb state="composing" size={20} theme="dark" />
                  </LibraryErrorBoundary>
                )}
                <button
                  type="button"
                  aria-label="Close assistant"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone hover:bg-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={listRef}
              aria-live="polite"
              className="max-h-[300px] min-h-[200px] space-y-2.5 overflow-y-auto p-4 text-sm"
            >
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "bg-accent text-accent-ink font-medium"
                        : "border border-subtle bg-canvas text-ink"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-full border border-subtle bg-canvas px-3 py-1 text-[11px] text-stone hover:border-accent hover:text-ink transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {errorMsg && (
                <p className="rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-xs text-danger">
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Input with VoiceBeam + Mic + Send */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="border-t border-subtle p-3 space-y-2"
            >
              {listening && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 rounded-md border border-accent/40 bg-accent-soft px-2.5 py-1 text-[11px] font-mono text-ink"
                >
                  <span className="h-2 w-2 rounded-full bg-danger animate-pulse" />
                  <span>Listening… speak now (click Stop when done)</span>
                </div>
              )}
              <LibraryErrorBoundary fallback={chatInputField}>
                <VoiceBeam
                  type="default"
                  look="dither"
                  colorVariant="colorful"
                  theme="dark"
                  stream={mic.stream}
                  level={loading ? 0.65 : listening ? 0.5 : 0}
                  idle={listening ? 0.4 : 0}
                  active={listening || loading}
                  strength={listening || loading ? 1 : 0}
                  pixelGlow={0.6}
                >
                  {chatInputField}
                </VoiceBeam>
              </LibraryErrorBoundary>

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={listening ? "default" : "outline"}
                  onClick={() => void toggleMic()}
                  disabled={loading}
                  aria-label={listening ? "Stop voice input" : "Speak message"}
                >
                  {listening ? (
                    <>
                      <Square className="h-3 w-3" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-accent" />
                      Voice
                    </>
                  )}
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  disabled={loading || !input.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </Button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom-Right Launcher */}
      <GlowButton
        type="button"
        trigger="always"
        colors={["#38BDF8", "#10B981"]}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close Trio AI assistant" : "Open Trio AI assistant"}
        className="min-h-[50px] px-4 py-2 font-mono text-xs font-semibold"
      >
        <LibraryErrorBoundary
          fallback={<MessageSquare className="h-4 w-4 text-accent" />}
        >
          <BotAvatar
            type="clover"
            color="#F4A62A"
            shading="plastic"
            size={30}
            theme="dark"
            interactive={false}
            state={open || loading ? "working" : "default"}
          />
        </LibraryErrorBoundary>
        <span>Ask Trio AI</span>
      </GlowButton>
    </div>
  );
}
