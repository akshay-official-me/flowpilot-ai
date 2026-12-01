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
