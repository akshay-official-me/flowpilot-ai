"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import * as N from "@/components/kit/nav-icons";
import { Avatar, Skeleton, ago } from "@/components/kit/ui2";
import { pendingItems } from "@/lib/pipeline";
import { cn } from "@/lib/cn";
import { signOut, update, useWS } from "@/lib/ws";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";
import { HelpDialog } from "@/components/help-dialog";
import { ToastProvider, useToast } from "./toast";
import { Palette } from "./palette";
import { NAV, SECTIONS, noticeTitle, sectionOf } from "./nav";


function Bell() {
  const ws = useWS();
  const waiting = pendingItems(useWorkspace().items).length;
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
    <div ref={ref} className="con-tool relative">
      <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg">
        <N.NBell />{unread > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-[#ffc14a] px-1 text-[10px] font-bold leading-4 text-[#0d1b27]">{unread}</span>}
      </button>
      {open && (
        <div className="rise fixed right-3 top-16 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-card text-foreground shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-3 py-2"><h2 className="text-sm font-semibold">Notifications</h2>
            <button type="button" className="min-h-11 rounded px-2 text-xs underline" onClick={() => update((w) => ({ ...w, notices: w.notices.map((n) => ({ ...n, read: true })) }))}>Mark all read</button></div>
          <ul className="max-h-80 overflow-y-auto">
            {ws?.notices.slice(0, 5).map((n) => (
              <li key={n.id} className="border-b border-border last:border-0">
                <Link href={n.href ?? "/workspace/notifications/"} onClick={() => { update((w) => ({ ...w, notices: w.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) })); setOpen(false); }} className="block px-3 py-2.5 hover:bg-muted">
                  <p className="flex items-start gap-2 text-sm font-medium">{!n.read && <span aria-label="unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}{noticeTitle(n.title, waiting)}</p>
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

function Account({ name, role, onOut }: { name: string; role: string; onOut: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="con-tool relative">
      <button type="button" aria-label={`Account: ${name}`} aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex size-11 items-center justify-center rounded-lg"><span aria-hidden className="num text-base font-bold">{name.split(/\s+/).map((p) => p[0]).join("")}</span></button>
      {open && (
        <div className="rise fixed right-3 top-16 z-50 w-60 rounded-xl border border-border bg-card p-2 text-foreground shadow-xl">
          <div className="flex items-center gap-2.5 p-2"><Avatar name={name} /><div className="min-w-0"><p className="truncate text-sm font-semibold">{name}</p><p className="text-xs text-muted-foreground">{role} · demo account</p></div></div>
          <button type="button" onClick={onOut} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted"><N.NOut />Sign out</button>
        </div>
      )}
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const ws = useWS();
  const router = useRouter();
  const path = usePathname();
  const { setModal, modal, ready, items } = useWorkspace();
  const [keys, setKeys] = useState(true);
  const { toast } = useToast();
  const [pal, setPal] = useState(false);

  useEffect(() => { if (ws && !ws.session) router.replace("/login/"); }, [ws, router]);
  useEffect(() => {
    let g = false;
    const go: Record<string, string> = { o: "/workspace/", i: "/workspace/", a: "/workspace/approvals/", r: "/workspace/automations/", e: "/workspace/evals/", n: "/workspace/analytics/", s: "/workspace/settings/" };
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

  if (!ws?.session) return <div className="grid min-h-dvh place-items-center" role="status"><p className="text-sm text-muted-foreground">Opening your workspace…</p></div>;
  const s = ws.session;
  const section = sectionOf(path);
  const waiting = pendingItems(items).length;
  const sub = NAV.filter((n) => n.group === section);
  const badge = (id: string) => id === "clearance" && ready && waiting > 0 && <span data-testid="nav-waiting" className="num rounded-sm bg-[#ffc14a] px-1.5 text-sm font-bold leading-5 text-[#0d1b27]">{waiting}</span>;

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="console-bar sticky top-0 z-30 print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-[96rem] items-center gap-1 px-3 sm:gap-2 sm:px-6">
          <Link href="/workspace/" className="flex min-h-11 min-w-0 items-center gap-2.5"><Logo width={30} height={30} className="shrink-0" /><span className="min-w-0 max-[359px]:sr-only"><span className="font-display block text-xl font-bold uppercase leading-none tracking-wide">FlowPilot</span><span className="block truncate font-mono text-[10px] uppercase tracking-wider text-console-mute max-[519px]:hidden">{ws.settings.workspace}</span></span></Link>
          <nav aria-label="Workspace" className="ml-6 hidden h-full items-stretch lg:flex">
            {SECTIONS.map((x) => <Link key={x.id} href={x.href} aria-current={section === x.id ? "page" : undefined} className={cn("font-display flex items-center gap-2 border-b-[3px] px-4 pt-[3px] text-lg font-semibold uppercase tracking-wide", section === x.id ? "border-[#ffc14a] text-console-fg" : "border-transparent text-console-mute hover:text-console-fg")}>{x.label}{badge(x.id)}</Link>)}
          </nav>
          <div className="con-tool ml-auto"><button type="button" aria-label="Open command palette" onClick={() => setPal(true)} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-sm"><N.NSearch width={18} height={18} /><span className="hidden xl:inline">Search or jump</span><kbd className="hidden font-mono text-[11px] text-console-mute xl:inline">⌘K</kbd></button></div>
          <Bell />
          <div className="con-tool"><ThemeToggle /></div>
          <Account name={s.name} role={s.role} onOut={() => { signOut(); toast("Signed out. Your data stays in this browser."); router.push("/"); }} />
        </div>
      </header>
      {sub.length > 1 && (
        <nav aria-label="Section" className="border-b border-border bg-card print:hidden">
          <ul className="mx-auto flex w-full max-w-[96rem] gap-1 overflow-x-auto px-3 sm:px-6">{sub.map((n) => { const on = path.startsWith(n.href.slice(0, -1)); return <li key={n.href}><Link href={n.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-12 items-center gap-2 whitespace-nowrap border-b-[3px] px-3 text-sm font-semibold", on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}><n.icon width={16} height={16} />{n.label}</Link></li>; })}</ul>
        </nav>
      )}
      <main id="main" className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-24 pt-5 [overflow-wrap:anywhere] sm:px-6 sm:pt-7 lg:pb-12">
        <div className={section === "bay" ? "" : "mx-auto max-w-6xl"}>{ready ? children : <div className="space-y-4" role="status" aria-label="Loading workspace"><Skeleton className="h-12 w-1/3" /><Skeleton className="h-36" /><Skeleton className="h-64" /></div>}</div>
      </main>
      <nav aria-label="Sections" className="console-bar fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {SECTIONS.map((x) => <Link key={x.id} href={x.href} aria-current={section === x.id ? "page" : undefined} className={cn("relative flex min-h-16 flex-col items-center justify-center gap-1 border-t-[3px] text-[11px] font-semibold", section === x.id ? "border-[#ffc14a] text-console-fg" : "border-transparent text-console-mute")}><x.icon />{x.label}<span className="absolute left-1/2 top-1 ml-2">{badge(x.id)}</span></Link>)}
      </nav>
      <HelpDialog open={modal?.k === "help"} onClose={() => setModal(null)} enabled={keys} setEnabled={setKeys} />
      {pal && <Palette onClose={() => setPal(false)} />}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <ToastProvider><WorkspaceProvider><Frame>{children}</Frame></WorkspaceProvider></ToastProvider>;
}
