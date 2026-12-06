import Link from "next/link";
import { LiveBay } from "@/components/live-bay";
import { Logo } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";

const ROUTE = [
  ["Arrive", "Paste, upload .eml / .mbox / .csv, or load a sample inbox."],
  ["Classify", "Sales lead, support, partnership, spam or other."],
  ["Extract", "Name, company, email, budget, deadline and interest."],
  ["Score", "0 to 100 from fixed rules, so every number can be reproduced."],
  ["Draft", "A reply in the tone you pick, ready to edit."],
  ["Hold short", "It waits. A person clears it, edits it or rejects it, and the call is logged."],
] as const;
const ABOARD = [
  ["18", "labelled cases in the built-in eval", "Accuracy is measured per field and per category, so it is tested, not claimed."],
  ["8", "bays, at most, in your own pipeline", "Rename them, add routing rules, set reply deadlines and see what is late on the response clock."],
  ["0", "servers hold your messages", "Everything stays in your browser. With your own model key, only the message goes to the provider you pick."],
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
const h2 = "font-display text-4xl font-bold uppercase leading-none sm:text-5xl";

export default function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
      <header className="console-bar sticky top-0 z-30">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Link href="/" className="font-display flex min-h-11 items-center gap-2 text-lg font-bold uppercase tracking-wide sm:gap-2.5 sm:text-xl"><Logo width={30} height={30} aria-hidden />FlowPilot</Link>
          <nav aria-label="Primary" className="font-display ml-auto hidden gap-6 text-base font-semibold uppercase tracking-wide md:flex">{[["#features", "Route"], ["#compare", "Compare"], ["#pricing", "Pricing"], ["#faq", "FAQ"]].map(([h, l]) => <a key={h} href={h} className="text-console-mute hover:text-console-fg">{l}</a>)}</nav>
          <div className="con-tool ml-auto md:ml-2"><ThemeToggle /></div>
          <Link href="/login/" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-[#ffc14a] px-2.5 text-sm font-bold text-[#0d1b27] sm:px-4">Try the demo</Link>
        </div>
      </header>
      <main id="main" className="flex-1">
        <div className="console-bar relative">
          <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
            <h1 className="font-display text-[clamp(2.9rem,6.4vw,5.75rem)] font-bold uppercase leading-[0.9]"><span className="block text-balance">Every message gets a strip.</span> <span className="block text-balance text-[#ffc14a]">Nothing flies without clearance.</span></h1>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
              <p className="max-w-md text-base text-console-mute">FlowPilot reads each lead and support email, ranks it, drafts the reply and holds it until a person says go.</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link href="/login/" className="inline-flex min-h-12 items-center rounded-lg bg-[#ffc14a] px-5 text-base font-bold text-[#0d1b27] hover:brightness-105">Open the demo workspace</Link>
                <p className="font-mono text-[11px] text-console-mute">One click · no sign-up · fictional sample data</p>
              </div>
            </div>
            <div aria-hidden className="runway runway-live my-7" />
            <LiveBay />
          </div>
        </div>

        <section id="features" aria-labelledby="route-h" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 id="route-h" className={h2}>The route of a strip</h2>
          <ol className="mt-10 grid gap-y-0 lg:grid-cols-6">
            {ROUTE.map(([t, d], k) => (
              <li key={t} className="relative border-l-[3px] border-primary pb-8 pl-5 last:border-hl last:pb-0 lg:border-l-0 lg:border-t-[3px] lg:pb-0 lg:pl-0 lg:pr-5 lg:pt-6">
                <span aria-hidden className={`absolute -left-[11px] top-0 size-[19px] border-[3px] bg-background lg:-top-[11px] lg:left-0 ${k === ROUTE.length - 1 ? "rotate-45 border-hl !bg-hl" : "rounded-full border-primary"}`} />
                <p className="kicker">{k === ROUTE.length - 1 ? "Gate" : `Leg ${k + 1}`}</p>
                <h3 className="font-display mt-1 text-2xl font-semibold uppercase leading-none">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
          <dl className="mt-16 grid border-y border-border md:grid-cols-3 md:divide-x md:divide-border">
            {ABOARD.map(([n, l, d]) => <div key={l} className="border-b border-border py-6 last:border-0 md:border-b-0 md:px-6 md:first:pl-0"><dt className="flex items-end gap-3"><span className="num text-7xl font-bold leading-[0.85] text-primary">{n}</span><span className="font-display text-xl font-semibold uppercase leading-tight">{l}</span></dt><dd className="mt-3 text-sm text-muted-foreground">{d}</dd></div>)}
          </dl>
        </section>

        <section id="compare" className="radar-grid scroll-mt-20 bg-bay py-16">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6"><h2 className={h2}>How it compares</h2>
            <p className="mt-3 text-sm text-muted-foreground">Based on public pages of Zapier, n8n, Make, Relevance AI, Front and Lindy read in Dec 2026. Full notes, with unverified items marked, are in the repo at research/COMPETITORS.md.</p>
            <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card"><table className="w-full text-left text-sm max-sm:block"><caption className="sr-only">Feature comparison</caption><thead className="max-sm:sr-only"><tr className="console-bar font-display text-lg uppercase"><th scope="col" className="px-4 py-3 font-semibold">Feature</th><th scope="col" className="px-4 font-semibold text-[#ffc14a]">FlowPilot</th><th scope="col" className="px-4 font-semibold">Typical workflow tools</th></tr></thead>
              <tbody className="max-sm:block">{VS.map(([f, ...c]) => <tr key={f} className="border-t border-border max-sm:grid max-sm:grid-cols-2 max-sm:first:border-t-0"><th scope="row" className="px-4 py-3 font-semibold max-sm:col-span-2 max-sm:pb-1">{f}</th>{c.map((x, i) => <td key={i} className={i === 0 ? "border-dashed border-border px-4 font-semibold text-accent max-sm:border-r max-sm:pb-3 max-sm:align-top sm:border-x" : "px-4 text-muted-foreground max-sm:pb-3 max-sm:align-top"}><span aria-hidden className={`kicker mb-0.5 block sm:hidden ${i === 0 ? "!text-accent" : ""}`}>{i === 0 ? "FlowPilot" : "Typical tools"}</span>{x}</td>)}</tr>)}</tbody></table></div></div>
        </section>

        <section id="pricing" className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-16 sm:px-6"><h2 className={h2}>Pricing</h2><p className="mt-3 text-sm text-muted-foreground">Illustrative plans, billed monthly. This demo takes no payments.</p>
          <ul className="mt-8 space-y-3">{PLANS.map((p, k) => (
            <li key={p.id} className="strip !grid-cols-[8px_6.5rem_minmax(0,1fr)] sm:!grid-cols-[8px_10rem_minmax(0,1fr)]" style={{ ["--cat" as string]: ["var(--c-spam)", "var(--primary)", "var(--hl)"][k] }}>
              <span aria-hidden className="holder" />
              <p className="score-block !py-5"><span className="num text-4xl font-bold leading-none sm:text-6xl">${p.price}</span><span className="score-l">per seat / mo</span></p>
              <div className="grid gap-2 p-4 md:grid-cols-[1fr_1.4fr] md:items-center"><div><h3 className="font-display text-3xl font-bold uppercase leading-none">{p.name}</h3><p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p></div>
                <ul className="flex flex-wrap gap-1.5">{[`${p.seats} seat${p.seats === 1 ? "" : "s"}`, `${p.runs.toLocaleString("en-US")} runs / month`, ...p.features].map((f) => <li key={f} className="chip !whitespace-normal">{f}</li>)}</ul></div>
            </li>))}</ul>
        </section>

        <section id="faq" className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 pb-16 sm:px-6"><h2 className={h2}>Questions</h2>
          <div className="mt-6 border-t-[3px] border-foreground">{FAQ.map(([q, a]) => <details key={q} className="border-b border-border py-2"><summary className="font-display flex min-h-12 cursor-pointer items-center text-xl font-semibold uppercase">{q}</summary><p className="max-w-2xl pb-3 text-sm text-muted-foreground">{a}</p></details>)}</div></section>

        <section className="console-bar py-14 text-center"><div className="mx-auto max-w-3xl px-4"><h2 className={h2}>Work a full bay in two clicks</h2><p className="mt-3 text-console-mute">A seeded desk of fictional messages, late replies included.</p><Link href="/login/" className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-[#ffc14a] px-5 font-bold text-[#0d1b27]">Take a seat in the tower</Link><div aria-hidden className="runway mx-auto mt-8 w-64" /></div></section>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-xs text-muted-foreground">Portfolio demo by Akshay Kumar · <a className="underline" href="https://github.com/akshay-official-me/flowpilot-ai">Source</a> · Fictional sample data</footer>
    </>
  );
}
