"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import * as N from "@/components/kit/nav-icons";
import { Avatar, Skeleton, ago } from "@/components/kit/ui2";
import { cn } from "@/lib/cn";
import { signOut, update, useWS } from "@/lib/ws";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";
import { HelpDialog } from "@/components/help-dialog";
import { ToastProvider, useToast } from "./toast";
import { Palette } from "./palette";
import { NAV } from "./nav";


const TITLES: Record<string, string> = { workspace: "Overview", inbox: "Inbox", item: "Item", approvals: "Approvals", automations: "Automations", evals: "Evals", analytics: "Analytics", activity: "Activity log", team: "Team", integrations: "Integrations", billing: "Usage & billing", settings: "Settings", notifications: "Notifications" };

function Crumbs() {
  const parts = usePathname().split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm text-muted-foreground">
        {parts.map((p, i) => {
          const href = "/" + parts.slice(0, i + 1).join("/") + "/", last = i === parts.length - 1, name = TITLES[p] ?? p;
          return <li key={href} className={cn("flex items-center gap-1", !last && i === 0 && "hidden sm:flex")}>{i > 0 && <N.NChevron width={14} height={14} className="hidden sm:block" />}{last ? <span aria-current="page" className="truncate font-medium text-foreground">{i === 0 ? "Northgate Studio" : name}</span> : <Link href={href} className="hover:underline">{i === 0 ? "Workspace" : name}</Link>}</li>;
        })}
      </ol>
    </nav>
  );
}

function Bell() {
  const ws = useWS();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = ws?.notices.filter((n) => !n.read).length ?? 0;
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-foreground/25 bg-card hover:bg-muted">
        <N.NBell />{unread > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">{unread}</span>}
      </button>
      {open && (
        <div className="rise absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-3 py-2"><h2 className="text-sm font-semibold">Notifications</h2>
            <button type="button" className="min-h-11 rounded px-2 text-xs underline" onClick={() => update((w) => ({ ...w, notices: w.notices.map((n) => ({ ...n, read: true })) }))}>Mark all read</button></div>
          <ul className="max-h-80 overflow-y-auto">
            {ws?.notices.slice(0, 5).map((n) => (
              <li key={n.id} className="border-b border-border last:border-0">
                <Link href={n.href ?? "/workspace/notifications/"} onClick={() => { update((w) => ({ ...w, notices: w.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) })); setOpen(false); }} className="block px-3 py-2.5 hover:bg-muted">
                  <p className="flex items-start gap-2 text-sm font-medium">{!n.read && <span aria-label="unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}{n.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p><p className="mt-1 text-[11px] text-muted-foreground">{ago(n.t)}</p>
                </Link>
              </li>
            ))}
            {!ws?.notices.length && <li className="p-4 text-sm text-muted-foreground">You are all caught up.</li>}
          </ul>
          <Link href="/workspace/notifications/" onClick={() => setOpen(false)} className="block min-h-11 px-3 py-3 text-center text-sm font-medium text-primary hover:bg-muted">See all</Link>
        </div>
      )}
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const ws = useWS();
  const router = useRouter();
  const path = usePathname();
  const { setModal, modal, ready } = useWorkspace();
  const [keys, setKeys] = useState(true);
  const { toast } = useToast();
  const [nav, setNav] = useState(false);
  const [pal, setPal] = useState(false);

  useEffect(() => { if (ws && !ws.session) router.replace("/login/"); }, [ws, router]);
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) { setLastPath(path); setNav(false); }
  useEffect(() => {
    let g = false;
    const go: Record<string, string> = { o: "/workspace/", i: "/workspace/inbox/", a: "/workspace/approvals/", r: "/workspace/automations/", e: "/workspace/evals/", n: "/workspace/analytics/", s: "/workspace/settings/" };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (!keys) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((p) => !p); } return; }
      const typing = !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((p) => !p); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (e.key === "?") { e.preventDefault(); setModal({ k: "help" }); return; }
      if (e.key === "/") { const q = document.getElementById("q"); if (q) { e.preventDefault(); q.focus(); } return; }
      if (g && go[e.key]) { e.preventDefault(); router.push(go[e.key]); g = false; return; }
      g = e.key === "g"; if (g) setTimeout(() => (g = false), 900);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, setModal, keys]);

  const groups = useMemo(() => ["Work", "Insights", "Workspace"].map((g) => ({ g, items: NAV.filter((n) => n.group === g) })), []);
  if (!ws?.session) return <div className="grid min-h-dvh place-items-center" role="status"><p className="text-sm text-muted-foreground">Opening your workspace…</p></div>;
  const s = ws.session;

  const sidebar = (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <Link href="/workspace/" className="flex items-center gap-2.5 rounded-lg px-2 py-2"><Logo /><span><span className="font-display block text-lg font-semibold leading-none">FlowPilot</span><span className="kicker mt-1 block truncate">{ws.settings.workspace}</span></span></Link>
      <button type="button" onClick={() => setPal(true)} className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm text-muted-foreground hover:bg-muted">
        <N.NSearch width={16} height={16} />Search or jump to…<kbd className="ml-auto rounded border border-border px-1.5 font-mono text-[11px]">⌘K</kbd>
      </button>
      <nav aria-label="Workspace" className="flex-1 space-y-4">
        {groups.map(({ g, items }) => (
          <div key={g}><p className="kicker px-2 pb-1">{g}</p>
            <ul className="space-y-0.5">{items.map((it) => {
              const on = it.href === "/workspace/" ? path === "/workspace/" || path === "/workspace" : path.startsWith(it.href.slice(0, -1));
              return <li key={it.href}><Link href={it.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm", on ? "bg-primary/10 font-semibold text-primary" : "text-foreground/80 hover:bg-muted")}><it.icon />{it.label}</Link></li>;
            })}</ul>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 rounded-lg border border-border p-2.5">
        <Avatar name={s.name} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{s.name}</p><p className="truncate text-xs text-muted-foreground">{s.role} · demo account</p></div>
        <button type="button" aria-label="Sign out" title="Sign out" onClick={() => { signOut(); toast("Signed out. Your data stays in this browser."); router.push("/"); }} className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted"><N.NOut /></button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr] print:block">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh border-r border-border bg-card/50 lg:block print:hidden">{sidebar}</aside>
      {nav && <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu"><button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setNav(false)} /><div className="rise absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] bg-background shadow-2xl">{sidebar}</div></div>}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/90 px-3 py-2 backdrop-blur sm:px-6 print:hidden">
          <button type="button" aria-label="Open menu" aria-expanded={nav} onClick={() => setNav(true)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-foreground/25 bg-card hover:bg-muted lg:hidden"><N.NMenu /></button>
          <div className="min-w-0 flex-1"><Crumbs /></div>
          <button type="button" aria-label="Open command palette" onClick={() => setPal(true)} className="hidden min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs text-muted-foreground hover:bg-muted sm:inline-flex"><N.NCommand width={14} height={14} />Command <kbd className="font-mono">⌘K</kbd></button>
          <Bell /><ThemeToggle />
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-8">
          {ready ? children : <div className="space-y-4" role="status" aria-label="Loading workspace"><Skeleton className="h-9 w-1/3" /><Skeleton className="h-24" /><Skeleton className="h-64" /></div>}
        </main>
      </div>
      <HelpDialog open={modal?.k === "help"} onClose={() => setModal(null)} enabled={keys} setEnabled={setKeys} />
      {pal && <Palette onClose={() => setPal(false)} />}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <ToastProvider><WorkspaceProvider><Frame>{children}</Frame></WorkspaceProvider></ToastProvider>;
}
