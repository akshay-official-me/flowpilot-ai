"use client";
import { useRef, useState } from "react";
import { Button, Card, field } from "@/components/kit/ui";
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

  const addPasted = () => {
    try {
      const r = parseInbox(text);
      if (!r.messages.length) return p.onError("No message text found.");
      p.onImport(r.messages, source);
      if (r.skipped) p.onNote(`First ${r.messages.length} of ${r.messages.length + r.skipped} messages imported (limit ${r.messages.length}).`);
      else if (r.messages.length > 1 || r.format !== "text") p.onNote(`Detected ${r.format.toUpperCase()}: ${r.messages.length} message(s).`);
      setText("");
    } catch (e) { p.onError((e as Error).message); }
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) return p.onError("File is larger than 5 MB.");
    try {
      const r = parseInbox(await f.text(), f.name);
      if (!r.messages.length) return p.onError(`No messages found in ${f.name}.`);
      p.onImport(r.messages, source);
      p.onNote(r.skipped ? `First ${r.messages.length} of ${r.messages.length + r.skipped} messages imported from ${f.name} (limit ${r.messages.length}).` : `Imported ${r.messages.length} message(s) from ${f.name} (${r.format.toUpperCase()}).`);
    } catch (e) { p.onError((e as Error).message); }
    if (fileRef.current) fileRef.current.value = "";
  };
  const d = DATASETS.find((x) => x.id === ds)!;
  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-sm font-semibold">Add messages</h2>
      <Button variant="outline" className="w-full" onClick={p.onSamples} disabled={p.busy || p.sampleCount === 0}>Load sample inbox (6 fictional messages)</Button>
      <div className="space-y-2 rounded-lg border border-border p-2">
        <label htmlFor="ds" className="text-xs text-muted-foreground">Sample dataset gallery</label>
        <select id="ds" value={ds} onChange={(e) => setDs(e.target.value)} className={field}>
          {DATASETS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">{d.blurb} Adds its own stages and rules when the board is empty.</p>
        <Button variant="outline" className="w-full" onClick={() => p.onDataset(ds)} disabled={p.busy}>Load {d.name.toLowerCase()}</Button>
      </div>
      <label htmlFor="src" className="sr-only">Message type</label>
      <select id="src" value={source} onChange={(e) => setSource(e.target.value as Lead["source"])} className={field}>
        <option value="lead">Sales lead / enquiry</option>
        <option value="support">Support email</option>
      </select>
      <label htmlFor="txt" className="sr-only">Message text</label>
      <textarea id="txt" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste an email or enquiry. Several messages: separate with a line of ---, or paste CSV / .eml / .mbox text." className={field} />
      <Button className="w-full" onClick={addPasted} disabled={p.busy || !text.trim()}>{p.busy ? "Analyzing…" : "Analyze message"}</Button>
      <div>
        <label htmlFor="file" className="text-xs text-muted-foreground">Or import a file (.csv, .eml, .mbox, .txt; max 5 MB, processed in your browser)</label>
        <input id="file" ref={fileRef} type="file" accept=".csv,.eml,.mbox,.txt,text/*" onChange={(e) => void onFile(e.target.files?.[0])} className={`${field} mt-1 file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2 file:py-1`} />
      </div>
      {p.demo && <p className="text-xs text-muted-foreground">Demo mode: the {SAMPLE_LEADS.length} samples use recorded results; everything else uses a simple keyword heuristic (labelled on each card). Switch to your own key for real AI analysis.</p>}
      {p.byokNoKey && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">Enter an API key above to enable AI analysis.</p>}
    </Card>
  );
}
