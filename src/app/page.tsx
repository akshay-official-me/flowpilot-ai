import { SiteShell } from "@/components/kit/site-shell";
import { AIModePanel } from "@/components/kit/ai-mode-panel";

export default function Home() {
  return (
    <SiteShell name="Template" tagline="Shared starter" repo="https://github.com/akshay-official-me">
      <h1 className="text-3xl font-bold tracking-tight">Replace me</h1>
      <div className="mt-6 max-w-md"><AIModePanel /></div>
    </SiteShell>
  );
}
