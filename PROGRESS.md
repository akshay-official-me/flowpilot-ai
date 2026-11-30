# flowpilot-ai PROGRESS
Done: scaffold from template; src/lib/flow.ts (parseAnalysis, scorePriority, CSV, webhook, analyzeWithAI w/ 1 retry), demo.ts + samples.ts (recorded + heuristic), components/flowpilot.tsx (board, detail, export), 16 unit tests, 2 Playwright tests, README, LICENSE, screenshot.
Gates: lint, test, build, e2e all green (30 Nov 2026).
Next: QA review -> QA.md fixes; push to GitHub (needs token); Tech Lead deploys to Cloudflare Pages, then add live URL to README.
Decisions: score computed locally from AI signals (testable); stage moves via select (accessible) not drag; webhook = no-cors text/plain POST; no persistence; template files untouched.
