# QA — flowpilot-ai Wave 2 (code 013ec79, live https://flowpilot-ai-69w.pages.dev) — 1 Dec 2026 — OVERALL: PASS (re-test after fixes)
**Re-test (live, fresh browser contexts): D1 was my test error, withdrawn.** My selector matched the wizard legend text ("or an empty desk") instead of the radio, so Sample inbox stayed selected. With the radio checked, Empty desk gives 0 messages. D2 fixed: viewer Settings all disabled with "Viewer: read only", no Add messages, reply box read-only. D3 fixed: axe 0 violations and no overflow on all 12 pages, landing and item page at 360 in light and dark. D4 Add button 61x44, no wrap. D5 viewer is Tomás Ruiz. D7 print hides buttons, white background. Open, low, non-blocking: D8, D9, viewer tone select on item detail still enabled.

Reviewer: QA Engineer 2. Against PRODUCT-UPGRADE.md + DESIGN-BAR.md. Real Chromium click-through of the live site, 1280 and 360, light and dark.

## Verdict by area
| Area | Verdict | Evidence |
|---|---|---|
| Clean clone, lint, unit, build, audit | PASS | `npm ci --include=dev` (NODE_ENV=production in this shell skips dev deps), lint 0, 75/75 tests, static build 19 routes, `npm audit` 0 vulns (also --omit=dev) |
| Secrets in git / bundle | PASS | git grep and built `out/` have no keys/tokens; BYOK key is React state only: not in localStorage/sessionStorage, lost on reload (stricter than the brief) |
| Headers / CSP | PASS | Live: CSP (default-src self, object-src none, frame-ancestors none, form-action none), nosniff, X-Frame DENY, referrer policy. No third-party requests in any flow (0 external except the user-typed webhook) |
| XSS | PASS | `<img onerror>`, `<script>`, `<svg onload>` in message text, tag, workspace name: rendered as text, 0 injected nodes, 0 dialogs. CSV export neutralises `= + - @`; webhook rejects `javascript:` |
| 12 pages + item page + share + print | PASS* | All load, 0 console/page errors, no horizontal overflow at 360 in either theme. Share link round-trips; bad/empty/tampered fragments show a clean "no snapshot" state; bogus item id and 404 are handled. Print hides sidebar (see D7) |
| Landing, demo sign-in, onboarding | PASS* | One-click Maya/Tomás, 3-step wizard, checklist. See D1 (Empty desk) |
| ⌘K, g-shortcuts, ? help | PASS | g i / g a / g e navigate, ⌘K "billing" navigates, ? opens help |
| Persistence | PASS | Approvals and board survive reload (localStorage `fp:ws`, `flowpilot:v1`) |
| Approvals queue, gate | PASS | Approve moves counts 8→7 waiting; Integrations says 6 held back when 2 approved; CSV had only approved rows; viewer has 0 Approve buttons |
| Exports / webhook | PASS | CSV (10 rows), JSON valid, Notion/Airtable present; webhook failure shows in delivery log: "Failed ✗ Network error…, 3 attempts, Retry". API keys labelled simulated ("do not authenticate anything") |
| Evals | PASS | 18 cases, runs live: 83% (15/18) with per-category table; honestly says it tests the heuristic |
| Light/dark, 360px | PASS* | Both designed, not inverted; 360 hamburger nav works. See D3, D8 |
| Accessibility (axe 2a/2aa/21aa/best-practice) | PASS (after D3 fix) | 0 violations on all 12 pages, item page and open detail panel (light+dark, 1280+360, settled), EXCEPT `scrollable-region-focusable` at 360 on landing and /workspace/team (D3). Earlier dark "color-contrast" hits were mid-transition artefacts, not real |
| research/COMPETITORS.md honesty | PASS | Spot-checked live pages today: Zapier $19.99 + "Approval requests", n8n "Human approval for tool calls", Lindy $29.99/$9,999.50/50 credits, Front $25/$65/$105 + $0.39. Complaints marked [not found], gaps stated. Not confirmed: n8n € prices (page is client-rendered, not found in static HTML) |
| Simulated parts labelled | PASS | Team, billing, keys, notifications, 28-day history labelled sample/simulated on page, landing FAQ and settings |
| Design review: no generic AI look | PASS | Own identity (dispatch-desk: dark green/amber/vermilion, Bricolage + Plex mono, custom icons, pipeline illustration, specific Northgate Studio sample data, no emoji icons, no lorem). Screenshots in docs/design-review/ (landing, overview, inbox, item, approvals, evals, analytics, 1280 + 360, light + dark) |

