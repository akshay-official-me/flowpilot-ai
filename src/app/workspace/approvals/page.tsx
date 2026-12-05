"use client";
import { useRouter } from "next/navigation";
import { ApprovalsView } from "@/components/approvals-view";
import { PageHeader } from "@/components/kit/ui2";
import { reopenItem } from "@/lib/pipeline";
import { useWorkspace } from "@/lib/workspace";

export default function ApprovalsPage() {
  const w = useWorkspace();
  const router = useRouter();
  return (
    <div className="space-y-5">
      <PageHeader title="Approvals" sub={w.b && w.ai.config ? "Drafted replies wait here. Only approved items can be exported or sent." : "Drafted replies wait here. Only approved items can be exported or sent. Demo mode uses rule-based drafts."} />
      <ApprovalsView items={w.items} onApprove={w.approve} onReject={w.reject}
        onLoad={() => void w.loadSamples()}
        onReopen={(id) => { w.b.mutate([id], (i, t) => reopenItem(i, t)); w.ok("Moved back to pending."); }}
        onOpen={(id) => router.push(`/workspace/inbox/item/?id=${encodeURIComponent(id)}`)} />
    </div>
  );
}
