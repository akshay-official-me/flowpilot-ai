"use client";
import { useState } from "react";
import { Button, field } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import type { Item, StageDef } from "@/lib/flow";
import { OPS_FOR, OP_LABEL, RULE_FIELDS, ruleMatches, updateRule, validateRule, type Rule, type RuleField, type Sla, type StageDraft } from "@/lib/pipeline";

const ENUM: Partial<Record<RuleField, string[]>> = { category: ["sales_lead", "support_request", "partnership", "spam", "other"], urgency: ["low", "medium", "high"], sentiment: ["negative", "neutral", "positive"] };
const ACTION_COLOR: Record<Rule["action"], string> = { stage: "var(--primary)", tag: "var(--hl)", assign: "var(--c-partnership)" };
type Props = {
  stages: StageDef[]; rules: Rule[]; sla: Sla; items: Item[];
  onStages: (d: StageDraft[]) => string | null; onRules: (r: Rule[]) => void; onSla: (s: Sla) => void; onRecalc: () => void; onRunRules: () => void;
};

const Glyph = ({ d }: { d: string }) => <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square"><path d={d} /></svg>;
const UP = "M4 11l5-5 5 5", DOWN = "M4 7l5 5 5-5", BIN = "M3 5h12M7 5V3h4v2M5 5l1 10h6l1-10", PEN = "M3 15l1-4 8-8 3 3-8 8-4 1zM10 5l3 3";
const icon = "inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground disabled:opacity-30";
const Head = ({ id, title, note }: { id: string; title: string; note: string }) => <><h2 id={id} className="font-display text-2xl font-bold uppercase leading-none">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{note}</p></>;
const hours = (h: number) => (!Number.isFinite(h) || h <= 0 ? "not set" : h < 24 ? `${h} hour${h === 1 ? "" : "s"}` : `${+(h / 24).toFixed(1)} day${h === 24 ? "" : "s"}`);

