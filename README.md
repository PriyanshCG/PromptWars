# The Agent Trio — AI Event Planner

A multi-agent AI Event Planner built from scratch with Next.js (App Router), TypeScript, Tailwind CSS, and `zod`. Enter your event type, date, INR budget, and guest count—three specialized AI agents collaborate in real time to produce a validated schedule, INR budget split, and preparation checklist.

## Live Demo
- **Live URL:** `https://your-vercel-deployment-url.vercel.app` *(replace with your Vercel URL after deploying)*

## Problem Addressed
Single-shot AI event prompts frequently hallucinate budget totals that don't add up, schedule blocks that overlap, or miss essential logistics. **The Agent Trio** solves this by pairing LLM agents with deterministic TypeScript validators and an adversarial reviewer ("Devil's Advocate") that rejects flawed drafts and forces targeted revisions before presenting the final plan.

## Agent Architecture
1. **Mastermind** (`/lib/agents/mastermind.ts`): Analyzes the event brief and outputs structured planning steps (`schedule | budget | checklist`) plus 2–3 key constraints.
2. **Workhorse** (`/lib/agents/workhorse.ts`): Executes Mastermind's steps to generate the `HH:MM` run-of-show schedule, INR budget split (including an explicit 5–10% reserve), and relative-due-date checklist.
3. **Deterministic Validators** (`/lib/validators/`): Pure TypeScript checks (no LLM) verify:
   - Exact budget sum + 5–10% explicit reserve
   - Non-overlapping `HH:MM` schedule blocks within a sensible day window (`06:00–23:59`)
   - Checklist coverage of core event essentials
   - Per-guest cost sanity check
4. **Devil's Advocate** (`/lib/agents/devils-advocate.ts`): Audits the plan and validator report, returning `approve` or `reject` with specific fixes and residual risks.
5. **Orchestrator** (`/lib/agents/orchestrator.ts`): Streams progress via Server-Sent Events (`/api/plan`) and enforces a **hard cap of 2 revision rounds**. If unresolved after 2 rounds, it returns the best plan with remaining issues clearly labelled as open risks.

## Pages & Design Direction
- **`/` (Landing)**: Midnight Ink (`#0A0C0B`) & Saffron (`#F4A62A`) **textile poster** experience — stacked giant headline mixing `Bricolage Grotesque` uppercase & `Instrument Serif` italic, hand-drawn SVG scribble underline, 3 hanging stitched agent cards (`BotAvatar`), CSS-only marquee ticker, outlined step numerals, validator patch badges, gingham CTA band, and selvedge footer strip.
- **`/plan/new` (Brief Form)**: Step 1 of 2 — `zod`-validated event brief with `Space Mono` field labels, stitched card, `VoiceBeam` + Web Speech API (`en-IN`, 60s auto-stop), **"Improve with AI"** (`/api/notes/polish` preview with Use this / Keep mine), animated Optional details accordion, and `GlowButton` + `BorderBeam` submit CTA. *Privacy note: Voice is transcribed by your browser's speech service; audio is never stored or sent to our servers.*

## Fonts & Licences
All 5 fonts are loaded via `next/font/google` under the **SIL Open Font License (OFL)**:
- **Bricolage Grotesque** (`--font-display`, weight 800, preloaded)
- **Instrument Sans** (`--font-body`, weights 400–700, preloaded)
- **Instrument Serif** (`--font-serif`, italic)
- **Space Mono** (`--font-mono`, weights 400/700)
- **Caveat Brush** (`--font-hand`, weight 400)
- **`/plan/run` (Agent Room & Results)**: Step 2 of 2 — live SSE Agent Room with per-agent accents (Mastermind Saffron `#F4A62A`, Workhorse Mint `#3FD9B0`, Devil's Advocate Vermilion `#FF5B3A`), `BorderBeam`, dramatic rejection/fix banners, deterministic Checks strip, Plan Health summary, 5 result tabs, and a light print stylesheet.

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4, custom shadcn/ui primitives, Lucide icons, CSS/SVG budget bars, and interactive AI components (`border-beam`, `thinking-orbs`, `voice-glow`, `bot-avatars`, `distortion-waves`)
- **Validation:** `zod` for form input and all LLM JSON outputs
- **Animation & Scroll:** `motion` (Framer Motion) + `Lenis` (with `prefers-reduced-motion` support) + pure CSS/SVG textile animations
- **LLM Wrapper:** Provider-agnostic `/lib/llm.ts` (supports Gemini, OpenAI, Anthropic; defaults to Gemini `gemini-3.5-flash-lite`)

## Pricing, Demo Accounts & Demo Billing
- **Free (₹0):** No account required. 3 plans/day, 1 Devil's Advocate revision round, copy-as-text export, summary-only review log.
- **Pro (Demo, ₹499/month or ₹4,990/year):** Requires a local demo account (`/signup`). Unlimited plans, up to 2 revision rounds, Print/PDF export, full review log & risks, and saved history (last 10 plans on this device).
- **Organisations:** Custom tier with `mailto:` contact.
- **Honesty & Security Note:** **Demo account: stored only on this device. Demo billing: no payment is taken.** There is no real authentication, password, database, or payment processing. Account records (`trio:v1`), session (`trio:session:v1`), daily usage counters, and plan gating are enforced client-side in `localStorage` (`/lib/account.tsx`) and are **not a security boundary**; `maxRevisionRounds` (`1 | 2`) is validated server-side with `zod`.
- **`/pricing` & `/account`:** Uses `distortion-waves` (`DistortionWave`, `ssr: false` with `motion` fallback on `< 768px`, no WebGL2, or `prefers-reduced-motion`), `thinking-orbs` in the Checkout dialog, and `bot-avatars` (`pebble`, `clover` + crown, `hexagon` + round glasses + bow tie).

## Key Prompts
- System prompts live in `/lib/prompts/` (`mastermind.ts`, `workhorse.ts`, `devils-advocate.ts`) and enforce strict JSON-only schemas.
- User instructions and architectural decisions are logged in [PROMPTS.md](./PROMPTS.md).

## Environment Variables
Copy `.env.example` to `.env.local` and set your key (server-side only):

```env
LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.5-flash-lite
LLM_API_KEY=your_api_key_here
```

## How to Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts
- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm test` — Run deterministic validator & schema unit tests (`node --test tests/*.test.ts`)

## Polish & Audit Note
Built with the **Midnight Ink and Saffron** atmospheric dark design system and audited with **Hallmark** (`Nutlope/hallmark` `sloplint.mjs --genre atmospheric --scope app`), achieving **0 FAIL, 0 REFLEX, 0 WARN** across all stylesheets, pages, and UI components.