## Defects (numbered). D1 withdrawn, D2-D7 fixed and verified; D8, D9 open (low)
- **D1 (High, functional):** onboarding "Empty desk" still loads the 6 sample messages (overview shows MESSAGES 6, inbox 6 cards, LS `flowpilot:v1` created). `src/app/workspace/page.tsx:23` skips loading for `empty`, but use-board (`src/lib/use-board.ts:~25`) seeds samples when the board is empty and nothing is stored. Fix: persist an explicit "seeded/empty chosen" flag (or write empty state to `flowpilot:v1` on finish) so a deliberate empty desk stays empty and shows the empty state.
- **D2 (High, security/role):** Viewer (Tomás) can change Settings: approval policy (trust ladder to "Auto-approve confident"), AI mode, tone, switches, "Delete everything", and use Add messages; the change persists and is logged. Team page says "Roles control what each person can do", and only Save/Delete-all are disabled. Fix: disable all Settings controls and Add/import/delete/bulk actions for Viewer (and at least the trust ladder for Editor); show a "Viewer: read only" note.
- **D3 (Medium, a11y, axe serious):** `scrollable-region-focusable` at 360 on landing (`.overflow-x-auto` compare table) and /workspace/team. Fix: add `tabIndex={0}`, `role="region"` and `aria-label` to those scroll wrappers.
- **D4 (Low):** Item page/detail "Add" tag button wraps to "Ad / d" even at 1280 (`min-w` or `shrink-0 whitespace-nowrap`).
- **D5 (Low):** Viewer login says "Tomás Ruiz" but the workspace shows "Tomasz Wieczorek" (team list, activity, settings). Make them one name.
- **D6 (Low, copy):** Analytics card "Median-ish latency" says "mean per run": rename to "Mean latency". Item subtitle shows raw `support_request · support` / `sales_lead · lead`: use the human label.
- **D7 (Low):** Print / save PDF keeps the interactive chrome (Copy share link, Print, Close, stage select, tag input, beige background). Add `@media print` to hide controls and use white background.
- **D8 (Low, polish):** At small sizes (≤12px helper text) inter-word spacing collapses ("no card. Sample data" looks like "nocard. Sampledata") on landing and trace footnotes: check letter/word-spacing on the small sans text. At 360 the approvals trace rows truncate ("support…", "3 fiel…"): let them wrap.
- **D9 (Low, onboarding):** Step 3 of the wizard still shows "MESSAGES 0 / queue is clear" behind it after a dataset was picked; datasets only load at Finish. Acceptable, but say "will load on finish".

## Product notes (not blocking, for the next wave)
- The item page has no Approve/Reject: approving needs a trip to /approvals. Add them to the item page and detail panel.
- Demo heuristic scores a "dashboard down, whole team blocked, outage" ticket only Medium 55 with a generic template reply (classify evidence 40% low). Honest, but a headline demo ticket should trigger the urgent rules (High, escalate).
- Settings says demo mode "replays pre-recorded runs" but Evals says it is the keyword heuristic: align wording.

## Not verified
BYOK streaming against a real provider (no key), live Slack/Discord/Teams delivery, n8n EUR prices, Firefox/Safari, real printing to PDF, screen-reader speech. Playwright e2e not re-run (live click-through done instead).

Previous review (30 Nov, v3) is kept below.

---
# QA — flowpilot-ai (30 Nov 2026) — OVERALL: PASS (with 3 non-blocking fixes)

Gates re-run: lint ✔, 16 unit tests ✔, `npm audit --omit=dev` 0 vulns. Build/e2e reported green by Developer (not re-run by me). Review is static + targeted checks; no manual browser pass of 360px/dark.

