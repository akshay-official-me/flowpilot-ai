import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-muted", className)} />;
}
/** Empty state: an inline drawing, a plain headline, one action. */
export function Empty({ title, body, action, art }: { title: string; body: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center">
      {art ?? <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden><rect x="10" y="8" width="30" height="40" rx="5" stroke="var(--border)" strokeWidth="2" /><rect x="16" y="16" width="18" height="4" rx="2" fill="var(--hl)" /><rect x="16" y="25" width="18" height="3" rx="1.500" fill="var(--border)" /><rect x="16" y="32" width="12" height="3" rx="1.500" fill="var(--border)" /><circle cx="40" cy="40" r="9" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" /><path d="M36.500 40h7M40 36.500v7" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" /></svg>}
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      {action}
    </div>
  );
}
export function PageHeader({ title, sub, actions, compact }: { title: string; sub?: string; actions?: ReactNode; compact?: boolean }) {
  // compact: working screens, where the decision matters more than the masthead.
  return (
    <div className={cn("mb-6", compact && "!mb-3")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className={cn("min-w-0", compact && "flex flex-wrap items-baseline gap-x-4")}><h1 className={cn("font-display text-4xl font-bold uppercase leading-none sm:text-5xl", compact && "!text-3xl")}>{title}</h1>{sub && <p className={cn("mt-2 max-w-2xl text-sm text-muted-foreground", compact && "!mt-0 max-sm:sr-only")}>{sub}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div aria-hidden className={cn("runway mt-4 !h-[3px] opacity-80", compact && "!mt-2")} />
    </div>
  );
}
export const field = "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm";
export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className={cn("border-t-4 bg-card px-4 py-3", tone === "ok" ? "border-accent" : tone === "warn" ? "border-hl" : tone === "bad" ? "border-danger" : "border-primary")}>
      <p className="kicker">{label}</p>
      <p className={cn("num mt-1 text-5xl font-bold leading-none", tone === "warn" && "text-warn", tone === "bad" && "text-danger")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
export function Meter({ label, used, limit, unit = "" }: { label: string; used: number; limit: number; unit?: string }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="font-medium">{label}</span><span className="tabular-nums text-muted-foreground">{used.toLocaleString()} / {limit.toLocaleString()}{unit} ({pct}%)</span></div>
      <div role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", pct > 85 ? "bg-warn" : "bg-primary")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return <span aria-hidden style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">{ini}</span>;
}
export const ago = (t: number | null, now = Date.now()) => {
  if (!t) return "never";
  const s = Math.max(1, Math.round((now - t) / 1000));
  if (s < 60) return "just now"; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`; return `${Math.round(s / 86400)} d ago`;
};
