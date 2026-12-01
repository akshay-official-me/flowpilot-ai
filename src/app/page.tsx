import Link from "next/link";
import { Hero } from "@/components/hero";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";

const FEATURES = [
  ["Read, extract, score, draft", "Each message is classified, its fields pulled out, ranked by urgency and given a drafted reply, in four traceable steps."],
  ["Nothing leaves without your yes", "Exports and webhooks only carry approved items. Edit, approve or reject in one queue, with an audit trail."],
  ["Run trace with confidence", "See what each step decided, why, and how sure it was. Retry or edit the draft and re-run."],
  ["A built-in eval", "18 labelled messages measure accuracy per field and per category, so the number is tested, not claimed."],
  ["Rules, stages and SLAs", "Your own pipeline, auto-routing rules and due dates with overdue alerts."],
  ["Private by default", "Everything stays in your browser. Add your own model key and only the message goes to the provider you pick."],
] as const;
const VS = [
  ["Human approval before anything leaves", "Every export and webhook", "Enterprise plan only (Zapier)"],
  ["Per-step trace with confidence", "Yes, 4 steps", "Varies; not found on several"],
  ["Accuracy eval on labelled cases", "Built in, 18 cases", "Mostly build it yourself"],
  ["Data stays in your browser", "Yes (BYOK optional)", "No (cloud processing)"],
  ["Free to try, no card", "Yes", "Trials or limits"],
] as const;
const FAQ = [
  ["Is this a real product?", "It is a working portfolio demo by Akshay Kumar. The analysis pipeline, approvals, rules, evals and exports are real. Accounts, team, billing and API keys are simulated and labelled."],
  ["What does demo mode do?", "Without a model key, analysis is rule-based and replies come from templates. It is deterministic and free, and clearly labelled."],
  ["Does it send email?", "No. It exports approved items (CSV, JSON, Notion, Airtable) or posts them to a webhook you provide. There are no inbox connectors in this demo."],
  ["Where does my data go?", "Nowhere by default: it is stored in this browser. With your own key, message text goes to the provider you choose."],
] as const;

export default function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-4">
        <Link href="/" className="font-display flex items-center gap-2 text-lg font-semibold"><Logo width={28} height={28} aria-hidden />FlowPilot</Link>
        <nav aria-label="Primary" className="ml-auto hidden gap-5 text-sm sm:flex"><a href="#features" className="hover:underline">Features</a><a href="#compare" className="hover:underline">Compare</a><a href="#pricing" className="hover:underline">Pricing</a><a href="#faq" className="hover:underline">FAQ</a></nav>
        <div className="ml-auto flex items-center gap-2 sm:ml-0"><ThemeToggle /><Link href="/login/" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Try the demo</Link></div>
      </header>
      <main id="main" className="flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 pt-4">
          <Hero>
            <p><Link href="/login/" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-5 text-base font-medium text-primary-foreground">Open the demo workspace</Link></p>
            <p>One click, no sign-up, no card. Sample data is fictional and stays in your browser.</p>
          </Hero>
        </div>
        <section id="features" className="mx-auto w-full max-w-6xl scroll-mt-16 px-5 py-12"><h2 className="font-display text-3xl font-semibold">What you get</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(([t, d]) => <li key={t} className="rounded-xl border border-border bg-card p-5"><h3 className="font-display text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></li>)}</ul></section>
        <section id="compare" className="mx-auto w-full max-w-6xl scroll-mt-16 px-5 py-12"><h2 className="font-display text-3xl font-semibold">How it compares</h2>
          <p className="mt-1 text-sm text-muted-foreground">Based on public pages of Zapier, n8n, Make, Relevance AI, Front and Lindy read in Dec 2026. Full notes, with unverified items marked, are in the repo at research/COMPETITORS.md.</p>
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Feature comparison table, scrollable"><table className="w-full min-w-[34rem] text-left text-sm"><caption className="sr-only">Feature comparison</caption><thead><tr className="border-b border-border"><th scope="col" className="py-2">Feature</th><th scope="col">FlowPilot</th><th scope="col">Typical workflow tools</th></tr></thead>
            <tbody>{VS.map(([f, ...c]) => <tr key={f} className="border-b border-border"><th scope="row" className="py-2 pr-3 font-medium">{f}</th>{c.map((x, i) => <td key={i} className={i === 0 ? "pr-3 font-medium text-accent" : "text-muted-foreground"}>{x}</td>)}</tr>)}</tbody></table></div></section>
        <section id="pricing" className="mx-auto w-full max-w-6xl scroll-mt-16 px-5 py-12"><h2 className="font-display text-3xl font-semibold">Pricing</h2><p className="mt-1 text-sm text-muted-foreground">Illustrative plans. This demo takes no payments.</p>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">{PLANS.map((p) => <li key={p.id} className="rounded-xl border border-border bg-card p-5"><h3 className="font-display text-xl font-semibold">{p.name}</h3><p className="font-display mt-1 text-3xl font-semibold">${p.price}<span className="text-sm font-normal text-muted-foreground"> /seat/mo</span></p><p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p><ul className="mt-3 space-y-1 text-sm"><li>{p.seats} seats · {p.runs.toLocaleString()} runs/month</li>{p.features.map((f) => <li key={f}>{f}</li>)}</ul></li>)}</ul></section>
        <section id="faq" className="mx-auto w-full max-w-3xl scroll-mt-16 px-5 py-12"><h2 className="font-display text-3xl font-semibold">Questions</h2>
          <div className="mt-4 divide-y divide-border">{FAQ.map(([q, a]) => <details key={q} className="group py-3"><summary className="flex min-h-11 cursor-pointer items-center font-medium">{q}</summary><p className="pb-2 text-sm text-muted-foreground">{a}</p></details>)}</div></section>
        <section className="mx-auto w-full max-w-6xl px-5 pb-16"><div className="rounded-2xl bg-primary p-8 text-center text-primary-foreground"><h2 className="font-display text-2xl font-semibold">Triage a sample inbox in 30 seconds</h2><Link href="/login/" className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-background px-5 font-medium text-foreground">Open the demo workspace</Link></div></section>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-xs text-muted-foreground">Portfolio demo by Akshay Kumar · <a className="underline" href="https://github.com/akshay-official-me/flowpilot-ai">Source</a> · Fictional sample data</footer>
    </>
  );
}
