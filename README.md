# FlowPilot AI

**An AI inbox agent that cuts manual triage: it classifies, extracts, scores and drafts replies for leads and support emails, turning a messy inbox into a prioritised, exportable pipeline while you stay in control.** A built portfolio demo of intelligent workflow automation by Akshay Kumar (AI engineer).

**Live demo:** https://flowpilot-ai-69w.pages.dev · **Source:** https://github.com/akshay-official-me/flowpilot-ai

**Lighthouse (mobile, 1 Dec 2026, measured on the previous design; not re-run since the 5 Dec redesign):** Performance 92–96 (3 runs, after the feature release) · Accessibility 100 · Best Practices 96–100 · SEO 100. axe-core: 0 violations (WCAG 2.1 AA + best practice) on every view, light and dark, at 360px and 1280px, with 44px touch targets.

![FlowPilot strip bay](docs/screenshot.png)

## Design: the strip bay (5 Dec 2026)
FlowPilot borrows from air traffic control. Every message becomes a flight strip (category colour holder, priority score, reply clock, run-trace ticks, clearance state), strips move across bays, a response clock plots what is due and what is late, and nothing leaves until a person gives clearance. Type: Barlow Condensed, Barlow and Azeret Mono. Light and dark, reduced motion respected.

## A full product, not a single page (wave 2, Dec 2026)
Landing page, one-click demo sign-in (no real accounts), a seeded workspace (22 fictional messages, no setup wizard), and a multi-page app: Strip bay (response clock, board, filters, bulk actions, strip drawer, record page with share link and print/PDF), Clearance (the approval queue), Automations, Evals, Analytics (run history plus board), Activity log, Team (mock roles), Integrations (webhooks, exports, API keys), Usage & billing (plans only, no payments), Settings (approval policy, tone, AI mode, backup, delete-all), Notifications, ⌘K palette, toasts, light/dark, 360px responsive.
- **Streaming drafts** with your own key (stop and regenerate); templates in demo mode.
- **Trust ladder:** "Ask first" (default) or auto-approve items whose weakest run-trace step is at least 80% confident. Policy approvals are logged as such.
- **Simulated, and labelled in the UI:** team, billing, API keys, notifications, and the run history behind Analytics (one run per sample message, plus your own runs). No real email connectors.
- Competitor research (6 products, public pages, unverified items marked): [research/COMPETITORS.md](research/COMPETITORS.md).

## The problem
Small teams read every enquiry by hand, decide what matters, copy details into a spreadsheet or CRM and write similar replies again and again. FlowPilot automates the triage step and keeps a human in the loop.

## Features
- **Intake:** paste text, import CSV / .eml / .mbox files (processed in your browser, up to 200 messages), or load a sample dataset: support tickets, sales leads or recruiting (fictional; each brings its own stages and rules on an empty board).
- AI **classifies**, **extracts fields** to a fixed JSON schema and **drafts replies**; the **priority score (0–100)** is computed locally and deterministically (unit-tested).
- **Board** with search, filters (stage, priority, tag, overdue), sorting, and bulk actions (move, tag, delete, export selected).
- **SLA timers:** due dates per priority (editable), overdue badges; the last stage counts as done.
- **Custom stages** and an **automation rules editor** (if text/category/urgency/sentiment/score/budget matches → move to stage, add tag or assign).
- **Reply drafts** in formal, friendly or brief tone with a copy button (template-based in demo mode, labelled; AI with your own key).
- **Analytics:** volume over time, priority mix, time in stage, overdue count, as SVG charts with data tables.
- **Agent run trace:** every message shows four expandable steps (classify → extract → score → draft), each with a confidence figure and its rationale. Confidence is the share of checkable evidence found in the message (cue words, extracted values that really appear in the text, draft quality checks), not a probability reported by a model.
- **Human approval queue:** nothing is exported or sent to a webhook until a person approves it. Approve, edit the draft and approve, or reject. Rejections and edits are kept in an audit trail (edits store before/after text); editing an approved draft sends it back to the queue.
- **Eval panel:** runs the pipeline over 18 hand-labelled fictional messages and shows accuracy per category plus urgency, sentiment, buying-intent and budget accuracy, with the misses listed. Demo mode evaluates the keyword heuristic (not the recorded sample answers); with your own key it evaluates your model (18 calls on your account).
- **Per-item activity log**, tags and assignee.
- **Integrations:** export CSV, JSON, Notion (CSV) or Airtable (JSON); webhook templates for Slack, Discord, Teams and generic JSON with a delivery/retry log and manual retry.
- **Persistence** in this browser (localStorage), keyboard shortcuts (press ?), light/dark, responsive.
- **Demo mode** (no key) and **Use my own key** (OpenAI, Anthropic or Gemini).

