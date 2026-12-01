# flowpilot-ai PROGRESS
Done (1 Dec 2026): v1 core (classify/extract/score/draft, CSV, webhook), QA fixes, SEO/OG, deployed https://flowpilot-ai-69w.pages.dev.
Feature pass (1 Dec): persistence (localStorage flowpilot:v1, flush on pagehide), CSV/.eml/.mbox import, search/filters/bulk, SLA due+overdue, custom stages + rules editor, reply tones, analytics SVG + tables, webhook templates (Slack/Discord/Teams/generic) + delivery log/retry, Notion/Airtable/CSV/JSON export, activity log, shortcuts + help, dataset gallery.
Layout: src/lib (pipeline, inbox, reply, analytics, exporters, store, datasets, use-board) + src/components/*-view.tsx; flowpilot.tsx orchestrates.
Gates: lint, 54 unit, build, e2e (chromium+firefox, port 4373) green; axe 0 + 44px targets in Chromium light/dark 360/1280.
Decisions: localStorage not IndexedDB; URL/key never persisted; last stage = done (never overdue); synthetic sample timestamps; Discord JSON+status check, others no-cors opaque; shortcuts single-key, can be disabled.
Known: axe crashes Firefox page on this host (skipped there); Discord/Teams not tested live; BYOK untested live; WebKit impossible here.
Deploy: npm run build && wrangler pages deploy out --project-name flowpilot-ai (npm ci --include=dev).
Live Lighthouse mobile (1 Dec, feature release): perf 92-96, a11y 100, BP 96-100, SEO 100.
Polish (1 Dec, 2nd): public/_headers (CSP connect-src https:, XFO DENY, nosniff, strict-origin-when-cross-origin); 'First 200 of N messages imported' notice; e2e 34 pass (chromium+firefox).
AI repositioning (1 Dec, v2): README/hero/meta copy only, redeployed.
Agent upgrade (1 Dec, v3): run trace UI (lib/trace.ts, trace-view), human approval queue + audit (pipeline approveItem/rejectItem; export/webhook gated to approved; legacy items load pending), eval panel (lib/evals.ts, 18 labelled cases; demo = heuristic, never recorded answers), rule edit in place, fix: empty-board edits now persist. Gates: lint, 71 unit, build, e2e 46 pass + 4 firefox-axe skips. Views now 6 (shortcuts 1-6). BYOK still untested live.

Design overhaul (1 Dec): identity "dispatch desk": Bricolage Grotesque + Instrument Sans + IBM Plex Mono (next/font, self-hosted), paper/ink light and green-black/amber dark tokens drawn separately, custom SVG logo+icons (kit/icons.tsx), animated pipeline hero (hero.tsx), ticket cards with priority edge, icon tab bar, illustrated empty state, rise/flow motion with reduced-motion off-switch. No emoji icons. Screenshots in docs/design-review/. Gotcha: colour transitions made axe read mid-fade contrast; only background/transform transition.
