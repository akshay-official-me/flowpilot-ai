import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:brightness-110",
        variant === "outline" && "border border-border bg-card hover:border-foreground/30 hover:bg-muted",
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
  return <span {...p} className={cn("inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide text-muted-foreground", className)} />;
}
export const field = "min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
export const prioClass = (s: number) => (s >= 70 ? "bg-signal/15 text-red-800 dark:text-red-300" : s >= 40 ? "bg-amber-500/15 text-amber-900 dark:text-amber-300" : "bg-muted text-muted-foreground");
