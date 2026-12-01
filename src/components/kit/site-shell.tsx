import type { ReactNode } from "react";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./icons";

export function SiteShell({ name, tagline, repo, children }: { name: string; tagline: string; repo: string; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="font-display text-lg font-semibold leading-none tracking-tight">{name}</p>
              <p className="mt-1 hidden font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:block">{tagline}</p>
            </div>
          </div>
          <nav aria-label="Site" className="flex items-center gap-2">
            <a href={repo} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm hover:bg-muted">GitHub</a>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-border py-6 text-center font-mono text-xs text-muted-foreground">
        Sample data is fictional. Built by Akshay Kumar, available for freelance AI &amp; full-stack projects. MIT-licensed demo.
      </footer>
    </>
  );
}
