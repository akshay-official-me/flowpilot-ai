"use client";
import { useRef, useState } from "react";
import { Button, Card } from "@/components/kit/ui";
import { heuristicAnalyze } from "@/lib/demo";
import { analyzeWithAI } from "@/lib/flow";
import { LABELLED, runEval, scoreEval, type EvalReport } from "@/lib/evals";
import type { LLMConfig } from "@/lib/llm";

const P = (a: number | null) => (a == null ? "n/a" : `${Math.round(a * 100)}%`);
/** Runs the pipeline over the labelled set. No key: the keyword heuristic. With a key: your own model, one call per case. */
export function EvalsView({ config }: { config: LLMConfig | null }) {
  const [running, setRunning] = useState(false);
  const [prog, setProg] = useState<[number, number]>([0, 0]);
  const [rep, setRep] = useState<{ report: EvalReport; engine: string; at: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const engine = config ? "your AI model" : "keyword heuristic (demo mode)";
  const go = async () => {
    setRunning(true); setError(null); setProg([0, LABELLED.length]);
    const c = new AbortController(); ctl.current = c;
    try {
      const res = await runEval((l) => (config ? analyzeWithAI(config, l, c.signal) : heuristicAnalyze(l)), { signal: c.signal, onProgress: (d, t) => setProg([d, t]) });
      setRep({ report: scoreEval(res), engine, at: Date.now() });
    } catch (e) { if ((e as Error).name !== "AbortError") setError((e as Error).message); else setError("Eval cancelled."); }
    setRunning(false);
  };
  const r = rep?.report;
  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Eval panel</h2>
        <p className="text-xs text-muted-foreground">Runs the classify and extract steps over {LABELLED.length} hand-labelled, fictional messages and compares each answer with the label. In demo mode this tests the keyword heuristic, not the pre-recorded sample answers (those would score 100% by construction). With your own key it makes {LABELLED.length} calls to your model, billed by your provider.</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void go()} disabled={running} className="!shrink !whitespace-normal">{running ? `Running ${prog[0]}/${prog[1]}…` : config ? "Run eval with your model" : "Run eval"}</Button>
          {running && <Button variant="outline" onClick={() => ctl.current?.abort()}>Cancel</Button>}
        </div>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <p role="status" className="sr-only">{running ? `Eval ${prog[0]} of ${prog[1]}` : ""}</p>
      </Card>
      {!r && !running && !error && <Card className="text-sm text-muted-foreground" data-testid="eval-empty">No results yet. Run the eval to see accuracy per category.</Card>}
      {r && (
        <>
          <Card className="space-y-3" data-testid="eval-results">
            <h3 className="text-sm font-semibold">Accuracy per category · {rep!.engine}</h3>
            <p className="text-2xl font-bold" data-testid="eval-overall">{P(r.overall.accuracy)} <span className="text-sm font-normal text-muted-foreground">overall category accuracy ({r.overall.correct}/{r.overall.total}){r.errors ? `, ${r.errors} failed` : ""}</span></p>
            <table className="w-full text-left text-sm"><caption className="sr-only">Accuracy per true category</caption>
              <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-1">Category</th><th scope="col">Correct</th><th scope="col">Accuracy</th></tr></thead>
              <tbody>{r.perCategory.map((c) => (
                <tr key={c.category} className="border-t border-border"><th scope="row" className="py-1.5 font-normal capitalize">{c.category.replace("_", " ")}</th><td>{c.correct}/{c.total}</td>
                  <td><span className="inline-flex items-center gap-2"><span aria-hidden className="inline-block h-2 w-24 overflow-hidden rounded bg-muted"><span className="block h-full bg-primary" style={{ width: `${Math.round((c.accuracy ?? 0) * 100)}%` }} /></span>{P(c.accuracy)}</span></td></tr>
              ))}</tbody></table>
            <h3 className="text-sm font-semibold">Other fields</h3>
            <table className="w-full text-left text-sm"><caption className="sr-only">Accuracy per extracted field</caption>
              <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-1">Field</th><th scope="col">Correct</th><th scope="col">Accuracy</th></tr></thead>
              <tbody>{r.fields.map((f) => <tr key={f.field} className="border-t border-border"><th scope="row" className="py-1.5 font-normal">{f.field.replace("_usd", "").replace("_", " ")}</th><td>{f.correct}/{f.total}</td><td>{P(f.accuracy)}</td></tr>)}</tbody></table>
          </Card>
          <Card>
            <details><summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium">Misses ({r.misses.length})</summary>
              <ul className="mt-2 space-y-2 text-xs">{r.misses.map((m, k) => <li key={k} className="rounded-lg border border-border p-2"><strong>{m.field}</strong>: expected “{m.expected}”, got “{m.got}”<br /><span className="text-muted-foreground">{m.text.replace(/\s+/g, " ").slice(0, 110)}…</span></li>)}
                {!r.misses.length && <li className="text-muted-foreground">No misses.</li>}</ul></details>
          </Card>
        </>
      )}
    </div>
  );
}
