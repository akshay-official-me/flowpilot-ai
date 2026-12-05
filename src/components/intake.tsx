"use client";
import { useRef, useState } from "react";
import { Button, field } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import { DATASETS } from "@/lib/datasets";
import type { Lead } from "@/lib/flow";
import { parseInbox, type Imported } from "@/lib/inbox";
import { SAMPLE_LEADS } from "@/lib/samples";

type Props = {
  busy: boolean; demo: boolean; byokNoKey: boolean; sampleCount: number;
  onSamples: () => void; onDataset: (id: string) => void; onImport: (m: Imported[], fallback: Lead["source"]) => void; onError: (m: string) => void; onNote: (m: string) => void;
};

export function Intake(p: Props) {
  const [text, setText] = useState("");
  const [source, setSource] = useState<Lead["source"]>("lead");
  const [ds, setDs] = useState(DATASETS[0].id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [problem, setProblem] = useState("");
  const fail = (m: string) => { setProblem(m); p.onError(m); };

  const addPasted = () => {
    try {
      const r = parseInbox(text);
      if (!r.messages.length) return fail("No message text found.");
      p.onImport(r.messages, source);
      if (r.skipped) p.onNote(`First ${r.messages.length} of ${r.messages.length + r.skipped} messages imported (limit ${r.messages.length}).`);
      else if (r.messages.length > 1 || r.format !== "text") p.onNote(`Detected ${r.format.toUpperCase()}: ${r.messages.length} message(s).`);
      setText("");
    } catch (e) { fail((e as Error).message); }
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) return fail("File is larger than 5 MB.");
    try {
      const r = parseInbox(await f.text(), f.name);
      if (!r.messages.length) return fail(`No messages found in ${f.name}.`);
      p.onImport(r.messages, source);
      p.onNote(r.skipped ? `First ${r.messages.length} of ${r.messages.length + r.skipped} messages imported from ${f.name} (limit ${r.messages.length}).` : `Imported ${r.messages.length} message(s) from ${f.name} (${r.format.toUpperCase()}).`);
    } catch (e) { fail((e as Error).message); }
    if (fileRef.current) fileRef.current.value = "";
  };
  const d = DATASETS.find((x) => x.id === ds)!;
  return (
    <div className="grid gap-4 p-4 md:grid-cols-[1.25fr_1fr] [&>*]:min-w-0">
      <div className="space-y-2">
        <h3 className="kicker">Paste a message</h3>
        <div className="flex flex-wrap items-center gap-2"><label htmlFor="src" className="sr-only">Message type</label>
          <select id="src" value={source} onChange={(e) => setSource(e.target.value as Lead["source"])} className={field}><option value="lead">Sales lead / enquiry</option><option value="support">Support email</option></select></div>
        <label htmlFor="txt" className="sr-only">Message text</label>
        <textarea id="txt" rows={8} value={text} onChange={(e) => { setText(e.target.value); setProblem(""); }} placeholder="Paste an email or enquiry. Several messages: separate with a line of ---, or paste CSV / .eml / .mbox text." className={field} />
        <Button className="w-full" onClick={addPasted} disabled={p.busy || !text.trim()}>{p.busy ? "Analyzing…" : "Analyze message"}</Button>
        {problem && <p role="alert" className="text-sm font-medium text-danger">{problem}</p>}
      </div>
      <div className="space-y-3">
        <h3 className="kicker">Or drop a file</h3>
        <label htmlFor="file" onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void onFile(e.dataTransfer.files[0]); }}
          className={cn("radar-grid flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed bg-bay px-3 py-5 text-center focus-within:border-primary", drag ? "border-primary" : "border-border hover:border-foreground/50")}>
          <svg aria-hidden width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 22v6h22v-6M17 4v18m0 0-6-6m6 6 6-6" /></svg>
          <span className="font-display text-lg font-semibold uppercase">Drop .csv, .eml, .mbox or .txt</span>
          <span className="text-xs text-muted-foreground">or click to browse · max 5 MB · read in your browser</span>
          <input id="file" ref={fileRef} type="file" accept=".csv,.eml,.mbox,.txt,text/*" onChange={(e) => void onFile(e.target.files?.[0])} className="sr-only" />
        </label>
        <h3 className="kicker">Or use sample data</h3>
        <Button variant="outline" className="w-full !whitespace-normal" onClick={p.onSamples} disabled={p.busy || p.sampleCount === 0}>Load sample inbox (6 fictional messages)</Button>
        <label htmlFor="ds" className="sr-only">Sample dataset gallery</label>
        <select id="ds" value={ds} onChange={(e) => setDs(e.target.value)} className={field}>{DATASETS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <p className="text-xs text-muted-foreground">{d.blurb} Adds its own bays and rules when the board is empty.</p>
        <Button variant="outline" className="w-full !whitespace-normal" onClick={() => p.onDataset(ds)} disabled={p.busy}>Load {d.name.toLowerCase()}</Button>
      </div>
      {p.demo && <p className="text-xs text-muted-foreground md:col-span-2">Demo mode: the {SAMPLE_LEADS.length} samples use recorded results; everything else uses a simple keyword heuristic (labelled on each strip). Add your own key for real AI analysis.</p>}
      {p.byokNoKey && <p role="status" className="text-xs text-warn md:col-span-2">Enter an API key in Settings to enable AI analysis.</p>}
    </div>
  );
}