| Area | Verdict | Notes |
|---|---|---|
| Demo mode | PASS | Samples (ids s1–s6) use recorded results; pasted text uses labelled keyword heuristic. |
| BYOK path | PASS | Key in React state only, `type=password`, never stored/logged; schema-validated output + 1 retry; prompt-injection guard in prompt. |
| Kanban | PASS | Stage moves via accessible select; sorted by score; counts per column. |
| CSV | PASS | Formula-injection guard (`= + - @ \t \r`) + RFC4180 quoting. |
| Webhook | PASS* | https-only (http for localhost/127.0.0.1); no-cors honestly disclosed in UI. See fixes 1–2. |
| Security / XSS | PASS | No innerHTML on user data (only static theme script); React escaping; no secrets in git; .env*/test-results ignored. |
| Design/a11y | PASS (code review) | Labels on all inputs, aria-live status, aria-pressed, dark classes present. |

## Fixes (non-blocking)
1. Webhook URL accepts embedded credentials (`https://user:pw@host`) — reject `url.username/password`.
2. Slack format puts untrusted `summary`/`name` in mrkdwn: `<!channel>`/`<!here>` mentions could ping a channel — strip/escape `<`, `>`, `&` in slack lines.
3. Heuristic regex `down` matches "download"/"countdown" → false "high urgency"; use `\bdown\b` (same for `today`, `error` with word boundaries).

Optional: no abort/cancel for in-flight BYOK analysis; add a CSP meta/_headers on Cloudflare Pages.

## Live QA 2026-12-01 — https://flowpilot-ai-69w.pages.dev (demo mode)
Method: real browser on the live site + headless Chromium at 360px (light and dark).
| Feature | Result |
|---|---|
| Load sample inbox (6 messages) → board with priorities | PASS |
| Card → detail panel (original, extracted fields, editable draft reply) | PASS |
| Stage move via select (New → Qualified), column counts update | PASS |
| Paste own message → Analyze (demo heuristics) → new card | PASS |
| CSV download (flowpilot-export.csv, expected headers, row data) | PASS |
| Webhook UI: invalid URL and http:// rejected with clear messages; https send fails gracefully ("Failed to fetch") for an unreachable host | PASS (successful delivery to a real webhook untested) |
| 360px, light and dark: no horizontal overflow, also after loading the inbox | PASS |
| Dark mode rendering | PASS |
| Console errors | PASS (none besides the expected failed request to the fake webhook host) |
Untested: BYOK path with a live key (no key available); automated contrast measurement for FlowPilot; real webhook receipt; Firefox/Safari; screen reader pass.

## Final live QA 2026-12-01 (main cb275af): PASS
Lighthouse mobile (independent, once): Perf 95 / A11y 100 / BP 100 / SEO 100.
Live e2e vs https://flowpilot-ai-69w.pages.dev: 2/2 pass (load, theme/BYOK note, samples, move stage, CSV, webhook validation). The local-echo webhook e2e cannot run against the live HTTPS page (Chrome blocks public-HTTPS to loopback); instead verified on live by intercepting an https hook URL: slack + generic payloads sent as POST text/plain, correct bodies.
axe (a/aa/best-practice): 0 violations light+dark, 360+1280, with sample board and a card open.
Method: independent run on the LIVE URL, headless Chromium, 1 Dec 2026. Meta: title, description, og:image (https abs), twitter tags present; og.png 200 image/png 1200x630; robots.txt present. Secrets: git grep + live JS bundles: none. README has pitch, screenshot, features, stack, how-it-works, live link, honest limits; BYOK still marked untested with a live key. Untested: BYOK with a real key, WebKit/Safari, screen reader.
No failures.

