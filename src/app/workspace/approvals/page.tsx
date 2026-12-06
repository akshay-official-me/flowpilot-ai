"use client";
import { useRouter } from "next/navigation";
import { ApprovalsView } from "@/components/approvals-view";
import { PageHeader } from "@/components/kit/ui2";
import { sendBack } from "@/lib/pipeline";
import { useCanEdit } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

export default function ApprovalsPage() {
  const w = useWorkspace();
  const can = useCanEdit();
  const router = useRouter();
  return (
    <div>
      <PageHeader compact title="Clearance" sub={`Drafted replies hold here until a person clears them, soonest due first.${w.ai.config ? "" : " Demo mode uses rule-based drafts."}`} actions={!can ? <p className="text-sm text-muted-foreground">Viewer: read only</p> : undefined} />
      <ApprovalsView items={w.items} stages={w.stages} now={w.b.now} readOnly={!can} onApprove={w.approve} onReject={w.reject}
        onLoad={() => void w.loadSamples()}
        onReopen={(id) => { w.b.mutate([id], (i, t) => sendBack(i, w.b.rules, w.b.stages, t)); w.ok("Moved back to pending."); }}
        onOpen={(id) => router.push(`/workspace/inbox/item/?id=${encodeURIComponent(id)}`)} />
    </div>
  );
}
