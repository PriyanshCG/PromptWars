import { NextRequest } from "next/server";
import { EventInputSchema, type PlanStreamEvent } from "@/lib/schemas";
import { runAgentPipeline } from "@/lib/agents/orchestrator";
import { LLMError } from "@/lib/llm";

export const runtime = "nodejs";
export const maxDuration = 60;

// Simple in-memory per-IP rate limiter (10 requests per 5 minutes)
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX = 10;
const ipRequests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipRequests.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX) {
    ipRequests.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipRequests.set(ip, timestamps);
  return false;
}

function encodeSse(event: PlanStreamEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  if (isRateLimited(ip)) {
    return Response.json(
      { error: "Too many plan requests. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    const text = await req.text();
    if (text.length > 8192) {
      return Response.json(
        { error: "Request payload is too large." },
        { status: 413 }
      );
    }
    rawBody = JSON.parse(text);
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = EventInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return Response.json(
      {
        error: firstIssue
          ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
          : "Invalid event brief inputs.",
      },
      { status: 400 }
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const result = await runAgentPipeline(parsed.data, (progress) => {
          controller.enqueue(encodeSse(progress));
        });
        controller.enqueue(encodeSse({ type: "final_plan", data: result }));
      } catch (err) {
        const message =
          err instanceof LLMError
            ? err.message
            : "An unexpected error occurred while generating the event plan.";
        controller.enqueue(encodeSse({ type: "error", message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
