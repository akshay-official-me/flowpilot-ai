"use client";
import { useMemo, useState } from "react";
import { Button } from "@/components/kit/ui";
import { Avatar, Empty, PageHeader, Skeleton, ago, field } from "@/components/kit/ui2";
import { NDownload } from "@/components/kit/nav-icons";
import { download } from "@/lib/download";
import { useToast } from "@/components/app/toast";
import { logActivity, useWS, type Activity } from "@/lib/ws";

const KINDS: { id: Activity["kind"] | ""; label: string }[] = [{ id: "", label: "All activity" }, { id: "item", label: "Messages" }, { id: "approval", label: "Approvals" }, { id: "rule", label: "Rules and stages" }, { id: "webhook", label: "Webhooks" }, { id: "export", label: "Exports" }, { id: "team", label: "Team" }, { id: "key", label: "API keys" }, { id: "settings", label: "Settings" }];

export default function ActivityPage() {
  const ws = useWS();
  const { toast } = useToast();
  const [kind, setKind] = useState("");
  const [text, setText] = useState("");
  const rows = useMemo(() => (ws?.activity ?? []).filter((a) => (!kind || a.kind === kind) && (!text || `${a.actor} ${a.verb} ${a.target}`.toLowerCase().includes(text.toLowerCase()))), [ws?.activity, kind, text]);
  if (!ws) return <Skeleton className="h-64" />;
  const groups = new Map<string, Activity[]>();
  for (const a of rows) { const k = new Date(a.t).toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" }); groups.set(k, [...(groups.get(k) ?? []), a]); }
  return (
    <div>
      <PageHeader title="Activity log" sub="Who did what in this workspace. Entries are written by your own actions here plus a sample team history." actions={
        <Button variant="outline" onClick={() => { download("flowpilot-audit-log.csv", ["time,actor,action,target,type", ...rows.map((a) => [new Date(a.t).toISOString(), a.actor, a.verb, a.target, a.kind].map((v) => `"${v.replace(/"/g, '""')}"`).join(","))].join("\n"), "text/csv"); logActivity("exported the audit log", `${rows.length} entries`, "export"); toast("Audit log CSV downloaded."); }}><NDownload width={16} height={16} />Export CSV</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_14rem]">
        <div><label htmlFor="a-s" className="sr-only">Search activity</label><input id="a-s" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search people, messages, actions…" className={field} /></div>
        <div><label htmlFor="a-k" className="sr-only">Type</label><select id="a-k" value={kind} onChange={(e) => setKind(e.target.value)} className={field}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select></div>
      </div>
      {rows.length === 0 ? <Empty title="No activity matches" body="Try another type or clear the search." action={<Button variant="outline" onClick={() => { setKind(""); setText(""); }}>Clear filters</Button>} /> : (
        [...groups].map(([day, list]) => (
          <section key={day} className="mb-5"><h2 className="kicker mb-2">{day}</h2>
            <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">{list.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2.5 text-sm"><Avatar name={a.actor} /><p className="min-w-0 flex-1"><strong className="font-medium">{a.actor}</strong> {a.verb} <span className="text-muted-foreground">{a.target}</span></p><time dateTime={new Date(a.t).toISOString()} className="shrink-0 text-xs text-muted-foreground">{ago(a.t)}</time></li>
            ))}</ol></section>
        ))
      )}
    </div>
  );
}
