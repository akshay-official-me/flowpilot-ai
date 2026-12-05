"use client";
import { useState } from "react";
import { Badge, Button, Card } from "@/components/kit/ui";
import { Meter, PageHeader, Skeleton } from "@/components/kit/ui2";
import { NDownload } from "@/components/kit/nav-icons";
import { download } from "@/lib/download";
import { useToast } from "@/components/app/toast";
import { monthStart } from "@/lib/wsa";
import { PLANS, useWS } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";
import { cn } from "@/lib/cn";

export default function BillingPage() {
  const ws = useWS();
  const { items, b } = useWorkspace();
  const { toast } = useToast();
  const [yearly, setYearly] = useState(false);
  if (!ws) return <Skeleton className="h-64" />;
  const plan = PLANS[1];
  const month = ws.events.filter((e) => e.t >= monthStart()).length;
  const bytes = items.reduce((a, i) => a + i.lead.text.length, 0);
  const price = (p: number) => (yearly ? Math.round(p * 0.8) : p);
  const seats = ws.members.filter((m) => m.status === "active").length;
  // Sample invoices follow the plan shown below: seats x the monthly seat price.
  const invoices = [["INV-2026-011", "Nov 2026", seats], ["INV-2026-010", "Oct 2026", seats], ["INV-2026-009", "Sep 2026", seats - 1]].map(([id, m, n]) => [String(id), String(m), Number(n), Number(n) * plan.price] as const);
  return (
    <div>
      <PageHeader title="Usage & billing" sub="Plans and usage are shown for realism. This demo takes no payments and stores no card details." />
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Card className="space-y-4"><div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">This month</h2><Badge>{plan.name} plan · sample</Badge></div>
          <Meter label="Runs this calendar month" used={month} limit={plan.runs} />
          <Meter label="Automation rules" used={b.rules.length} limit={plan.rules} />
          <Meter label="Seats" used={ws.members.filter((m) => m.status === "active").length} limit={plan.seats} />
          <p className="text-xs text-muted-foreground">{month} of the {ws.events.length} runs on record fall in this calendar month; Analytics shows a rolling window, so its total can include late last month. About {(bytes / 1024).toFixed(0)} KB of message text is stored in this browser.</p></Card>
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">Payment method</h2><p className="text-sm text-muted-foreground">None on file. FlowPilot never asks for a card in this demo.</p>
          <Button variant="outline" onClick={() => toast("Payments are switched off in this demo.", { tone: "error" })}>Add payment method</Button></Card>
      </div>
      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-semibold">Plans</h2>
        <div role="group" aria-label="Billing period" className="inline-flex rounded-lg border border-border p-0.5">
          {[["Monthly", false], ["Yearly (save 20%)", true]].map(([l, v]) => <button key={String(l)} type="button" aria-pressed={yearly === v} onClick={() => setYearly(v as boolean)} className={cn("min-h-11 rounded-md px-3 text-sm", yearly === v ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{String(l)}</button>)}</div></div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.id} className={cn("flex flex-col gap-3", p.id === plan.id && "border-primary ring-2 ring-primary/25")}>
            <div className="flex items-center justify-between"><h3 className="font-display text-xl font-semibold">{p.name}</h3>{p.id === plan.id && <Badge className="bg-primary/15 text-primary">current</Badge>}</div>
            <p className="text-sm text-muted-foreground">{p.blurb}</p>
            <p className="font-display text-3xl font-semibold tabular-nums">${price(p.price)}<span className="text-sm font-normal text-muted-foreground"> /seat/mo</span></p>
            <ul className="flex-1 space-y-1.5 text-sm"><li>{p.seats} {p.seats === 1 ? "seat" : "seats"} · {p.rules} rules</li><li>{p.runs.toLocaleString()} runs / month</li>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <Button variant={p.id === plan.id ? "outline" : "primary"} disabled={p.id === plan.id} onClick={() => toast(`Plan changes are disabled in this demo. ${p.name} would be $${price(p.price)} per seat per month.`)}>{p.id === plan.id ? "Your plan" : p.price === 0 ? "Downgrade" : "Upgrade"}</Button>
          </Card>
        ))}
      </div>
      <h2 className="font-display mb-3 mt-8 text-xl font-semibold">Invoices <span className="kicker align-middle">sample data</span></h2>
      <Card className="!p-0"><ul className="divide-y divide-border" aria-label="Invoices">{invoices.map(([id, m, n, amt]) => (
        <li key={id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm"><span className="font-mono text-xs">{id}</span><span className="flex-1 text-muted-foreground">{m} · {n} seats × ${plan.price}</span><span className="tabular-nums">${amt}.00</span><Badge className="text-accent">paid</Badge>
          <Button variant="ghost" aria-label={`Download ${id} as CSV`} onClick={() => { download(`${id}.csv`, `invoice,period,amount_usd,status\n${id},${m},${amt}.00,paid\n`, "text/csv"); toast("Sample invoice downloaded."); }}><NDownload width={16} height={16} /></Button></li>
      ))}</ul></Card>
    </div>
  );
}
