import { SiteShell } from "@/components/kit/site-shell";
import { FlowPilot } from "@/components/flowpilot";

export default function Home() {
  return (
    <SiteShell name="FlowPilot AI" tagline="AI workflow automation for small businesses" repo="https://github.com/akshay-official-me/flowpilot-ai">
      <FlowPilot />
    </SiteShell>
  );
}
