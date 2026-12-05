"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/kit/icons";
import { Button } from "@/components/kit/ui";
import { signIn } from "@/lib/ws";

const SEATS = [
  { who: "Maya Okafor", role: "Owner", tag: "OWN", color: "var(--primary)", can: "Files messages, edits drafts, gives clearance and changes rules.", label: "Continue as Maya Okafor (demo)", args: [] as [string?, string?] },
  { who: "Tomás Ruiz", role: "Viewer", tag: "VIEW", color: "var(--c-spam)", can: "Watches the bay and reads everything. Cannot change or clear anything.", label: "Continue as Tomás Ruiz, viewer (demo)", args: ["Tomás Ruiz", "tomas@northgate.example"] as [string?, string?] },
];

export default function Login() {
  const router = useRouter();
  return (
    <main id="main" className="console-bar grid flex-1 content-center px-4 py-10">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <Link href="/" className="font-display flex min-h-11 items-center gap-2.5 text-xl font-bold uppercase"><Logo width={30} height={30} aria-hidden />FlowPilot</Link>
        <div><h1 className="font-display text-5xl font-bold uppercase leading-none sm:text-7xl">Take a seat in the tower</h1><p className="mt-3 text-sm text-console-mute">This is a demo: there are no real accounts, passwords or emails. One click opens a sample workspace for Northgate Studio, a fictional company, stored only in this browser.</p></div>
        <div aria-hidden className="runway runway-live" />
        <ul className="space-y-3">{SEATS.map((s, k) => (
          <li key={s.who} className="strip rise !grid-cols-[8px_64px_minmax(0,1fr)] text-foreground" style={{ ["--cat" as string]: s.color, animationDelay: `${k * 80}ms` }}>
            <span aria-hidden className="holder" />
            <span aria-hidden className="score-block"><span className="num text-2xl font-bold">{s.tag}</span><span className="score-l">seat</span></span>
            <div className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-0 flex-1 basis-52"><p className="font-display text-2xl font-semibold uppercase leading-none">{s.who} · {s.role}</p><p className="mt-1 text-sm text-muted-foreground">{s.can}</p></div>
              <Button variant={k ? "outline" : "primary"} className="max-w-full !whitespace-normal text-left" onClick={() => { signIn(...s.args); router.push("/workspace/"); }}>{s.label}</Button></div>
          </li>))}</ul>
        <p className="text-sm"><Link className="inline-flex min-h-11 items-center underline" href="/">Back to the front page</Link></p>
      </div>
    </main>
  );
}
