"use client";
import { AutomationView } from "@/components/automation-view";
import { PageHeader } from "@/components/kit/ui2";
import { useWorkspace } from "@/lib/workspace";

export default function AutomationsPage() {
  const w = useWorkspace();
  const { b, stages } = w;
  return (
    <div className="space-y-5">
      <PageHeader title="Automations" sub="Stages, rules and SLA timers. Rules move, tag and assign items; none of them can approve a reply." />
      <AutomationView key={stages.map((s) => s.id + s.label).join("|")} stages={stages} rules={b.rules} sla={b.sla} itemCount={w.items.length} onStages={w.saveStages} onRules={w.saveRules} onSla={w.setSla} onRecalc={w.recalc} onRunRules={w.runRules} />
    </div>
  );
}
