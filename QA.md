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
