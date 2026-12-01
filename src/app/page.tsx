import { SiteShell } from "@/components/kit/site-shell";
import { FlowPilot } from "@/components/flowpilot";

export default function Home() {
  return (
    <SiteShell name="FlowPilot AI" tagline="Inbox triage agent" repo="https://github.com/akshay-official-me/flowpilot-ai">
      <FlowPilot />
    </SiteShell>
  );
}
