"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CAT_LABEL } from "@/components/bay/cat";
import { ItemDetail } from "@/components/app/item-detail";
import { useToast } from "@/components/app/toast";
import { Empty, PageHeader } from "@/components/kit/ui2";
import { useWorkspace } from "@/lib/workspace";
import { encodeShare } from "@/lib/share";

function Inner() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { items, b } = useWorkspace();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const it = items.find((i) => i.lead.id === id);
  if (!it) return <Empty title="That item is gone" body="It may have been deleted, or the link is from another browser." action={<Link className="inline-flex min-h-11 items-center underline" href="/workspace/">Back to the bay</Link>} />;
  const share = async () => {
    setBusy(true);
    try { const url = `${location.origin}/share/#s=${await encodeShare(it)}`; await navigator.clipboard.writeText(url); toast("Share link copied. It holds a read-only snapshot in the link itself, not on a server."); }
    catch { toast("Could not copy the link.", { tone: "error" }); }
    setBusy(false);
  };
  void b;
  return (
    <div className="space-y-2">
      <PageHeader compact title="Strip record" sub={`${CAT_LABEL[it.analysis.category] ?? it.analysis.category} · from the ${it.lead.source === "support" ? "support inbox" : "enquiry form"}`} actions={<><button type="button" disabled={busy} onClick={() => void share()} className="min-h-11 rounded-lg border border-foreground/25 bg-card px-3 text-sm font-medium hover:bg-muted">Copy share link</button><button type="button" onClick={() => window.print()} className="min-h-11 rounded-lg border border-foreground/25 bg-card px-3 text-sm font-medium hover:bg-muted">Print / save PDF</button></>} />
      <ItemDetail id={id} onClose={() => router.push("/workspace/")} />
    </div>
  );
}
export default function Page() { return <Suspense fallback={null}><Inner /></Suspense>; }
