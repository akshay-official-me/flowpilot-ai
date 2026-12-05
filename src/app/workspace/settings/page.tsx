"use client";
import { useState } from "react";
import { Button, Card } from "@/components/kit/ui";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { PageHeader, Skeleton, field } from "@/components/kit/ui2";
import { download } from "@/lib/download";
import { useToast } from "@/components/app/toast";
import { logActivity, update, wipeWorkspace, useWS, useCanEdit, type Settings } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";
import { useRouter } from "next/navigation";

function Switch({ id, label, hint, on, set }: { id: string; label: string; hint: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2"><div><label htmlFor={id} className="text-sm font-medium">{label}</label><p id={`${id}-h`} className="text-xs text-muted-foreground">{hint}</p></div>
      <button id={id} type="button" role="switch" aria-checked={on} aria-describedby={`${id}-h`} onClick={() => set(!on)} className="relative -my-1.5 inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center"><span className={`h-7 w-12 rounded-full border-2 transition-colors ${on ? "border-primary bg-primary" : "border-foreground/40 bg-muted"}`}><span className={`absolute top-1/2 size-5 -translate-y-1/2 rounded-full bg-card shadow transition-all ${on ? "left-[calc(50%+4px)]" : "left-[calc(50%-20px)]"}`} /></span></button></div>
  );
}

export default function SettingsPage() {
  const ws = useWS();
  const w = useWorkspace();
  const router = useRouter();
  const { toast } = useToast();
  const can = useCanEdit();
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState<string | null>(null);
  if (!ws) return <Skeleton className="h-64" />;
  const s = ws.settings;
  const set = <K extends keyof Settings>(k: K, v: Settings[K], label: string) => { update((x) => ({ ...x, settings: { ...x.settings, [k]: v } })); logActivity("changed setting", label, "settings"); toast("Saved."); };
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" sub="Saved automatically in this browser." />
      {!can && <p role="note" className="mb-4 rounded-lg border border-border bg-muted p-3 text-sm">Viewer: read only. Settings can only be changed by an Editor, Admin or Owner. You can still download backups.</p>}
      <fieldset disabled={!can} className="min-w-0 space-y-6 border-0 p-0">
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">Workspace</h2>
          <div><label htmlFor="ws-name" className="block text-xs font-medium text-muted-foreground">Workspace name</label>
            <div className="flex gap-2"><input id="ws-name" value={name ?? s.workspace} onChange={(e) => setName(e.target.value)} className={field} /><Button variant="outline" className="shrink-0 whitespace-nowrap" disabled={name === null || !name.trim() || name === s.workspace} onClick={() => { set("workspace", name!.trim(), "workspace name"); setName(null); }}>Save</Button></div></div>
          <p className="text-xs text-muted-foreground">Signed in as {ws.session!.name} ({ws.session!.email}), role {ws.session!.role}. Demo account.</p></Card>
        <section id="ai" className="space-y-3 scroll-mt-20"><h2 className="font-display text-lg font-semibold">AI</h2><AIModePanel />
          <Card className="divide-y divide-border !py-2">
            <div className="py-3"><label htmlFor="trust" className="text-sm font-medium">Approval policy (trust ladder)</label><p className="text-xs text-muted-foreground">Ask first: every reply waits in Clearance. Auto-approve confident: items whose weakest step in the run trace is at least 80% confident are approved by policy and logged as such. Everything else still waits.</p>
              <select id="trust" value={s.trust} onChange={(e) => set("trust", e.target.value as Settings["trust"], "approval policy")} className={field + " mt-2 !w-72 max-w-full"}><option value="ask">Ask me first (recommended)</option><option value="auto-high">Auto-approve confident items</option></select></div>
            <div className="py-3"><label htmlFor="tone" className="text-sm font-medium">Default reply tone</label>
              <select id="tone" value={s.tone} onChange={(e) => set("tone", e.target.value as Settings["tone"], "reply tone")} className={field + " mt-2 !w-48"}><option value="formal">Formal</option><option value="friendly">Friendly</option><option value="brief">Brief</option></select></div></Card></section>
        <Card className="divide-y divide-border !py-2"><h2 className="font-display py-2 text-lg font-semibold">Notifications</h2>
          <Switch id="sw-dig" label="Weekly digest" hint="Preference only: this demo sends no email." on={s.digest} set={(v) => set("digest", v, "weekly digest")} />
          <Switch id="sw-od" label="Alert me when an item is overdue" hint="Adds a notification when an open item passes its SLA." on={s.alertOverdue} set={(v) => set("alertOverdue", v, "overdue alerts")} /></Card>
      </fieldset>
      <div className="mt-6 space-y-6">
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">Data and privacy</h2>
          <p className="text-sm text-muted-foreground">Everything lives in this browser. Message text is only sent to a model if you add your own key in AI settings.</p>
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { download("flowpilot-board.json", JSON.stringify({ items: w.items, stages: w.stages, rules: w.b.rules }, null, 2), "application/json"); toast("Board backup downloaded."); }}>Download board backup</Button>
            <Button variant="outline" onClick={() => { download("flowpilot-workspace.json", JSON.stringify({ settings: ws.settings, members: ws.members, activity: ws.activity }, null, 2), "application/json"); toast("Workspace metadata downloaded."); }}>Export settings and logs</Button></div></Card>
        {can && <Card className="space-y-3 border-danger/60"><h2 className="font-display text-lg font-semibold text-danger">Delete everything</h2>
          <p className="text-sm text-muted-foreground">Removes the board, run history, team, logs and settings from this browser. It cannot be undone. Type <strong>delete</strong> to confirm.</p>
          <div className="flex flex-wrap gap-2"><label htmlFor="del" className="sr-only">Type delete to confirm</label><input id="del" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field + " !w-48"} autoComplete="off" />
            <Button variant="outline" className="text-danger" disabled={confirm.trim().toLowerCase() !== "delete"} onClick={async () => { w.b.reset(); wipeWorkspace(); toast("Everything was deleted from this browser."); router.push("/"); }}>Delete all data</Button></div></Card>}
      </div>
    </div>
  );
}
