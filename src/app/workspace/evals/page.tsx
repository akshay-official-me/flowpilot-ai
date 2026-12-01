"use client";
import { EvalsView } from "@/components/evals-view";
import { PageHeader } from "@/components/kit/ui2";
import { useWorkspace } from "@/lib/workspace";

export default function EvalsPage() {
  const { ai } = useWorkspace();
  return (
    <div className="space-y-5">
      <PageHeader title="Evals" sub="18 labelled messages checked against the pipeline, so the accuracy number is measured, not claimed." />
      <EvalsView config={ai.config} />
    </div>
  );
}
