// Workspace metadata (settings, team, audit log, notifications, run history, API keys) lives in localStorage.
// The inbox itself lives in store.ts / use-board.ts. Nothing is sent to a server; the team, keys and history are a labelled simulation.
import { useSyncExternalStore } from "react";
import type { Category } from "./flow";

export type Role = "Owner" | "Admin" | "Editor" | "Viewer";
export const ROLES: Role[] = ["Owner", "Admin", "Editor", "Viewer"];
export type Member = { id: string; name: string; email: string; role: Role; status: "active" | "invited"; lastActive: number | null };
export type Kind = "item" | "approval" | "rule" | "team" | "settings" | "export" | "key" | "webhook";
export type Activity = { id: string; t: number; actor: string; verb: string; target: string; kind: Kind };
export type Notice = { id: string; t: number; title: string; body: string; read: boolean; href?: string };
export type Urgency = "low" | "medium" | "high";
export type Outcome = "approved" | "rejected" | "pending";
/** One agent run. `s: 1` marks seeded sample history. */
export type Ev = { t: number; category: Category; urgency: Urgency; mode: "demo" | "byok"; outcome: Outcome; ms: number; user: string; s?: 1 };
export type ApiKey = { id: string; name: string; prefix: string; created: number; lastUsed: number | null; scope: "read" | "read-write" };
export type Settings = { workspace: string; trust: "ask" | "auto-high"; tone: "formal" | "friendly" | "brief"; alertOverdue: boolean; digest: boolean };
export type WS = { v: 1; session: { name: string; email: string; role: Role } | null; onboarded: boolean; checklistDismissed: boolean; settings: Settings; members: Member[]; activity: Activity[]; notices: Notice[]; events: Ev[]; keys: ApiKey[]; roadmap: string[] };

export { PLANS } from "./plans";

const KEY = "fp:ws";
const DAY = 86_400_000;
const empty = (): WS => ({
  v: 1, session: null, onboarded: false, checklistDismissed: false,
  settings: { workspace: "Northgate Studio", trust: "ask", tone: "friendly", alertOverdue: true, digest: true },
  members: [], activity: [], notices: [], events: [], keys: [], roadmap: [],
});

let state: WS | null = null;
const listeners = new Set<() => void>();
function load(): WS | null {
  if (state) return state;
  if (typeof localStorage === "undefined") return null;
  try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw) as WS; if (j.v === 1) return (state = j); } } catch { /* corrupt: start clean */ }
  return (state = empty());
}
function commit(next: WS) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode or quota: keep in memory */ }
  listeners.forEach((l) => l());
}
export const getWS = (): WS => load() ?? empty();
export const update = (fn: (w: WS) => WS) => commit(fn(getWS()));
const sub = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export function resetStore() { state = null; try { localStorage.removeItem(KEY); } catch { /* ignore */ } listeners.forEach((l) => l()); }
/** null on the server and during hydration, so the first client render matches the static HTML. */
export function useWS(): WS | null { return useSyncExternalStore(sub, load, () => null); }

const uid = () => Math.random().toString(36).slice(2, 9);
export function logActivity(verb: string, target: string, kind: Kind, actor?: string) {
  update((w) => ({ ...w, activity: [{ id: uid(), t: Date.now(), actor: actor ?? w.session?.name ?? "You", verb, target, kind }, ...w.activity].slice(0, 500) }));
}
export function notify(title: string, body: string, href?: string) {
  update((w) => ({ ...w, notices: [{ id: uid(), t: Date.now(), title, body, read: false, href }, ...w.notices].slice(0, 100) }));
}
export function recordRun(category: Category, urgency: Urgency, mode: "demo" | "byok", ms: number) {
  update((w) => ({ ...w, events: [...w.events, { t: Date.now(), category, urgency, mode, outcome: "pending" as const, ms, user: w.session?.name ?? "You" }].slice(-4000) }));
}
/** Outcome changes (approve / reject) update the newest matching pending run so the history stays honest. */
export function setOutcome(outcome: Outcome) {
  update((w) => { const i = [...w.events].reverse().findIndex((e) => e.outcome === "pending" && !e.s); if (i < 0) return w; const k = w.events.length - 1 - i; return { ...w, events: w.events.map((e, j) => (j === k ? { ...e, outcome } : e)) }; });
}

