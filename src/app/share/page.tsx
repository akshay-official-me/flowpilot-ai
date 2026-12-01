"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/kit/icons";
import { Card } from "@/components/kit/ui";
import { decodeShare, type Snapshot } from "@/lib/share";

export default function SharePage() {
  const [s, setS] = useState<Snapshot | "bad" | null>(null);
  useEffect(() => {
    const h = location.hash.replace(/^#s=/, "");
    (h ? decodeShare(h) : Promise.reject(new Error("none"))).then(setS).catch(() => setS("bad"));
  }, []);
  return (
    <main id="main" className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8">
      <Link href="/" className="font-display flex items-center gap-2 text-lg font-semibold"><Logo width={26} height={26} aria-hidden />FlowPilot <span className="kicker">shared snapshot</span></Link>
      {s === null && <p role="status" className="text-sm text-muted-foreground">Opening…</p>}
      {s === "bad" && <Card><h1 className="font-display text-xl font-semibold">This link does not hold a snapshot</h1><p className="mt-1 text-sm text-muted-foreground">It may be cut off or from another app. Ask for a new share link.</p></Card>}
      {s && s !== "bad" && (
        <Card className="space-y-4">
          <div><h1 className="font-display text-2xl font-semibold">{s.analysis.fields.name ?? "Message"}</h1><p className="text-sm text-muted-foreground">{s.analysis.category.replace("_", " ")} · priority score {s.score} · {s.analysis.signals.urgency} urgency · read-only snapshot</p></div>
          <p className="text-sm">{s.analysis.summary}</p>
          <section aria-label="Original message"><h2 className="kicker mb-1">Original message</h2><p className="whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{s.lead.text}</p></section>
          <section aria-label="Drafted reply"><h2 className="kicker mb-1">Drafted reply (not yet approved)</h2><p className="whitespace-pre-wrap rounded-lg border border-border p-3 text-sm">{s.analysis.reply || "No draft yet."}</p></section>
          <p className="text-xs text-muted-foreground">This page decodes the link in your browser. Nothing is stored on a server.</p>
        </Card>
      )}
    </main>
  );
}
