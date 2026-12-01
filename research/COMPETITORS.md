# FlowPilot AI: competitor research (2 Dec 2026)

Method: public product and pricing pages fetched on 1 Dec 2026. `[verified]` = stated on the cited page. `[not found]` = the page did not say. Complaints are marked not found where no public page states them; we do not invent reviews. Inspiration only: no brand, copy or layouts are copied.

## Competitors

| # | Product | What it is | Source |
|---|---|---|---|
| 1 | Zapier (Agents, Zapier AI) | General automation, 9,000+ apps, AI agents | zapier.com/agents, /ai, /pricing |
| 2 | n8n | Workflow builder with an AI Agent node | n8n.io/ai-agents, /pricing |
| 3 | Make | Visual scenario canvas with AI agents | make.com/en/ai-agents, /en/pricing |
| 4 | Relevance AI | Agent "workforce" platform, sales-led | relevanceai.com/agents, /pricing |
| 5 | Front | Shared inbox with AI triage, drafts, SLAs | front.com, /pricing |
| 6 | Lindy | Inbox / ops AI teammate with approvals | lindy.ai, /pricing |

## Per product

**Zapier.** Features: agents with templates (incl. Support Email Agent), "Keep AI safe" action controls [verified]. Approval requests are Beta and **Enterprise only** [verified]. Audit log 6 months (Team) / 1 year (Enterprise); log streams and analytics Enterprise only [verified]. Autoreplay of failed tasks from Pro [verified]. UI: drag-and-drop editor [verified]. Onboarding: free plan, 14-day Professional trial, no card [verified]. Pricing (annual, USD/mo): Free 100 tasks; Pro $19.99 (750 tasks) to $129 (10,000); Team $69 to $169; Enterprise custom [verified]. Praise/complaints: one testimonial about app coverage; complaints [not found].

**n8n.** Features: AI Agent node, MCP trigger/client on all plans; "human approval for tool calls" on all plans; execution logging, retries and error workflows on all plans; replay a run to find where it broke; 9,000+ community templates [verified]. Pricing shown in EUR: Starter €20, Pro €50, Business €667 per month, annual [verified]. Onboarding: free trial, no card on Starter/Pro [verified]. Complaints [not found].

**Make.** Agents live on the same canvas as scenarios, with a Reasoning panel per step; "add manual approvals, or stop the Agent at specific points"; error-handler modules (Rollback, Break, Resume, Commit, Ignore) [verified]. Credits are the billing unit; Free = 1,000 credits/month [verified]. Paid prices [not found]. Praise: vendor claims only.

**Relevance AI.** Human-in-the-loop approvals, "full agent tracing", audit logs, eval score per task, visual canvas to drag in agents, tools and approvals [verified]. Sales-led four-week onboarding; no public prices [verified]. Customer quotes only.

**Front.** Shared inbox, tags, views, assignments, AI Topics, rules (10 Starter / 20 Professional / unlimited Enterprise), SLA and CSAT reporting by tier, Copilot drafting add-on $20/seat/mo, Autopilot from $0.39/conversation [verified]. Seats (annual): $25 / $65 / $105 per seat/mo [verified]. 14-day trial, no card [verified]. Complaints [not found].

**Lindy.** Inbox management, drafts replies "in your voice", "anything with outside impact waits for your OK", trust ladder from "Asks first" to "Handles it end to end" [verified]. Free $0 ($50 credits, 7 days); Team $29.99/mo for 3,000 credits up to $9,999.50 [verified]. "Set up in 2 minutes" [verified]. SLA [not found].

## Feature matrix

| Capability | Zapier | n8n | Make | Relevance | Front | Lindy | **FlowPilot** |
|---|---|---|---|---|---|---|---|
| AI classify / extract / score / draft for inbox | partial (agent templates) | build it yourself | build it yourself | build it yourself | yes (add-ons) | yes | **yes, built in** |
| Human approval before anything leaves | Enterprise only | yes | yes | yes | partial | yes | **yes, gate on every export and webhook** |
| Per-step run trace with confidence | no (not found) | execution logs | Reasoning panel | tracing + eval score | no (not found) | no (not found) | **yes: 4 steps, confidence, rationale** |
| Built-in accuracy eval on labelled cases | no | evaluations | no | eval score | no | no | **yes (18 cases, per-field and per-category)** |
| Editable rules and custom stages | yes | yes | yes | yes | rules (capped by plan) | no rule builder | yes |
| SLA due dates and overdue | no | no | no | no | yes (by tier) | not found | yes |
| Audit log | Team+ (6 mo) | yes | not found | yes | not found | not found | yes (every action, before/after) |
| Team roles, API keys, billing page | yes | yes | yes | yes | yes | yes | yes (simulated, labelled) |
| Runs fully in the browser, no data leaves | no | self-host option | no | no | no | no | **yes (BYOK optional)** |
| Free to try with no card | yes | trial | yes | no | trial | yes | yes |

## Best features to adopt (all built)
1. **Approval queue as a first-class page** (n8n, Relevance, Lindy): pending / approved / rejected with edit-before-approve.
2. **Run history with replay and per-step reasoning** (n8n replay, Make Reasoning panel): every item has a Runs trace; re-run analysis from the item page.
3. **Audit log with filters and CSV export** (Zapier, Relevance).
4. **Templates gallery** (Zapier, n8n): datasets and rule presets one click from onboarding.
5. **Shared-inbox basics** (Front): views, assignments, tags, SLA overdue, bulk actions, keyboard triage.
6. **Trust ladder** (Lindy): Settings has "Ask first" (all items need approval) vs "Auto-approve high-confidence", clearly labelled.

## Where we beat them
1. **Approval is never a paid tier or an afterthought.** Nothing can be exported or sent to a webhook until a human approves it. Zapier gates approvals to Enterprise.
2. **Honest confidence.** Every step of every run shows a confidence figure built from checkable evidence in the message (cue words, extracted values found in the text), not a model's self-rating; plus a labelled-case eval you can run on your own key.
3. **Private and free to try.** Everything runs in the browser; no signup, no card, no data sent anywhere unless you add your own model key.

## Gaps we do not claim to cover
No real app connectors beyond webhooks, CSV, Notion/Airtable exports; no real email sending; no real multi-user accounts (team, roles, billing and API keys are simulated and labelled).
