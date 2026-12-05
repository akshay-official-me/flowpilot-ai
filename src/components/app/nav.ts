import * as N from "@/components/kit/nav-icons";

export const NAV = [
  { href: "/workspace/", label: "Bay", icon: N.NInbox, group: "bay" },
  { href: "/workspace/approvals/", label: "Clearance", icon: N.NApprove, group: "clearance" },
  { href: "/workspace/automations/", label: "Rules", icon: N.NRules, group: "rules" },
  { href: "/workspace/analytics/", label: "Analytics", icon: N.NChart, group: "insights" },
  { href: "/workspace/evals/", label: "Evals", icon: N.NEval, group: "insights" },
  { href: "/workspace/activity/", label: "Activity log", icon: N.NActivity, group: "insights" },
  { href: "/workspace/team/", label: "Team", icon: N.NTeam, group: "desk" },
  { href: "/workspace/integrations/", label: "Integrations", icon: N.NPlug, group: "desk" },
  { href: "/workspace/billing/", label: "Usage & billing", icon: N.NBilling, group: "desk" },
  { href: "/workspace/settings/", label: "Settings", icon: N.NSettings, group: "desk" },
] as const;

export const SECTIONS = [
  { id: "bay", label: "Bay", href: "/workspace/", icon: N.NInbox },
  { id: "clearance", label: "Clearance", href: "/workspace/approvals/", icon: N.NApprove },
  { id: "rules", label: "Rules", href: "/workspace/automations/", icon: N.NRules },
  { id: "insights", label: "Insights", href: "/workspace/analytics/", icon: N.NChart },
  { id: "desk", label: "Desk", href: "/workspace/settings/", icon: N.NSettings },
] as const;

export function sectionOf(path: string): string {
  if (/^\/workspace(\/inbox(\/item)?)?\/?$/.test(path)) return "bay";
  return NAV.find((n) => n.href !== "/workspace/" && path.startsWith(n.href.slice(0, -1)))?.group ?? (path.includes("notifications") ? "none" : "bay");
}

/** The seeded "drafts waiting" notice follows the live queue, so the bell never disagrees with the bay. */
export function noticeTitle(title: string, waiting: number): string {
  if (!/drafts? (are|is) waiting for approval/.test(title)) return title;
  return waiting === 0 ? "No drafts are waiting for approval" : `${waiting} draft${waiting === 1 ? " is" : "s are"} waiting for approval`;
}
