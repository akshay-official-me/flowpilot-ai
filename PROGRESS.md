# flowpilot-ai PROGRESS
- 5 Dec: redesigned as "strip bay" (flight strips, response clock, Clearance, live landing demo); Save wrap and mismatched numbers fixed, covered by e2e. Components: components/bay/*, live-bay.tsx.
- 7 Dec: QA re-score round 1: DraftBox grows with text (no inner scroll), Approve above the fold at 1280x663, Rules rebuilt (standing orders, route, reply clocks), Insights rebuilt (ledger + board), "just browsing" no longer High. Keys flowpilot:v3, fp:ws3.
- 6 Dec: Design QA fixes: lib/extract.ts (demo-mode signature, urgency, topic drafts; rules written with the eval set in view), board obeys rules, decision stops reply clock, one HTML chart set, phone first screen. Storage keys bumped (flowpilot:v2, fp:ws2).
Wave 2 (1 Dec 2026): rebuilt as a multi-page product, same URL https://flowpilot-ai-69w.pages.dev.
Done: research/COMPETITORS.md; landing + /login (one-click demo, Maya Okafor owner / Tomasz viewer); checklist; shell (top console, tabs, bell, ⌘K, g-shortcuts, ? help); routes /workspace/{inbox,inbox/item?id=,approvals,automations,evals,analytics,activity,team,integrations,billing,settings,notifications}; /share#s= (gzip snapshot); streaming drafts; trust ladder; ws store (lib/ws.ts, key fp:ws) + run-history analytics (lib/wsa.ts).
Architecture: lib/workspace.tsx = provider (board via use-board + analyze/approve/export/webhook/rules); old *-view.tsx components are pages; static export, dynamic detail via ?id=.
Gates: lint, 85 unit, build, e2e chromium+firefox (port 4373; axe 0 on all pages light+dark chromium; 360px no overflow).
Simulated + labelled: team, billing, keys, notifications, seeded messages + one run each (lib/seed.ts). No payments, no email connectors.
Unverified: BYOK streaming not tested live; Discord/Teams webhooks not tested live; Make/Relevance prices not found (see COMPETITORS.md); item page/detail not in axe sweep.
Deploy: NODE_ENV=production npm run build && wrangler pages deploy out --project-name flowpilot-ai (token via vault).
Earlier (v1-v3, 1 Dec): classify/extract/score/draft engine, approvals+audit, evals (18 cases), rules/SLA, webhooks, exports, import, datasets, old "dispatch desk" design (replaced 5 Dec).
- 1 Dec: QA fixes D2-D7,D9 deployed (013ec79). D1 not reproducible (e2e passes local+live). D8 not verified.
- QA round 3 fixed: kicker spacing, trace rows wrap, wizard shows real message count, tone select disabled for viewers (e2e added).
- 7 Dec: fixed an occasional hydration error on load (React #418) that also dropped saved dark mode: theme script moved out of a hand-written <head>, ThemeKeeper re-applies the theme, two e2e tests added.
- 7 Dec: 20f6f12 broke the live page (new Function is blocked by the CSP and the test server did not send it). Replaced with plain code; e2e now serves out/ with public/_headers.
