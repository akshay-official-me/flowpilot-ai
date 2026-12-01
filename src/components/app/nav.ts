import * as N from "@/components/kit/nav-icons";
export const NAV = [
  { href: "/workspace/", label: "Overview", icon: N.NHome, group: "Work" },
  { href: "/workspace/inbox/", label: "Inbox", icon: N.NInbox, group: "Work" },
  { href: "/workspace/approvals/", label: "Approvals", icon: N.NApprove, group: "Work" },
  { href: "/workspace/automations/", label: "Automations", icon: N.NRules, group: "Work" },
  { href: "/workspace/evals/", label: "Evals", icon: N.NEval, group: "Insights" },
  { href: "/workspace/analytics/", label: "Analytics", icon: N.NChart, group: "Insights" },
  { href: "/workspace/activity/", label: "Activity log", icon: N.NActivity, group: "Insights" },
  { href: "/workspace/team/", label: "Team", icon: N.NTeam, group: "Workspace" },
  { href: "/workspace/integrations/", label: "Integrations", icon: N.NPlug, group: "Workspace" },
  { href: "/workspace/billing/", label: "Usage & billing", icon: N.NBilling, group: "Workspace" },
  { href: "/workspace/settings/", label: "Settings", icon: N.NSettings, group: "Workspace" },
] as const;
