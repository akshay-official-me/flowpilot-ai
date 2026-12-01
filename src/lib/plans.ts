export const PLANS = [
  { id: "free", name: "Starter", price: 0, blurb: "Try the agent on your own inbox export.", seats: 1, runs: 100, rules: 3, features: ["Browser-only storage", "Approval queue and run trace", "CSV, Notion and Airtable exports"] },
  { id: "team", name: "Team", price: 29, blurb: "A shared triage desk for a small team.", seats: 10, runs: 5000, rules: 50, features: ["Roles: owner, admin, editor, viewer", "Audit log, 1-year history", "SLA timers and overdue alerts", "Webhooks with delivery log and retry"] },
  { id: "business", name: "Business", price: 79, blurb: "Policies and governance for regulated teams.", seats: 50, runs: 50000, rules: 500, features: ["Approval policies by category", "SSO and SCIM (roadmap)", "Priority support", "Bring your own model key"] },
] as const;
