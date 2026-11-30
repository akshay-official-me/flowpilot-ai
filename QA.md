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
