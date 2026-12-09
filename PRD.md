# PRD: The Agent Trio — AI Event Planner

## 1. Overview
**The Agent Trio** is a web application where three specialized AI agents collaborate in real time to turn a short event brief into a practical, validated, ready-to-execute event plan (schedule, INR budget split, and prioritized checklist).

## 2. Problem Statement
Planning an event (college fest, workshop, birthday party, corporate meetup) usually leaves people juggling spreadsheets, clashing timelines, forgotten logistics, and unrealistic budgets. Single-shot AI prompts often hallucinate totals that don't add up, overlap schedule slots, or miss event-specific essentials.

**Solution:** A visible multi-agent pipeline with deterministic TypeScript validation and an adversarial reviewer ("Devil's Advocate") that catches errors and forces targeted revisions before presenting the final plan.

## 3. Target Users
- Student organizers (college fests, hackathons, club events)
- Community & workshop hosts
- Individuals planning personal milestones (birthdays, family gatherings)

## 4. Core Inputs (Validated with `zod`)
- **Event type** (required, string, 2–80 chars, with quick-select suggestions: *College Fest*, *Tech Workshop*, *Birthday Party*, *Hackathon*, *Housewarming*)
- **Date** (required, `YYYY-MM-DD`, must not be in the past)
- **Budget in INR** (required, positive integer/number in `₹`, e.g. ₹1,000 – ₹1,00,00,000)
- **Number of guests** (required, integer, 1 to 5000)
- **Optional fields**:
  - Venue type (`indoor` | `outdoor` | `hybrid` | `home` | `campus`)
  - Start time (`HH:MM`, default sensible for event type)
  - Special notes (max 500 chars, treated strictly as untrusted data)

## 5. Multi-Agent Pipeline (`/lib/agents/`)
1. **Mastermind**: Analyzes inputs and outputs JSON: ordered `steps` (`id`, `title`, `assigned_to: "workhorse"`, `feeds: "schedule" | "budget" | "checklist"`) + 2–3 key planning constraints.
2. **Workhorse**: Executes Mastermind's steps and outputs structured JSON:
   - `schedule`: `{ start, end, title, owner }[]` (`HH:MM`)
   - `budget`: `{ category, amount, percent, rationale }[]` (including an explicit 5–10% Reserve line)
   - `checklist`: `{ title, category, due, priority }[]` (relative due dates like `T-7 days`)
3. **Deterministic Validators** (pure TypeScript, no LLM):
   - **Budget Total**: Categories + explicit 5–10% reserve equal user's budget exactly.
   - **Schedule Integrity**: Valid `HH:MM` times, `start < end`, no overlapping intervals, within a sensible day window.
   - **Checklist Coverage**: Non-empty and covers core essentials for the event type (e.g. venue/space, food/refreshments, logistics/av, safety/contingency).
   - **Per-Guest Sanity Check**: Flags unrealistic per-guest spend (e.g., too low for catering/venue expectations or wildly skewed categories).
4. **Devil's Advocate**: Reviews Workhorse's plan + validator results and returns JSON:
   - `verdict`: `"approve" | "reject"`
   - `issues`: `{ severity, area, description, suggestedFix }[]`
   - `residualRisks`: 2–3 remaining risks to watch out for.
5. **Revision Loop**:
   - On `"reject"`, Workhorse receives the specific issues for a targeted revision.
   - **Hard cap: 2 revision rounds.** If still not approved after 2 rounds, return the best plan with unresolved issues clearly labelled as open risks.

## 6. Key Functional Requirements
- **Provider-agnostic LLM wrapper** (`/lib/llm.ts`) using `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` (defaulting to Gemini API), server-side only.
- **Resilience**: `zod` validation on every LLM response, 1 automatic retry on malformed JSON, request timeouts, friendly rate-limit/provider error messages.
- **Live Streaming (SSE)**: `/api/plan` streams progress events (`agent`, `status`, `message`, `round`, and final payload) to the client.
- **Agent Room UI**: Shows Mastermind, Workhorse, and Devil's Advocate as distinct characters with live status, round indicator, and visible reject → fix cycles.
- **Result View**:
  - Tabs: **Schedule** (timeline), **Budget** (CSS/SVG bars + INR amounts + %), **Checklist** (checkable, grouped by due date), **Risks & Review Log** (validator + Devil's Advocate findings & resolutions).
  - Actions: Copy as text, Print-friendly view, Regenerate, and optional `localStorage` history.
- **Accessibility & Responsiveness**: Mobile-first from 360px, `aria-live` updates, keyboard navigable, `prefers-reduced-motion` support.

## 7. Non-Goals (Out of Scope for 4h Hackathon)
- User authentication or database persistence
- Real vendor booking or payment processing
- Multi-user real-time collaboration
