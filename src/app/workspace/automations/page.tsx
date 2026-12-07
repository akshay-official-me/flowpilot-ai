"use client";
import { AutomationView } from "@/components/automation-view";
import { PageHeader } from "@/components/kit/ui2";
import { useWorkspace } from "@/lib/workspace";

export default function RulesPage() {
  const w = useWorkspace();
  const { b, stages } = w;
  return (
    <div>
      <PageHeader title="Rules" sub="Standing orders, the route and the reply clocks. Rules move, tag and assign strips; none of them can approve a reply." />
      <AutomationView key={stages.map((s) => s.id + s.label).join("|")} stages={stages} rules={b.rules} sla={b.sla} items={w.items} onStages={w.saveStages} onRules={w.saveRules} onSla={w.setSla} onRecalc={w.recalc} onRunRules={w.runRules} />
    </div>
  );
}
