import { IconInbox } from "@/components/kit/icons";

/** Animated pipeline diagram: message in, four agent steps, a human gate, then export. Purely illustrative, labelled as sample. */
export function Hero({ children }: { children?: React.ReactNode }) {
  const steps = ["Classify", "Extract", "Score", "Draft"];
  return (
    <section className="paper-grid relative overflow-hidden rounded-2xl border border-border bg-card/60">
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">Inbox agent · human in the loop</p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.05] sm:text-5xl">Every enquiry read, scored and answered. <span className="text-signal">Nothing leaves without your yes.</span></h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            FlowPilot reads each lead and support email, pulls out the fields that matter, ranks it by urgency and drafts the reply. You approve, edit or reject before anything is exported or sent to Slack, Discord or Teams.
          </p>
          <div className="mt-6 space-y-2 text-xs text-muted-foreground">{children}</div>
        </div>
        <figure className="min-w-0" aria-label="How a message moves through FlowPilot">
          <svg viewBox="0 0 460 190" role="img" aria-label="Diagram: one message passes through classify, extract, score and draft, then waits at a human approval gate before export" className="w-full">
            <g fontFamily="var(--font-code), monospace" fontSize="10.5">
              <rect x="4" y="70" width="52" height="52" rx="6" fill="var(--card)" stroke="var(--border)" />
              <path d="M16 88h28M16 97h28M16 106h16" stroke="var(--muted-foreground)" strokeWidth="1.6" strokeLinecap="round" />
              <text x="30" y="144" textAnchor="middle" fill="var(--muted-foreground)">email</text>
              <path className="flow-line" d="M56 96H80M136 96H148M204 96H216M272 96H284M340 96H368" stroke="var(--signal)" strokeWidth="1.8" fill="none" />
              {steps.map((s, i) => {
                const x = 80 + i * 68;
                return (
                  <g key={s} className="rise" style={{ animationDelay: (i * 90) + "ms" }}>
                    <rect x={x} y="78" width="56" height="36" rx="6" fill="var(--card)" stroke="var(--border)" />
                    <text x={x + 28} y="100" textAnchor="middle" fill="var(--foreground)">{s}</text>
                    <text x={x + 28} y="144" textAnchor="middle" fill="var(--muted-foreground)" fontSize="9">{["category", "fields", "score 0–100", "reply"][i]}</text>
                  </g>
                );
              })}
              <circle cx="394" cy="96" r="26" fill="var(--card)" stroke="var(--signal)" strokeWidth="1.8" />
              <circle cx="394" cy="96" r="26" fill="none" stroke="var(--signal)" className="pulse-ring" />
              <path d="M383 96l8 8 14-16" stroke="var(--signal)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <text x="394" y="144" textAnchor="middle" fill="var(--foreground)">you approve</text>
              <text x="394" y="160" textAnchor="middle" fill="var(--muted-foreground)" fontSize="9">then export / send</text>
            </g>
          </svg>
          <figcaption className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><IconInbox className="size-4" />Illustration. Demo mode runs this pipeline on a keyword heuristic and says so on every card.</figcaption>
        </figure>
      </div>
    </section>
  );
}