![Analytics view](docs/analytics.png)

## How it works
Paste messages (or load the six fictional samples) → the AI step returns JSON that is validated against a fixed schema (one retry on bad output) → a local, deterministic function turns the extracted signals into a 0–100 priority → cards land on the board, sorted by priority → export CSV or POST to your webhook.

## Architecture
```mermaid
flowchart LR
  A[Pasted / sample messages] --> B{AI mode}
  B -- Demo --> C[Recorded results + keyword heuristic]
  B -- Own key --> D[completeChat + extractJSON]
  D --> E[parseAnalysis: schema validation, 1 retry]
  C --> F[scorePriority]
  E --> F
  F --> G[Pipeline board]
  G --> H[CSV download]
  G --> I[Webhook: Slack / Zapier / n8n]
  D -. direct from browser .-> P[(OpenAI / Anthropic / Gemini)]
```
Everything runs in the browser; there is no backend or database (state is kept in localStorage).

## Tech stack
Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS 4 · Vitest · Playwright (Chromium + Firefox) · ESLint/Prettier · Cloudflare Pages.

## Webhook payloads (verified)
Delivery is covered by an end-to-end test that clicks *Send to webhook* in a real browser (Chromium and Firefox) against a real local HTTP echo server and checks the received request: `POST`, `content-type: text/plain;charset=UTF-8`, JSON body. A captured example of both formats is in [`docs/webhook-payload-example.json`](docs/webhook-payload-example.json).

## Run locally
```bash
npm install
npm run dev          # http://localhost:3000
npm run lint && npm test && NODE_ENV=production npm run build && npm run e2e   # e2e runs in Chromium and Firefox
```
Deploy the `out/` folder to any static host (e.g. `wrangler pages deploy out --project-name flowpilot-ai`).

## Honest notes
- **BYOK path untested with a live key.** The own-key mode is covered by mocked-provider tests only; it has not been run against a real provider key.
- Demo mode is pre-recorded for the six sample messages. Pasted text in demo mode uses a simple keyword heuristic, not AI, and is labelled as such.
- Your API key lives only in tab memory and goes only to the provider you choose. Message text is sent to that provider in own-key mode.
- Browsers hide responses from cross-origin webhooks, so "sent" means the request was dispatched; confirm delivery on the Slack/Zapier/n8n side. Requests use `text/plain` to avoid CORS preflight, which Slack and most automation hooks accept.
- The board is saved only in this browser (localStorage, ~5 MB limit); clearing site data erases it. The webhook URL and API key are never saved. Sample people and companies are fictional, and sample timestamps are synthetic.
- Discord and Teams payloads are tested against a local server only, not live endpoints. Discord replies are checked for status; Slack, Teams and generic are fire-and-forget (opaque response). The delivery log stores the host only.
- Rules can be edited in place; stage and rule limits are small by design. IndexedDB was not used.
- axe-core and 44px target checks run in Chromium (axe crashes the Firefox page on the build host); functional e2e runs in Chromium and Firefox.
- Tested in Chromium and Firefox; Safari/WebKit was not tested (browser could not run on the build host).
- Trace confidence is evidence-based and explained, not a calibrated probability. The eval set is small (18 cases) and hand-labelled by the author, so treat the numbers as a smoke test, not a benchmark.
- Items saved before the approval feature load as "awaiting approval".
- AI classification can be wrong; drafts are suggestions to review before sending.

## Built by
Built by **Akshay Kumar — available for freelance** AI & full-stack work. Profile links: _to be added_.

MIT licensed.

## Auto-deploy

Every push to `main` runs lint, tests, build and browser tests in [GitHub Actions](https://github.com/akshay-official-me/flowpilot-ai/actions). If all pass, the build is deployed to https://flowpilot-ai-69w.pages.dev (Cloudflare Pages).
