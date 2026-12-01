"use client";
import { Button, Card, field } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import { WEBHOOK_FORMATS, webhookPayload, type Item, type WebhookFormat } from "@/lib/flow";
import { EXPORTS, type ExportFormat } from "@/lib/exporters";
import type { Delivery } from "@/lib/store";

type Props = {
  scope: Item[]; scopeLabel: string; held: number; hook: string; setHook: (s: string) => void; fmt: WebhookFormat; setFmt: (f: WebhookFormat) => void;
  deliveries: Delivery[]; sending: boolean; onExport: (f: ExportFormat) => void; onSend: () => void; onRetry: (id: string) => void; onClearLog: () => void;
};
const ORDER: ExportFormat[] = ["csv", "json", "notion", "airtable"];

export function IntegrationsView(p: Props) {
  const preview = p.scope.length ? JSON.stringify(webhookPayload(p.scope.slice(0, 2), p.fmt), null, 2) : "";
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Export</h2>
        {p.held > 0 && <p role="status" data-testid="held-note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs">{p.held} item(s) are held back: only human-approved items can be exported or sent. Approve them in the Approvals tab.</p>}
        <p className="text-xs text-muted-foreground">Exporting {p.scopeLabel}. Select cards on the board to export only those.</p>
        <div className="grid gap-2">
          {ORDER.map((k) => <Button key={k} variant="outline" onClick={() => p.onExport(k)} disabled={!p.scope.length}>{EXPORTS[k].label}</Button>)}
        </div>
        <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
          <li>Notion: create a database via <em>Import → CSV</em>; Tags becomes multi-select, Due becomes a date.</li>
          <li>Airtable JSON is an array of “create records” request bodies (10 records each, typecast on) for the REST API; or import the Notion CSV into Airtable too.</li>
          <li>CSV cells that start with = + - @ are neutralised against spreadsheet formula injection.</li>
        </ul>
      </Card>
      <Card className="space-y-2">
        <h2 className="text-sm font-semibold">Webhook</h2>
        <label htmlFor="hook" className="text-xs text-muted-foreground">Webhook URL (Slack, Discord, Teams, Zapier, n8n)</label>
        <input id="hook" type="url" value={p.hook} onChange={(e) => p.setHook(e.target.value)} placeholder="https://hooks.slack.com/services/…" className={field} autoComplete="off" />
        <label htmlFor="fmt" className="sr-only">Payload format</label>
        <select id="fmt" value={p.fmt} onChange={(e) => p.setFmt(e.target.value as WebhookFormat)} className={field}>
          {(Object.keys(WEBHOOK_FORMATS) as WebhookFormat[]).map((k) => <option key={k} value={k}>{WEBHOOK_FORMATS[k].label}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">Sends {p.scopeLabel}. The URL is never saved; only the host name appears in the log below. Failed sends retry twice with backoff.</p>
        <Button className="w-full" onClick={p.onSend} disabled={!p.scope.length || !p.hook.trim() || p.sending}>{p.sending ? "Sending…" : "Send to webhook"}</Button>
        {preview && <details className="text-xs"><summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary">Preview payload (first 2 items)</summary><pre tabIndex={0} aria-label="Payload preview" className="max-h-56 overflow-auto rounded-lg bg-muted p-2">{preview}</pre></details>}
      </Card>
      <Card className="lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Delivery log</h2>
          {p.deliveries.length > 0 && <Button variant="ghost" onClick={p.onClearLog}>Clear log</Button>}</div>
        {!p.deliveries.length ? <p className="mt-2 text-sm text-muted-foreground">No deliveries yet.</p> : (
          <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Delivery log, scrollable">
            <table className="w-full min-w-[34rem] text-left text-sm"><caption className="sr-only">Webhook delivery log</caption>
              <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-1 pr-3">Time</th><th scope="col" className="pr-3">Destination</th><th scope="col" className="pr-3">Format</th><th scope="col" className="pr-3">Items</th><th scope="col" className="pr-3">Status</th><th scope="col" className="pr-3">Attempts</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
              <tbody>{p.deliveries.map((d) => (
                <tr key={d.id} className="border-t border-border">
                  <td className="py-1 pr-3 tabular-nums">{new Date(d.at).toLocaleTimeString("en-GB")}</td><td className="pr-3">{d.host}</td><td className="pr-3">{d.format}</td><td className="pr-3">{d.itemIds.length}</td>
                  <td className={cn("pr-3 font-medium", d.status === "failed" ? "text-red-700 dark:text-red-300" : "text-emerald-700 dark:text-emerald-300")}>{d.status === "sent" ? "Sent ✓" : "Failed ✗"}{d.error && <span className="block text-xs font-normal">{d.error}</span>}</td>
                  <td className="pr-3 tabular-nums">{d.attempts}</td>
                  <td><Button variant="outline" onClick={() => p.onRetry(d.id)} disabled={p.sending} aria-label={`Retry delivery to ${d.host} at ${new Date(d.at).toLocaleTimeString("en-GB")}`}>Retry</Button></td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Slack, Teams and generic hooks are sent as <code>text/plain</code> in no-cors mode (works from a static page), so the browser cannot read the response: “Sent” means dispatched. Discord is sent as JSON and the real HTTP status is checked. Retry uses the URL typed above and must match the same host.</p>
      </Card>
    </div>
  );
}
