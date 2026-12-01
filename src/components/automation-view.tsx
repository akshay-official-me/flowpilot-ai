"use client";
import { useState } from "react";
import { Button, Card, field } from "@/components/kit/ui";
import type { StageDef } from "@/lib/flow";
import { describeRule, OPS_FOR, OP_LABEL, RULE_FIELDS, updateRule, validateRule, type Rule, type RuleField, type Sla, type StageDraft } from "@/lib/pipeline";

const ENUM: Partial<Record<RuleField, string[]>> = { category: ["sales_lead", "support_request", "partnership", "spam", "other"], urgency: ["low", "medium", "high"], sentiment: ["negative", "neutral", "positive"] };
type Props = {
  stages: StageDef[]; rules: Rule[]; sla: Sla; itemCount: number;
  onStages: (d: StageDraft[]) => string | null; onRules: (r: Rule[]) => void; onSla: (s: Sla) => void; onRecalc: () => void; onRunRules: () => void;
};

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
  const saveStages = () => setStageErr(p.onStages(draft));
  const addRule = () => {
    const r = { ...nr, id: editing ?? `r${Date.now().toString(36)}`, target: nr.action === "stage" && !nr.target ? p.stages[0].id : nr.target };
    const e = validateRule(r, p.stages);
    setRuleErr(e);
    if (e) return;
    p.onRules(editing ? updateRule(p.rules, editing, r) : [...p.rules, r]);
    setNr(blank()); setEditing(null);
  };
  const startEdit = (r: Rule) => { setNr({ ...r }); setEditing(r.id); setRuleErr(null); setTimeout(() => document.getElementById("r-name")?.focus(), 0); };
  const cancelEdit = () => { setNr(blank()); setEditing(null); setRuleErr(null);
  };
  const setField = (f: RuleField) => setNr({ ...nr, field: f, op: OPS_FOR[f][0], value: ENUM[f]?.[0] ?? "" });
  const saveSla = () => {
    const v = { high: Number(sla.high), medium: Number(sla.medium), low: Number(sla.low) };
    if (![v.high, v.medium, v.low].every((x) => Number.isFinite(x) && x > 0 && x <= 24 * 90)) return setSlaErr("Enter hours between 1 and 2160.");
    setSlaErr(null); p.onSla(v);
  };
  const enumOpts = ENUM[nr.field];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Pipeline stages</h2>
        <p className="text-xs text-muted-foreground">2–8 stages. The last stage is the “done” stage: items there are never overdue. Removing a stage moves its items to the first stage.</p>
        <ol className="space-y-2">
          {draft.map((s, i) => (
            <li key={s.id ?? `new-${i}`} className="flex items-center gap-1">
              <label htmlFor={`stage-${i}`} className="sr-only">Stage {i + 1} name</label>
              <input id={`stage-${i}`} value={s.label} maxLength={24} onChange={(e) => { setDraft(draft.map((d, k) => (k === i ? { ...d, label: e.target.value } : d))); }} className={field} />
              <Button variant="ghost" className="min-w-11 px-2" aria-label={`Move ${s.label || "stage"} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</Button>
              <Button variant="ghost" className="min-w-11 px-2" aria-label={`Move ${s.label || "stage"} down`} disabled={i === draft.length - 1} onClick={() => move(i, 1)}>↓</Button>
              <Button variant="ghost" className="min-w-11 px-2" aria-label={`Remove stage ${s.label || i + 1}`} disabled={draft.length <= 2} onClick={() => { setDraft(draft.filter((_, k) => k !== i)); }}>✕</Button>
            </li>
          ))}
        </ol>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newStage.trim() && draft.length < 8) { setDraft([...draft, { id: null, label: newStage.trim() }]); setNewStage(""); } }}>
          <label htmlFor="new-stage" className="sr-only">New stage name</label>
          <input id="new-stage" value={newStage} maxLength={24} onChange={(e) => setNewStage(e.target.value)} placeholder="New stage name" className={field} />
          <Button type="submit" variant="outline" disabled={!newStage.trim() || draft.length >= 8}>Add stage</Button>
        </form>
        <div className="flex flex-wrap items-center gap-3"><Button onClick={saveStages}>Save stages</Button>
          <p role={stageErr ? "alert" : "status"} className="text-xs text-red-700 dark:text-red-300">{stageErr}</p></div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">SLA timers</h2>
        <p className="text-xs text-muted-foreground">Hours until an item is due, by urgency, counted from when it arrived. Applies to new items; recalculate to apply to open ones.</p>
        <div className="grid grid-cols-3 gap-2">
          {(["high", "medium", "low"] as const).map((k) => (
            <div key={k}><label htmlFor={`sla-${k}`} className="text-xs capitalize text-muted-foreground">{k} urgency (h)</label>
              <input id={`sla-${k}`} inputMode="numeric" value={sla[k]} onChange={(e) => setSla({ ...sla, [k]: e.target.value })} className={field} /></div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2"><Button onClick={saveSla}>Save SLA</Button><Button variant="outline" onClick={p.onRecalc} disabled={!p.itemCount}>Recalculate open items</Button>
          <p role={slaErr ? "alert" : "status"} className="text-xs text-red-700 dark:text-red-300">{slaErr}</p></div>
      </Card>

      <Card className="space-y-3 lg:col-span-2">
        <h2 className="text-sm font-semibold">Automation rules</h2>
        <p className="text-xs text-muted-foreground">Rules run in order on every new item (pasted, imported or loaded). They move cards, add tags or assign an owner, and each action is written to the item&apos;s activity log. Rules run locally in your browser.</p>
        <ul className="space-y-2">
          {p.rules.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2 text-sm">
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={r.enabled} onChange={(e) => p.onRules(p.rules.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)))} aria-label={`Enable rule ${r.name}`} /></label>
              <span className="min-w-0 flex-1"><strong>{r.name}</strong><br /><span className="text-xs text-muted-foreground">{describeRule({ ...r, target: r.action === "stage" ? p.stages.find((s) => s.id === r.target)?.label ?? r.target : r.target })}</span></span>
              <Button variant="ghost" aria-label={`Edit rule ${r.name}`} onClick={() => startEdit(r)}>Edit</Button>
              <Button variant="ghost" aria-label={`Delete rule ${r.name}`} onClick={() => { if (editing === r.id) cancelEdit(); p.onRules(p.rules.filter((x) => x.id !== r.id)); }}>Delete</Button>
            </li>
          ))}
          {!p.rules.length && <li className="text-sm text-muted-foreground">No rules yet.</li>}
        </ul>
        <fieldset className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-6">
          <legend className="px-1 text-xs font-semibold">{editing ? `Editing “${p.rules.find((x) => x.id === editing)?.name ?? "rule"}” (changes keep its position and on/off state)` : "Add a rule"}</legend>
          <div><label htmlFor="r-name" className="sr-only">Rule name</label><input id="r-name" value={nr.name} onChange={(e) => setNr({ ...nr, name: e.target.value })} placeholder="Rule name" maxLength={60} className={field} /></div>
          <div><label htmlFor="r-field" className="sr-only">If field</label><select id="r-field" value={nr.field} onChange={(e) => setField(e.target.value as RuleField)} className={field}>{(Object.keys(RULE_FIELDS) as RuleField[]).map((k) => <option key={k} value={k}>If {RULE_FIELDS[k].toLowerCase()}</option>)}</select></div>
          <div><label htmlFor="r-op" className="sr-only">Comparison</label><select id="r-op" value={nr.op} onChange={(e) => setNr({ ...nr, op: e.target.value as Rule["op"] })} className={field}>{OPS_FOR[nr.field].map((o) => <option key={o} value={o}>{OP_LABEL[o]}</option>)}</select></div>
          <div><label htmlFor="r-value" className="sr-only">Value</label>
            {enumOpts ? <select id="r-value" value={nr.value} onChange={(e) => setNr({ ...nr, value: e.target.value })} className={field}>{enumOpts.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}</select>
              : <input id="r-value" value={nr.value} onChange={(e) => setNr({ ...nr, value: e.target.value })} placeholder={nr.field === "text" ? "word or phrase" : "number"} className={field} />}</div>
          <div><label htmlFor="r-act" className="sr-only">Then</label><select id="r-act" value={nr.action} onChange={(e) => setNr({ ...nr, action: e.target.value as Rule["action"], target: e.target.value === "stage" ? p.stages[0].id : "" })} className={field}><option value="tag">then add tag</option><option value="stage">then move to stage</option><option value="assign">then assign to</option></select></div>
          <div><label htmlFor="r-target" className="sr-only">Target</label>
            {nr.action === "stage" ? <select id="r-target" value={nr.target || p.stages[0].id} onChange={(e) => setNr({ ...nr, target: e.target.value })} className={field}>{p.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
              : <input id="r-target" value={nr.target} onChange={(e) => setNr({ ...nr, target: e.target.value })} placeholder={nr.action === "tag" ? "tag name" : "person or team"} maxLength={40} className={field} />}</div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6"><Button onClick={addRule}>{editing ? "Save changes" : "Add rule"}</Button>{editing && <Button variant="outline" onClick={cancelEdit}>Cancel edit</Button>}
            <Button variant="outline" onClick={p.onRunRules} disabled={!p.itemCount || !p.rules.length}>Run rules on all items now</Button>
            <p role={ruleErr ? "alert" : "status"} className="text-xs text-red-700 dark:text-red-300">{ruleErr}</p></div>
        </fieldset>
        <p className="text-xs text-muted-foreground">“Run rules on all items now” re-applies every enabled rule, which can move cards you placed by hand.</p>
      </Card>
    </div>
  );
}
