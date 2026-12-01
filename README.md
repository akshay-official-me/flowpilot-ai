# FlowPilot AI

AI workflow automation for small businesses: turn a messy inbox of leads and support emails into a prioritised pipeline.

**Live demo:** https://flowpilot-ai-69w.pages.dev

![FlowPilot AI screenshot](docs/screenshot.png)

## The problem
Small teams read every enquiry by hand, decide what matters, copy details into a spreadsheet or CRM and write similar replies again and again. FlowPilot automates the triage step and keeps a human in the loop.

## Features
- Paste leads or support emails (or load 6 fictional samples).
- AI **classifies** (sales lead, support, partnership, spam, other), **extracts fields** to a fixed JSON schema (name, company, email, budget, deadline, interest, urgency, sentiment) and **drafts a reply**.
- **Priority score (0–100)** computed locally and deterministically from the extracted signals, so it is explainable and unit-tested.
- **Pipeline board** (New → Qualified → Replied → Closed), sorted by priority; editable draft replies.
- **Export CSV** (formula-injection safe) or **send to a webhook** (Slack message or generic JSON for Zapier / n8n) with your own URL.
- **Demo mode** (no key; recorded results on the samples) and **Use my own key** (OpenAI, Anthropic or Gemini). Light/dark, responsive, keyboard accessible.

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
Everything runs in the browser; there is no backend or database.

## Tech stack
Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS 4 · Vitest · Playwright · ESLint/Prettier · GitHub Actions.

## Run locally
```bash
npm install
npm run dev          # http://localhost:3000
npm run lint && npm test && npm run build && npm run e2e
```
Deploy the `out/` folder to any static host (e.g. `wrangler pages deploy out --project-name flowpilot-ai`).

## Honest notes
- **BYOK path untested with a live key.** The own-key mode is covered by mocked-provider tests only; it has not been run against a real provider key.
- Demo mode is pre-recorded for the six sample messages. Pasted text in demo mode uses a simple keyword heuristic, not AI, and is labelled as such.
- Your API key lives only in tab memory and goes only to the provider you choose. Message text is sent to that provider in own-key mode.
- Browsers hide responses from cross-origin webhooks, so "sent" means the request was dispatched; confirm delivery on the Slack/Zapier/n8n side. Requests use `text/plain` to avoid CORS preflight, which Slack and most automation hooks accept.
- State is not persisted: reloading clears the board. Sample people and companies are fictional.
- AI classification can be wrong; drafts are suggestions to review before sending.

## Built by
Built by **Akshay Kumar — available for freelance** AI & full-stack work. Profile links: _to be added_.

MIT licensed.
