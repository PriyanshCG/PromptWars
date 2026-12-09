# AGENTS.md: Rules for the Coding Agent

Project: **The Agent Trio** (AI Event Planner). A hackathon build with a hard 4-hour window.
Read this file fully before every task. If anything here conflicts with a request, stop and ask.

## 1. Project Context

The user enters event type, date, budget (INR) and number of guests. Three AI agents collaborate to produce a schedule, budget split and checklist:

- **Mastermind** breaks the task into steps and assigns them.
- **Workhorse** completes each step.
- **Devil's Advocate** checks for mistakes and risks (overspending, clashing timings, forgotten items) and sends work back to be fixed.

Goal: a plan that is practical, checked and ready to use. The app must be deployed and work on a phone.

## 2. Hackathon Hard Rules (never break)

1. Build from scratch. No pre-built templates, starter kits or cloned projects. Individual open-source library components are allowed.
2. Repository must stay **under 10 MB** and use **one branch only** (`main`). Never create other branches.
3. **No secrets in the repo.** API keys live only in environment variables, are read only in server code, and `.env*` stays in `.gitignore`. Provide `.env.example` with placeholders only.
4. Compress all images. No video files, no large Lottie or font files. Prefer SVG and CSS.
5. Log every significant instruction from the user in `PROMPTS.md` (date/time, prompt text, purpose, tool used). Append only. Never rewrite history.
6. `README.md` must exist and stay current: description, problem addressed, agent architecture, tools and libraries used, key prompts, how to run, env vars, live URL.
7. Keep the app runnable after every change. A working demo always beats an unfinished feature.

## 3. Tech Stack (use only this; ask before adding anything)

- Next.js (App Router) + TypeScript (strict mode)
- Tailwind CSS + shadcn/ui
- zod for all input and LLM output validation
- `motion` (Framer Motion) for animation, Lenis for smooth scroll
- 2 to 3 React Bits or Magic UI components, only where they serve the content
- CSS/SVG for charts (no chart library)
- LLM access only through `/lib/llm.ts` (provider-agnostic; env: `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`; default Gemini)
- No database. Demo accounts, plan state, usage counts, and saved plan history live in `localStorage` (`/lib/account.tsx`, approved exception: still no auth libraries and no database).
- Deploy target: Vercel

Do not add: ORMs, auth libraries, state libraries, extra UI kits, extra animation libraries, or any package that duplicates the above. Before installing a dependency, state why it is needed and whether the stack already covers it.

## 4. Project Structure

```
/app
  page.tsx                  landing + form
  plan/                     agent room + result views
  api/plan/route.ts         streaming pipeline endpoint (server only)
/components
  ui/                       shadcn primitives
  agents/                   agent cards, live feed
  plan/                     schedule, budget, checklist, risks views
/lib
  llm.ts                    provider wrapper (only place that calls the LLM)
  agents/
    mastermind.ts
    workhorse.ts
    devils-advocate.ts
    orchestrator.ts         loop: plan, execute, validate, review, revise
  validators/               pure TypeScript checks (no LLM)
  schemas.ts                zod schemas for inputs and every agent output
  prompts/                  system prompts as separate text/ts files
/tests                      validator unit tests
PROMPTS.md  README.md  AGENTS.md  PRD.md  DESIGN.md  .env.example
```

Inspect the existing structure before creating files. Reuse existing components and utilities; do not duplicate them.

## 5. Code Quality

- TypeScript strict. No `any`. Infer types from zod schemas (`z.infer`).
- Small, single-purpose functions and components. Name things clearly (`validateBudgetTotal`, not `check1`).
- No dead code, commented-out blocks or leftover `console.log`.
- Handle every async path: loading, success, empty and error states.
- Keep changes focused. Do not refactor or restyle unrelated code.
- Run lint, type check and build before reporting a task done.

## 6. Agent Pipeline Rules

1. **Mastermind** returns JSON: steps (`id`, `title`, `assigned_to`, `feeds` = schedule | budget | checklist) plus 2 to 3 key constraints.
2. **Workhorse** returns structured JSON:
   - schedule: `start`, `end` (HH:MM), `title`, `owner`
   - budget: categories with `amount`, `percent`, `rationale`
   - checklist: `title`, `category`, `due` (relative, e.g. "T-7 days"), `priority`