export function AutomationView(p: Props) {
  const [draft, setDraft] = useState<StageDraft[]>(p.stages.map((s) => ({ id: s.id, label: s.label })));
  const [stageErr, setStageErr] = useState<string | null>(null);
  const blank = (): Rule => ({ id: "", name: "", enabled: true, field: "text", op: "contains", value: "", action: "tag", target: "" });
  const [nr, setNr] = useState<Rule>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [ruleErr, setRuleErr] = useState<string | null>(null);
  const [sla, setSla] = useState({ high: String(p.sla.high), medium: String(p.sla.medium), low: String(p.sla.low) });
  const [slaErr, setSlaErr] = useState<string | null>(null);
  const [newStage, setNewStage] = useState("");

  const move = (i: number, d: number) => { const n = [...draft]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setDraft(n); };
  const addRule = () => {
    const r = { ...nr, id: editing ?? `r${Date.now().toString(36)}`, target: nr.action === "stage" && !nr.target ? p.stages[0].id : nr.target };
    const e = validateRule(r, p.stages);
    setRuleErr(e);
    if (e) return;
    p.onRules(editing ? updateRule(p.rules, editing, r) : [...p.rules, r]);
    setNr(blank()); setEditing(null);
  };
  const startEdit = (r: Rule) => { setNr({ ...r }); setEditing(r.id); setRuleErr(null); setTimeout(() => document.getElementById("r-name")?.focus(), 0); };
  const cancelEdit = () => { setNr(blank()); setEditing(null); setRuleErr(null); };
  const setField = (f: RuleField) => setNr({ ...nr, field: f, op: OPS_FOR[f][0], value: ENUM[f]?.[0] ?? "" });
  const saveSla = () => {
    const v = { high: Number(sla.high), medium: Number(sla.medium), low: Number(sla.low) };
    if (![v.high, v.medium, v.low].every((x) => Number.isFinite(x) && x > 0 && x <= 24 * 90)) return setSlaErr("Enter hours between 1 and 2160.");
    setSlaErr(null); p.onSla(v);
  };
  const enumOpts = ENUM[nr.field];
  const matching = (r: Rule) => p.items.filter((i) => ruleMatches(r, i)).length;
  const then = (r: Rule) => (r.action === "stage" ? `move to ${p.stages.find((s) => s.id === r.target)?.label ?? r.target}` : r.action === "tag" ? `tag #${r.target}` : `assign to ${r.target}`);
  const longest = Math.max(1, ...Object.values(sla).map((x) => Number(x) || 0));
  const token = "rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground";

  return (
    <div className="grid items-start gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] [&>*]:min-w-0">
      <section aria-labelledby="orders-h">
        <Head id="orders-h" title="Standing orders" note="Run top to bottom on every new strip. The big number is how many strips on the board match right now." />
        <ol className="mt-4 space-y-2">
          {p.rules.map((r) => {
            const n = matching(r);
            return (
              <li key={r.id} className={cn("strip rise hover:!transform-none", !r.enabled && "!border-dashed")} style={{ ["--cat" as string]: r.enabled ? ACTION_COLOR[r.action] : "var(--border)" }}>
                <span aria-hidden className="holder" />
                <span className="score-block"><span className={cn("score-n", !r.enabled && "text-muted-foreground")}>{n}</span><span className="score-l">{n === 1 ? "match" : "matches"}</span></span>
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 p-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <h3 className="font-display text-xl font-semibold uppercase leading-tight">{r.name}</h3>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="kicker">When</span><span className={token}>{RULE_FIELDS[r.field].toLowerCase()} {OP_LABEL[r.op]} {r.value.replace("_", " ")}</span>
                      <span className="kicker">then</span><span className={token}>{then(r)}</span>
                    </p>
                  </div>
                  <div className="ml-auto flex items-center">
                    <label className="mr-1 flex min-h-11 cursor-pointer items-center gap-2"><input type="checkbox" className="switch" checked={r.enabled} onChange={(e) => p.onRules(p.rules.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)))} aria-label={`Enable rule ${r.name}`} /><span aria-hidden className="kicker w-7">{r.enabled ? "On" : "Off"}</span></label>
                    <button type="button" className={icon} aria-label={`Edit rule ${r.name}`} title="Edit" onClick={() => startEdit(r)}><Glyph d={PEN} /></button>
                    <button type="button" className={icon} aria-label={`Delete rule ${r.name}`} title="Delete" onClick={() => { if (editing === r.id) cancelEdit(); p.onRules(p.rules.filter((x) => x.id !== r.id)); }}><Glyph d={BIN} /></button>
                  </div>
                </div>
              </li>
            );
          })}
          {!p.rules.length && <li className="rounded-lg border-2 border-dashed border-border p-4 text-sm text-muted-foreground">No standing orders yet. Write one and it runs on the next strip that arrives.</li>}
        </ol>
        <Button variant="outline" className="mt-3" onClick={p.onRunRules} disabled={!p.items.length || !p.rules.length}>Run rules on all items now</Button>
        <p className="mt-2 text-xs text-muted-foreground">Re-applies every enabled order, which can move strips you placed by hand. No order can approve a reply.</p>
      </section>

      <section aria-labelledby="write-h" className="border border-border border-t-4 border-t-primary bg-card p-4">
        <Head id="write-h" title={editing ? "Amend the order" : "Write an order"} note={editing ? `Editing “${p.rules.find((x) => x.id === editing)?.name ?? "rule"}”. It keeps its place and on/off state.` : "Read it top to bottom, like a sentence."} />
        <div className="mt-4 grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-x-2 gap-y-4">
          <span className="kicker pt-3.5">When</span>
          <div className="grid grid-cols-2 gap-2">
            <div className="max-sm:col-span-2"><label htmlFor="r-field" className="sr-only">If field</label><select id="r-field" value={nr.field} onChange={(e) => setField(e.target.value as RuleField)} className={field}>{(Object.keys(RULE_FIELDS) as RuleField[]).map((k) => <option key={k} value={k}>{RULE_FIELDS[k]}</option>)}</select></div>
            <div className="max-sm:col-span-2"><label htmlFor="r-op" className="sr-only">Comparison</label><select id="r-op" value={nr.op} onChange={(e) => setNr({ ...nr, op: e.target.value as Rule["op"] })} className={field}>{OPS_FOR[nr.field].map((o) => <option key={o} value={o}>{OP_LABEL[o]}</option>)}</select></div>
            <div className="col-span-2"><label htmlFor="r-value" className="sr-only">Value</label>
              {enumOpts ? <select id="r-value" value={nr.value} onChange={(e) => setNr({ ...nr, value: e.target.value })} className={field}>{enumOpts.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}</select>
                : <input id="r-value" value={nr.value} onChange={(e) => setNr({ ...nr, value: e.target.value })} placeholder={nr.field === "text" ? "word or phrase" : "number"} className={field} />}</div>
          </div>
          <span className="kicker pt-3.5">Then</span>
          <div className="grid grid-cols-2 gap-2">
            <div><label htmlFor="r-act" className="sr-only">Then</label><select id="r-act" value={nr.action} onChange={(e) => setNr({ ...nr, action: e.target.value as Rule["action"], target: e.target.value === "stage" ? p.stages[0].id : "" })} className={field}><option value="tag">add tag</option><option value="stage">move to bay</option><option value="assign">assign to</option></select></div>
            <div><label htmlFor="r-target" className="sr-only">Target</label>
              {nr.action === "stage" ? <select id="r-target" value={nr.target || p.stages[0].id} onChange={(e) => setNr({ ...nr, target: e.target.value })} className={field}>{p.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
                : <input id="r-target" value={nr.target} onChange={(e) => setNr({ ...nr, target: e.target.value })} placeholder={nr.action === "tag" ? "tag name" : "person or team"} maxLength={40} className={field} />}</div>
          </div>
          <span className="kicker pt-3.5">Name</span>
          <div><label htmlFor="r-name" className="sr-only">Rule name</label><input id="r-name" value={nr.name} onChange={(e) => setNr({ ...nr, name: e.target.value })} placeholder="e.g. Urgent to the lead" maxLength={60} className={field} /></div>
        </div>
        <p className="mt-4 border-t border-dashed border-border pt-3 text-sm" role="status">{nr.value.trim() ? <>Would match <strong className="num text-2xl">{matching(nr)}</strong> of {p.items.length} strips on the board.</> : <span className="text-muted-foreground">Enter a value to see which strips it would catch.</span>}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={addRule}>{editing ? "Save changes" : "Add rule"}</Button>{editing && <Button variant="outline" onClick={cancelEdit}>Cancel edit</Button>}
          <p role={ruleErr ? "alert" : undefined} className="text-xs text-danger">{ruleErr}</p></div>
      </section>

      <section aria-labelledby="route-h">
        <Head id="route-h" title="The route" note="2 to 8 bays, in order. Strips in the last bay are done and never overdue." />
        <ol className="mt-4">
          {draft.map((s, i) => {
            const done = i === draft.length - 1, count = s.id ? p.items.filter((x) => x.stage === s.id).length : 0;
            return (
              <li key={s.id ?? `new-${i}`} className="relative flex items-center gap-1 py-1.5 pl-11">
                {!done && <span aria-hidden className="absolute left-[15px] top-1/2 h-full w-[3px] bg-primary" />}
                <span aria-hidden className={cn("num absolute left-0 top-1/2 z-[1] flex size-8 -translate-y-1/2 items-center justify-center border-[3px] bg-background text-base font-bold", done ? "border-hl" : "rounded-full border-primary")}>{i + 1}</span>
                <label htmlFor={`stage-${i}`} className="sr-only">Stage {i + 1} name</label>
                <input id={`stage-${i}`} value={s.label} maxLength={24} onChange={(e) => setDraft(draft.map((d, k) => (k === i ? { ...d, label: e.target.value } : d)))} className={cn(field, "font-display !w-0 !min-w-0 flex-1 !text-lg font-semibold uppercase")} />
                <span className="num w-8 shrink-0 text-right text-xl font-bold" title={`${count} strip${count === 1 ? "" : "s"} here now`}>{count}<span className="sr-only"> strips here now</span></span>
                <button type="button" className={cn(icon, "!w-9")} aria-label={`Move ${s.label || "stage"} up`} disabled={i === 0} onClick={() => move(i, -1)}><Glyph d={UP} /></button>
                <button type="button" className={cn(icon, "!w-9")} aria-label={`Move ${s.label || "stage"} down`} disabled={done} onClick={() => move(i, 1)}><Glyph d={DOWN} /></button>
                <button type="button" className={cn(icon, "!w-9")} aria-label={`Remove stage ${s.label || i + 1}`} disabled={draft.length <= 2} onClick={() => setDraft(draft.filter((_, k) => k !== i))}><Glyph d={BIN} /></button>
              </li>
            );
          })}
        </ol>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newStage.trim() && draft.length < 8) { setDraft([...draft, { id: null, label: newStage.trim() }]); setNewStage(""); } }}>
          <label htmlFor="new-stage" className="sr-only">New stage name</label>
          <input id="new-stage" value={newStage} maxLength={24} onChange={(e) => setNewStage(e.target.value)} placeholder="New bay name" className={field} />
          <Button type="submit" variant="outline" disabled={!newStage.trim() || draft.length >= 8}>Add stage</Button>
        </form>
        <div className="mt-2 flex flex-wrap items-center gap-3"><Button onClick={() => setStageErr(p.onStages(draft))}>Save stages</Button>
          <p role={stageErr ? "alert" : "status"} className="text-xs text-danger">{stageErr}</p></div>
        <p className="mt-2 text-xs text-muted-foreground">Removing a bay moves its strips to the first one.</p>
      </section>

      <section aria-labelledby="clock-h" className="console-bar rounded-xl p-4">
        <h2 id="clock-h" className="font-display text-2xl font-bold uppercase leading-none">Reply clocks</h2>
        <p className="mt-1 text-sm text-console-mute">Hours to reply, by urgency, from when a message arrived.</p>
        <div className="mt-4 space-y-4">
          {(["high", "medium", "low"] as const).map((k) => (
            <div key={k}>
              <div className="flex items-center gap-3">
                <label htmlFor={`sla-${k}`} className="font-display flex-1 text-lg font-semibold uppercase">{k} urgency<span className="sr-only"> (hours)</span></label>
                <span className="font-mono text-xs text-console-mute">{hours(Number(sla[k]))}</span>
                <input id={`sla-${k}`} inputMode="numeric" value={sla[k]} onChange={(e) => setSla({ ...sla, [k]: e.target.value })} className="num min-h-11 w-20 rounded-lg border border-[var(--console-line)] bg-transparent px-2 text-right text-2xl font-bold" />
                <span aria-hidden className="font-mono text-xs text-console-mute">h</span>
              </div>
              <div aria-hidden className="mt-1.5 h-2 bg-white/10"><div className="h-full transition-[width] duration-200" style={{ width: `${Math.min(100, ((Number(sla[k]) || 0) / longest) * 100)}%`, background: { high: "#ff8f4d", medium: "#ffc14a", low: "#7ea0ff" }[k] }} /></div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2"><Button onClick={saveSla} className="!bg-[#ffc14a] !text-[#0d1b27]">Save SLA</Button><Button variant="ghost" className="border border-[var(--console-line)] hover:!bg-white/10" onClick={p.onRecalc} disabled={!p.items.length}>Recalculate open items</Button>
          <p role={slaErr ? "alert" : "status"} className="text-xs text-[#ff958d]">{slaErr}</p></div>
        <p className="mt-2 text-xs text-console-mute">Saved times apply to new strips. Recalculate to apply them to open ones.</p>
      </section>
    </div>
  );
}