function lcg(seed: number) { let s = seed; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
const NAMES = ["Maya Okafor", "Daniel Reyes", "Priya Natarajan", "Tomás Ruiz"];
const CATS: Category[] = ["sales_lead", "support_request", "partnership", "spam", "other"];

export function seedEvents(now: number, days = 28): Ev[] {
  const r = lcg(4242), out: Ev[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const wk = new Date(now - d * DAY).getDay();
    const n = wk === 0 || wk === 6 ? Math.floor(r() * 4) : 8 + Math.floor(r() * 14) + Math.floor((days - d) / 5);
    for (let i = 0; i < n; i++) {
      const p = r(), u = r(), o = r();
      out.push({
        t: now - d * DAY - Math.floor(r() * 8 * 3600_000),
        category: p < 0.34 ? CATS[0] : p < 0.7 ? CATS[1] : p < 0.8 ? CATS[2] : p < 0.93 ? CATS[3] : CATS[4],
        urgency: u < 0.2 ? "high" : u < 0.6 ? "medium" : "low",
        mode: r() < 0.75 ? "demo" : "byok",
        outcome: o < 0.78 ? "approved" : o < 0.9 ? "rejected" : "pending",
        ms: 380 + Math.floor(r() * 1400), user: NAMES[Math.floor(r() * 4)], s: 1,
      });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export function seed(session: NonNullable<WS["session"]>): WS {
  const now = Date.now(), w = empty();
  const m = (name: string, email: string, role: Role, status: Member["status"], ago: number | null): Member => ({ id: uid(), name, email, role, status, lastActive: ago === null ? null : now - ago });
  w.session = session;
  w.members = [
    m("Maya Okafor", "maya@northgate.example", "Owner", "active", 5 * 60_000),
    m("Daniel Reyes", "daniel@northgate.example", "Admin", "active", 2 * 3600_000),
    m("Priya Natarajan", "priya@northgate.example", "Editor", "active", DAY),
    m("Tomás Ruiz", "tomas@northgate.example", "Viewer", "active", 3 * DAY),
    m("Ines Duarte", "ines@northgate.example", "Viewer", "invited", null),
  ];
  w.events = seedEvents(now);
  const a = (ago: number, actor: string, verb: string, target: string, kind: Kind): Activity => ({ id: uid(), t: now - ago, actor, verb, target, kind });
  w.activity = [
    a(18 * 60_000, "Priya Natarajan", "approved a reply to", "Brightline Ltd (support)", "approval"),
    a(70 * 60_000, "Daniel Reyes", "exported 14 approved items to", "Notion CSV", "export"),
    a(4 * 3600_000, "Maya Okafor", "edited the rule", "Budget over $10k goes to Qualified", "rule"),
    a(DAY, "Maya Okafor", "invited", "ines@northgate.example as Viewer", "team"),
    a(DAY + 3600_000, "Daniel Reyes", "created API key", "zap-intake", "key"),
    a(2 * DAY, "Priya Natarajan", "rejected a draft for", "Kestrel Partners (partnership)", "approval"),
    a(3 * DAY, "Maya Okafor", "set the SLA for high urgency to", "4 hours", "settings"),
    a(5 * DAY, "Daniel Reyes", "sent 9 approved items to", "hooks.slack.example (slack)", "webhook"),
  ];
  w.notices = [
    { id: uid(), t: now - 35 * 60_000, title: "3 drafts are waiting for approval", body: "Nothing leaves FlowPilot until a person approves it.", read: false, href: "/workspace/approvals/" },
    { id: uid(), t: now - 6 * 3600_000, title: "Ines Duarte has not accepted the invite", body: "The invitation to join as Viewer is still pending.", read: false, href: "/workspace/team/" },
    { id: uid(), t: now - 2 * DAY, title: "Usage is at 4% of the Team plan", body: "Runs this month are well under the monthly limit.", read: true, href: "/workspace/billing/" },
  ];
  w.keys = [{ id: uid(), name: "zap-intake", prefix: "fp_demo_3c91", created: now - DAY, lastUsed: now - 3 * 3600_000, scope: "read-write" }];
  return w;
}

/** Sign in as the demo user: seeds the workspace on the first visit and keeps it afterwards. */
export function signIn(name = "Maya Okafor", email = "maya@northgate.example") {
  const cur = getWS();
  if (cur.members.length) commit({ ...cur, session: { name, email, role: name === "Maya Okafor" ? "Owner" : "Viewer" } });
  else commit(seed({ name, email, role: name === "Maya Okafor" ? "Owner" : "Viewer" }));
}
/** Viewers are read-only: every editing control is disabled for them. */
export function useCanEdit(): boolean { const w = useWS(); return w?.session?.role !== "Viewer"; }
export function signOut() { update((w) => ({ ...w, session: null })); }
export function wipeWorkspace() { commit(empty()); }