## Live QA, feature batch (efa3e10) 2026-12-01: PASS on https://flowpilot-ai-69w.pages.dev; 5 non-blocking defects
IMPORTANT: https://flowpilot-ai.pages.dev (the URL in the QA brief) is NOT this app. It serves an unrelated "FlowPilot AI | Ecommerce Automation" marketing page. The real demo is https://flowpilot-ai-69w.pages.dev (README links it correctly). Do not share the shorter URL; check who owns that Pages project.
- Repo e2e vs live: 15/18 pass; the 3 failures are the local-echo webhook tests that cannot run against an HTTPS page (Chrome blocks public-HTTPS to loopback). Instead verified on live by intercepting an https hook URL: Slack, Discord (JSON, allowed_mentions {parse:[]}), Teams (adaptive card) and generic all valid JSON; Discord HTTP 500 -> 3 attempts -> "Failed ✗ HTTP 500" in the delivery log, Retry then shows Sent. axe + 44px targets pass light/dark 360/1280.
- Webhook URL validation: http:, javascript:, file:, ftp: and user:pass@ are refused; https://localhost and 169.254.169.254 are only attempted from the user's own browser (fails, no SSRF; there is no backend).
- XSS/injection: CSV/eml/mbox/pasted text with <script>, <img onerror>, Slack `<!channel> <!here> <@U123> <http://evil|x>`, `@everyone`: nothing executes, Slack payload escapes `<`/`>` as &lt;/&gt; (no broadcast), Discord forbids mentions. Notion CSV and CSV exports: no cell starts with = + - @ (cells begin "From:"); sender names that look like formulas become "Unknown sender".
- Tampered localStorage (garbage, [], null, 5 MB, XSS name, invalid stage): app loads, no crash. Files: 500-message mbox capped at 200 (3 s), binary .eml and empty .eml -> "No messages found", 3 MB message OK, multipart HTML eml imports as text.
- Own-key mode without a key: announces "Enter an API key above to enable AI analysis." (status region) then analyses with the labelled heuristic; demo free text labelled heuristic; "?" opens help; 0 overflow at 360px.
Defects:
1. [Low/security hardening] No Content-Security-Policy or frame protection headers on flowpilot-ai-69w.pages.dev (docuchat sends CSP, X-Frame-Options, no-referrer). Add a `_headers` file: CSP with connect-src https:, frame-ancestors 'none'.
2. [Low] The 200-message cap on import is silent for the mbox case ("Imported 200 message(s)" without saying 300 were skipped). Say "first 200 of N".
3. [Low] In own-key mode with no key, Analyze still runs (heuristic) and the only notice is a status-region line; make it a visible alert or disable the button.
4. [Info] Chrome blocks local-echo webhook e2e on the live HTTPS site; keep these tests local-only (or gate on BASE_URL) so live runs are green.
5. [Info] Discord/Teams delivery to real services untested (noted by Developer).
Untested: BYOK with a live key, real Slack/Discord/Teams endpoints, WebKit/Safari, axe in Firefox.

## Polish re-check on live 2026-12-01: PASS (ec694ff, https://flowpilot-ai-69w.pages.dev)
- Headers: CSP (form-action none, frame-ancestors none), X-Frame-Options DENY, nosniff, referrer policy present. No CSP violations in console; sample inbox, analyze board and webhook POST (intercepted https hook) work at 360px.
- Importing a 500-message mbox shows "First 200 of 500 messages imported from 500.mbox (limit 200)." (PASS).
- React #418 (hydration mismatch, harmless): reproduced on ALL THREE sites, not only flowpilot, in Chromium and Firefox at ~1 in 15 loads (flow 1/15 Chromium, ib 1/15 + dc 1/15 Firefox; 1 more flow hit in 60 Chromium). Served HTML is byte-identical across 8 fetches, so the mismatch is client-side first-render (shared template pattern, e.g. Date.now/localStorage/theme state read during first render; flowpilot use-board.ts:12 useState(() => Date.now()) is one candidate, unconfirmed). React recovers by client-rendering: after a hit, sample inbox loaded and theme toggle worked. No user-visible impact seen. Fix (non-blocking): initialise time/localStorage/theme state to a fixed value and set it in useEffect. Unverified: exact source line.

