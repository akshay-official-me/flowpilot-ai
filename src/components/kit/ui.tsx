import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55",
        variant === "primary" && "bg-primary text-primary-foreground hover:brightness-110",
        variant === "outline" && "border border-border bg-card hover:border-foreground/40 hover:bg-muted",
        variant === "ghost" && "hover:bg-muted",
        className,
      )}
    />
  );
}
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={cn("rounded-xl border border-border bg-card p-5", className)} />;
}
export function Badge({ className, ...p }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...p} className={cn("inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground", className)} />;
}
export const field = "min-h-11 w-full min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-sm placeholder:text-muted-foreground";
export const prioClass = (s: number) => (s >= 70 ? "bg-signal/10 text-signal" : s >= 40 ? "bg-hl-soft text-warn" : "bg-muted text-muted-foreground");