3. **Validators run in plain TypeScript, never by LLM:**
   - budget categories plus an explicit reserve line (5 to 10 percent) equal the user's total budget exactly
   - no overlapping schedule items; all times valid and in a sensible day
   - checklist non-empty and covers essentials for the event type
   - per-guest cost sanity check
4. **Devil's Advocate** receives the plan and the validator results. It returns `verdict` (approve | reject), `issues` (severity, area, description, suggested fix) and 2 to 3 residual risks.
5. On reject, send issues back to Workhorse for a **targeted revision**. **Maximum 2 revision rounds.** If still unresolved, return the best plan with open issues clearly labelled. Never loop indefinitely.
6. Every LLM call: validate with zod, retry once on invalid JSON, apply a timeout, and turn rate-limit or provider errors into friendly messages.
7. Stream progress events to the client (agent, status, message, round). The user must see each agent working, including rejections and fixes.
8. Keep prompts in `/lib/prompts`, not inline. Prompts must state the role, the exact output schema, and "return JSON only".

## 7. Security and Secrets

- Never hardcode, log or expose keys. Never send the API key to the client. No `NEXT_PUBLIC_` prefix on secrets.
- All LLM calls happen in server route handlers only.
- Validate and length-limit all user input server-side (zod). Treat user text as untrusted: pass it to prompts as data, and never let it override system instructions.
- Render model output as text, not raw HTML. No `dangerouslySetInnerHTML`.
- Add basic abuse protection: input size limits, a sensible request timeout, and a simple per-IP rate limit if time allows.
- Error responses must not leak stack traces, prompts or keys.
- Before the first commit and before deploy, check that no secret appears in the working tree or git history.

## 8. Design and UX

- Follow `DESIGN.md`: Midnight Ink and Saffron dark theme (`#0A0C0B` / `#121614` / `#ECE7DA`), 5-font editorial poster type system (`Bricolage Grotesque`, `Instrument Serif`, `Space Mono`, `Caveat Brush`, `Instrument Sans`), and pure-CSS/SVG textile language (stitched cards, woven texture, fabric labels, patch badges, selvedge footer, gingham CTA band). Avoid generic purple-gradient AI templates and 3D assets.
- Mobile-first from 360px. Test at 360, 768 and 1280.
- Accessibility: sufficient contrast, visible focus states, labels on all inputs, `aria-live` for agent updates, full keyboard use.
- Respect `prefers-reduced-motion` for all animation and for Lenis.
- Animation must have a purpose (progress, feedback, hierarchy). No decorative effects that hurt performance.
- Include print-friendly styles for the result view.

## 9. Testing

- Unit-test the validators (budget sum, time overlap, checklist coverage) and the zod schemas.
- Manually verify the core flow end to end: form, agent room, result, regenerate.
- Test the failure paths: invalid input, LLM timeout, malformed JSON, rejected-then-fixed plan.
- Do not weaken a check or delete a test to make it pass. Find the root cause.

## 10. Git and Change Discipline

- Single branch: `main`. Small, meaningful commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Check `git status` before committing. Never commit `.env*`, `node_modules`, `.next` or build output.
- Check repo size before the final push (must stay under 10 MB).
- Do not rewrite unrelated files or silently change requirements.

## 11. Working Process

1. Inspect existing code and docs before changing anything.
2. For each task, state the approach briefly, implement, run, then report.
3. If a blocking ambiguity exists, stop and ask. Otherwise state your assumption and continue.
4. Priority order: working core pipeline, correct validators, clear Agent Room UI, polish, docs.
5. After each task, report: files changed, what was tested, any open issues, and the next recommended task. Append the user's instruction to `PROMPTS.md`.

## 12. Definition of Done (for submission)

- [ ] `npm install && npm run dev` works from a clean clone
- [ ] Production build passes and is deployed on a public URL that works on a phone
- [ ] Full flow works: input, three agents, at least one visible review, final plan
- [ ] No secrets in the repo; `.env.example` present
- [ ] Repo under 10 MB, one branch, public
- [ ] `README.md` complete with live URL; `PROMPTS.md` complete and honest