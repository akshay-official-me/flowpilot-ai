"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/kit/icons";
import { Button } from "@/components/kit/ui";
import { signIn } from "@/lib/ws";

export default function Login() {
  const router = useRouter();
  const go = (name?: string, email?: string) => { signIn(name, email); router.push("/workspace/"); };
  return (
    <main id="main" className="mx-auto grid w-full max-w-md flex-1 content-center gap-6 px-5 py-12">
      <Link href="/" className="flex items-center gap-2 font-semibold"><Logo width={28} height={28} aria-hidden />FlowPilot</Link>
      <div><h1 className="font-display text-3xl font-semibold">Sign in</h1><p className="mt-1 text-sm text-muted-foreground">This is a demo: there are no real accounts, passwords or emails. One click opens a sample workspace stored only in this browser.</p></div>
      <Button className="w-full" onClick={() => go()}>Continue as Maya Okafor (demo)</Button>
      <Button className="w-full" variant="outline" onClick={() => go("Tomasz Wieczorek", "tomasz@northgate.example")}>Continue as Tomás Ruiz, viewer (demo)</Button>
      <p className="text-xs text-muted-foreground">Maya is the workspace owner of Northgate Studio, a fictional company. <Link className="underline" href="/">Back to the overview</Link></p>
    </main>
  );
}
