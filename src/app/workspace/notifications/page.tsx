"use client";
import Link from "next/link";
import { useState } from "react";
import { noticeTitle } from "@/components/app/nav";
import { pendingItems } from "@/lib/pipeline";
import { useWorkspace } from "@/lib/workspace";
import { Button } from "@/components/kit/ui";
import { Empty, PageHeader, Skeleton, ago } from "@/components/kit/ui2";
import { NTrash } from "@/components/kit/nav-icons";
import { update, useWS } from "@/lib/ws";
import { cn } from "@/lib/cn";

export default function NotificationsPage() {
  const ws = useWS();
  const [only, setOnly] = useState(false);
  const waiting = pendingItems(useWorkspace().items).length;
  if (!ws) return <Skeleton className="h-64" />;
  const list = ws.notices.filter((n) => !only || !n.read);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Notifications" sub="Events worth your attention: overdue items, failed deliveries, pending invites." actions={<>
        <Button variant={only ? "primary" : "outline"} aria-pressed={only} onClick={() => setOnly(!only)}>Unread only</Button>
        <Button variant="outline" onClick={() => update((w) => ({ ...w, notices: w.notices.map((n) => ({ ...n, read: true })) }))}>Mark all read</Button></>} />
      {list.length === 0 ? <Empty title={only ? "No unread notifications" : "You are all caught up"} body="New alerts appear here, for example when a webhook delivery fails." /> : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">{list.map((n) => (
          <li key={n.id} className="flex items-start gap-3 px-4 py-3">
            <span aria-hidden className={cn("mt-2 size-2.5 shrink-0 rounded-full", n.read ? "border border-foreground/30" : "bg-primary")} />
            <div className="min-w-0 flex-1"><p className="text-sm font-medium">{!n.read && <span className="sr-only">Unread: </span>}{noticeTitle(n.title, waiting)}</p><p className="text-sm text-muted-foreground">{n.body}</p><p className="mt-1 text-xs text-muted-foreground">{ago(n.t)}{n.href && <> · <Link href={n.href} onClick={() => update((w) => ({ ...w, notices: w.notices.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }))} className="font-medium text-primary underline">Open</Link></>}</p></div>
            <Button variant="ghost" aria-label={`Dismiss: ${noticeTitle(n.title, waiting)}`} onClick={() => update((w) => ({ ...w, notices: w.notices.filter((x) => x.id !== n.id) }))}><NTrash /></Button>
          </li>))}</ul>)}
    </div>
  );
}
