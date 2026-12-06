// Workspace metadata (settings, team, audit log, notifications, run history, API keys) lives in localStorage.
// The inbox itself lives in store.ts / use-board.ts. Nothing is sent to a server; the team, keys and history are a labelled simulation.
import { useSyncExternalStore } from "react";
import type { Category, Item } from "./flow";
import { demoBoard, runsFor } from "./seed";
import { loadState, saveState } from "./store";

export type Role = "Owner" | "Admin" | "Editor" | "Viewer";
export const ROLES: Role[] = ["Owner", "Admin", "Editor", "Viewer"];
export type Member = { id: string; name: string; email: string; role: Role; status: "active" | "invited"; lastActive: number | null };
export type Kind = "item" | "approval" | "rule" | "team" | "settings" | "export" | "key" | "webhook";
export type Activity = { id: string; t: number; actor: string; verb: string; target: string; kind: Kind };
export type Notice = { id: string; t: number; title: string; body: string; read: boolean; href?: string };
export type Urgency = "low" | "medium" | "high";
export type Outcome = "approved" | "rejected" | "pending";
/** One agent run. `s: 1` marks seeded sample history. */
export type Ev = { t: number; category: Category; urgency: Urgency; mode: "demo" | "byok"; outcome: Outcome; ms: number; user: string; s?: 1; item?: string };
export type ApiKey = { id: string; name: string; prefix: string; created: number; lastUsed: number | null; scope: "read" | "read-write" };
export type Settings = { workspace: string; trust: "ask" | "auto-high"; tone: "formal" | "friendly" | "brief"; alertOverdue: boolean; digest: boolean };
export type WS = { v: 2; session: { name: string; email: string; role: Role } | null; checklistDismissed: boolean; settings: Settings; members: Member[]; activity: Activity[]; notices: Notice[]; events: Ev[]; keys: ApiKey[]; roadmap: string[] };

export { PLANS } from "./plans";

const KEY = "fp:ws2";
const DAY = 86_400_000;
const empty = (): WS => ({
  v: 2, session: null, checklistDismissed: false,
  settings: { workspace: "Northgate Studio", trust: "ask", tone: "friendly", alertOverdue: true, digest: true },
  members: [], activity: [], notices: [], events: [], keys: [], roadmap: [],
});

let state: WS | null = null;
const listeners = new Set<() => void>();
function load(): WS | null {
  if (state) return state;
  if (typeof localStorage === "undefined") return null;
  try { const raw = localStorage.getItem(KEY); if (raw) { const j = JSON.parse(raw) as WS; if (j.v === 2) return (state = j); } } catch { /* corrupt: start clean */ }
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
export function recordRun(category: Category, urgency: Urgency, mode: "demo" | "byok", ms: number, item?: string) {
  update((w) => ({ ...w, events: [...w.events, { t: Date.now(), category, urgency, mode, outcome: "pending" as const, ms, user: w.session?.name ?? "You", item }].slice(-4000) }));
}
/** Outcome changes (approve / reject) update the newest matching pending run so the history stays honest. */
export function setOutcome(outcome: Outcome) {
  update((w) => { const i = [...w.events].reverse().findIndex((e) => e.outcome === "pending" && !e.s); if (i < 0) return w; const k = w.events.length - 1 - i; return { ...w, events: w.events.map((e, j) => (j === k ? { ...e, outcome } : e)) }; });
}

export function seed(session: NonNullable<WS["session"]>, items: Item[]): WS {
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
  w.events = runsFor(items);
  const done = items.filter((i) => i.approval === "approved");
  const dropped = items.find((i) => i.approval === "rejected");
  const waiting = items.filter((i) => i.approval === "pending").length;
  const label = (i?: Item) => i?.analysis.fields.company ?? i?.analysis.fields.name ?? "a message";
  const a = (ago: number, actor: string, verb: string, target: string, kind: Kind): Activity => ({ id: uid(), t: now - ago, actor, verb, target, kind });
  w.activity = [
    a(18 * 60_000, "Priya Natarajan", "approved a reply to", label(done[0]), "approval"),
    a(70 * 60_000, "Daniel Reyes", `exported ${done.length} approved item${done.length === 1 ? "" : "s"} to`, "Notion CSV", "export"),
    a(4 * 3600_000, "Maya Okafor", "edited the rule", "Hot leads", "rule"),
    a(DAY, "Maya Okafor", "invited", "ines@northgate.example as Viewer", "team"),
    a(DAY + 3600_000, "Daniel Reyes", "created API key", "zap-intake", "key"),
    a(2 * DAY, "Priya Natarajan", "rejected a draft for", label(dropped), "approval"),
    a(3 * DAY, "Maya Okafor", "set the SLA for high urgency to", "4 hours", "settings"),
  ];
  w.notices = [
    { id: uid(), t: now - 35 * 60_000, title: `${waiting} drafts are waiting for approval`, body: "Nothing leaves FlowPilot until a person approves it.", read: false, href: "/workspace/approvals/" },
    { id: uid(), t: now - 6 * 3600_000, title: "Ines Duarte has not accepted the invite", body: "The invitation to join as Viewer is still pending.", read: false, href: "/workspace/team/" },
  ];
  w.keys = [{ id: uid(), name: "zap-intake", prefix: "fp_demo_3c91", created: now - DAY, lastUsed: now - 3 * 3600_000, scope: "read-write" }];
  return w;
}

/** Sign in as the demo user: seeds the workspace on the first visit and keeps it afterwards. */
export function signIn(name = "Maya Okafor", email = "maya@northgate.example") {
  const cur = getWS();
  if (cur.members.length) commit({ ...cur, session: { name, email, role: name === "Maya Okafor" ? "Owner" : "Viewer" } });
  else {
    let board = loadState();
    if (!board) { board = demoBoard(Date.now()); saveState(board); }
    commit(seed({ name, email, role: name === "Maya Okafor" ? "Owner" : "Viewer" }, board.items));
  }
}
/** Viewers are read-only: every editing control is disabled for them. */
export function useCanEdit(): boolean { const w = useWS(); return w?.session?.role !== "Viewer"; }
export function signOut() { update((w) => ({ ...w, session: null })); }
export function wipeWorkspace() { commit(empty()); }
