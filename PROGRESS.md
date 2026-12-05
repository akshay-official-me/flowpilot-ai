# flowpilot-ai PROGRESS
- 5 Dec: design-audit defects fixed (Save wrap, empty-state actions, wizard removed, all numbers derived from the seeded board). Next: pipeline-board redesign.
Wave 2 (1 Dec 2026): rebuilt as a multi-page product, same URL https://flowpilot-ai-69w.pages.dev.
Done: research/COMPETITORS.md; landing + /login (one-click demo, Maya Okafor owner / Tomasz viewer); checklist; shell (sidebar, breadcrumbs, bell, ⌘K, g-shortcuts, ? help); routes /workspace/{inbox,inbox/item?id=,approvals,automations,evals,analytics,activity,team,integrations,billing,settings,notifications}; /share#s= (gzip snapshot); streaming drafts; trust ladder; ws store (lib/ws.ts, key fp:ws) + run-history analytics (lib/wsa.ts).
Architecture: lib/workspace.tsx = provider (board via use-board + analyze/approve/export/webhook/rules); old *-view.tsx components are pages; static export, dynamic detail via ?id=.
Gates: lint, 75 unit, build, e2e chromium+firefox (port 4373; axe 0 on all pages light+dark chromium; 360px no overflow).
Simulated + labelled: team, billing, keys, notifications, seeded messages + one run each (lib/seed.ts). No payments, no email connectors.
Unverified: BYOK streaming not tested live; Discord/Teams webhooks not tested live; Make/Relevance prices not found (see COMPETITORS.md); item page/detail not in axe sweep.
Deploy: NODE_ENV=production npm run build && wrangler pages deploy out --project-name flowpilot-ai (token via vault).
Earlier (v1-v3, 1 Dec): classify/extract/score/draft engine, approvals+audit, evals (18 cases), rules/SLA, webhooks, exports, import, datasets, design "dispatch desk" (Bricolage/Instrument/Plex, self-hosted).
- 1 Dec: QA fixes D2-D7,D9 deployed (013ec79). D1 not reproducible (e2e passes local+live). D8 not verified.
- QA round 3 fixed: kicker spacing, trace rows wrap, wizard shows real message count, tone select disabled for viewers (e2e added).
