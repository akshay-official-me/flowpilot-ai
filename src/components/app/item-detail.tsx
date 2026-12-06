"use client";
import { Detail } from "@/components/detail";
import { addTag, assign, draftChanged, logActivity as itemLog, removeTag, sendBack, setDue } from "@/lib/pipeline";
import { useCanEdit } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

/** The existing item detail + trace, wired to the workspace store. Used in the bay drawer and on the full item page. */
export function ItemDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const w = useWorkspace();
  const { b, stages, ai } = w;
  const can = useCanEdit();
  const item = w.items.find((i) => i.lead.id === id);
  if (!item) return null;
  const m = (fn: Parameters<typeof b.mutate>[1]) => { if (can) b.mutate([id], fn); };
  return (
    <Detail key={id} readOnly={!can} item={item} stages={stages} now={b.now} aiOn={!!ai.config} busyReply={w.busyReply === id} onStop={w.stopReply} onClose={onClose}
      onApprove={() => { if (can) w.approve(id); }} onReject={(why) => { if (can) w.reject(id, why); }} onReopen={() => { m((i, t) => sendBack(i, w.b.rules, w.b.stages, t)); w.ok("Back in the clearance queue."); }}
      onMove={(s) => { if (can) w.move([id], s); }} onGenerate={(t) => { if (can) void w.generate(id, t); }}
      onReply={(r) => m((i, t) => draftChanged({ ...i, analysis: { ...i.analysis, reply: r } }, t))}
      onCopied={() => m((i, t) => itemLog(i, t, "Reply copied to clipboard"))}
      onDue={(d) => m((i, t) => setDue(i, d, t))} onAssign={(a) => m((i, t) => assign(i, a, t))}
      onAddTag={(t) => m((i, tm) => addTag(i, t, tm))} onRemoveTag={(t) => m((i, tm) => removeTag(i, t, tm))} />
  );
}