## Agent upgrade QA on live 2026-12-01: PASS (5b0cbf8, https://flowpilot-ai-69w.pages.dev), 0 blockers
- Repo gates (clean npm ci): lint clean, 71 unit pass, build OK, `npm audit --omit=dev` 0 vulnerabilities, no secrets/.env tracked, only dangerouslySetInnerHTML is the static theme-init script.
- Repo e2e run against the live URL (Chromium): 21/25 pass, incl. axe + 44px targets in light/dark at 360 and 1280 over all 6 views, approval gate, eval panel, rule edit, empty states. The 4 failures are the loopback-echo webhook tests (HTTPS page cannot POST to http://127.0.0.1), the same known limit as before; the same behaviour was verified by intercepting an https hook (below).
- Demo mode: sample inbox on the board in 0.5 s after click, no key needed. Console: 0 errors/pageerrors during the full flow.
- Approval gate: with 6 items pending, Download CSV/JSON/Notion/Airtable and Send to webhook are disabled; a forced click sent 0 requests. After approving 1 edited and rejecting 1: queue "4 waiting, 1 approved, 1 rejected"; CSV has header + 1 row (the edited draft); all 4 webhook formats (generic/Slack/Discord/Teams) sent 4 POSTs, each carrying only the approved item (none of the pending or rejected).
- Audit log: "edited (draft text changed; before/after kept)" then "approved", with UTC timestamps; reject reason kept. Editing an approved draft returns it to the queue (e2e).
- Legacy boards: a v1 board saved without approval fields loads as "Awaiting approval", export disabled, "1 item(s) are held back", shows in the queue.
- Honesty: trace shows "% evidence" and "not a probability from the model"; draft step says "pre-recorded sample reply (not generated live)" in demo; eval panel is labelled keyword heuristic.
- XSS: email text with <script>, <img onerror>, <svg onload>, <b>, @everyone, <!channel>, <@U123> and a hostile webhook URL field: nothing executes (window flag never set), no injected nodes; Slack payload has no raw <!channel>/<@U123>; Discord allowed_mentions parse=[]; javascript: webhook URL is refused ("must start with https://").
- CSV formula safety: no exported cell starts with = + - @ (csvCell prefixes '). Covered by unit tests; the live paste test produced one message so only name/summary cells were checked live.
- Headers (live): CSP (form-action none, frame-ancestors none), X-Frame-Options DENY, nosniff, referrer policy.
- Responsive: 0 horizontal overflow at 360px in light and dark across all 6 views plus the open detail/trace.
- Lighthouse mobile (live): performance 96, accessibility 100, best practices 100, SEO 100.
- Non-blocking notes: (1) approval state lives in localStorage, so a user can approve their own items by editing storage; fine for a client-only demo, but do not describe the queue as tamper-proof. (2) The 4 loopback webhook e2e tests should be local-only/skipped when BASE_URL is https. (3) Not verified: BYOK with a real key (no key available), real Slack/Discord/Teams endpoints, Firefox/WebKit axe, formula cells via multi-message live paste.

## Design re-review on live, 2026-12-01, commit 08d1642: **PASS**
Clean clone: lint clean, 71 unit tests, build OK, audit 0. Headers on 3 curls: 200, CSP, XFO DENY, nosniff.
### Functional regression: PASS
- Repo e2e against live: 21/25 pass. The 4 failures are the loopback-webhook tests that cannot run from an HTTPS page (same 4 as the earlier round, not a regression).
- Axe 0 and 44px targets, light and dark, 360 and 1280 (in the 21). No sideways scroll on any of the 4 combinations.
- Run trace, approval queue (6 waiting after sample load), rule added in Automation survives reload, "Send to webhook" disabled and a forced click made 0 outside requests.
- Saved dark choice and OS dark preference both apply on load. No console errors, no React #418, on all 4 viewport and theme runs.
### Design review: no generic AI look: **PASS**
Screenshots: `docs/design-review/qa-{1280,360}-{light,dark}-{1-home,2-board,3-approvals}.png`.
- Identity "dispatch desk": Bricolage Grotesque, Instrument Sans and Plex Mono; graph-paper hero with an animated email→classify→extract→score→draft→approve pipeline; vermilion on warm paper (light) and amber on green-black (dark), drawn separately. Custom SVG logo and icons. No purple, no emoji.
- Reads as a product: ticket-style cards with priority and SLA chips, evidence-share bars in the trace, a real approval queue.
- Different from insightboard-ai (ivory/navy serif editorial with chartreuse): yes.
- Polish, not blockers: the filter selects truncate their labels at 1280 ("Sort: priorit"); the hero's lower left (Reset saved board) floats unaligned; the "Output schema" card header looks empty when collapsed.
Not verified: live BYOK, Firefox/WebKit on live, Lighthouse re-run, the 4 loopback webhook tests (cover with local run).
