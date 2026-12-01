"use client";
import { useState } from "react";
import { Badge, Button, Card } from "@/components/kit/ui";
import { Avatar, PageHeader, Skeleton, ago, field } from "@/components/kit/ui2";
import { NTrash } from "@/components/kit/nav-icons";
import { useToast } from "@/components/app/toast";
import { ROLES, logActivity, notify, update, useWS, type Member, type Role } from "@/lib/ws";

const CAN: [string, Role[]][] = [["Ask questions and read answers", ["Owner", "Admin", "Editor", "Viewer"]], ["Add, tag and delete documents", ["Owner", "Admin", "Editor"]], ["Export history and analytics", ["Owner", "Admin", "Editor"]], ["Invite and remove people", ["Owner", "Admin"]], ["API keys and integrations", ["Owner", "Admin"]], ["Billing and workspace deletion", ["Owner"]]];

export default function TeamPage() {
  const ws = useWS();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("Viewer");
  const [err, setErr] = useState("");
  if (!ws) return <Skeleton className="h-64" />;
  const me = ws.session!.role, canManage = me === "Owner" || me === "Admin";
  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const v = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setErr("Enter a valid email address.");
    if (ws.members.some((m) => m.email === v)) return setErr("That person is already in the workspace.");
    setErr("");
    update((w) => ({ ...w, members: [...w.members, { id: Math.random().toString(36).slice(2, 9), name: v.split("@")[0], email: v, role, status: "invited", lastActive: null }] }));
    logActivity("invited", `${v} as ${role}`, "team"); toast(`Invitation recorded for ${v}. No email is sent in this demo.`); setEmail("");
  };
  const setRoleOf = (m: Member, r: Role) => { update((w) => ({ ...w, members: w.members.map((x) => (x.id === m.id ? { ...x, role: r } : x)) })); logActivity("changed role of", `${m.name} to ${r}`, "team"); toast(`${m.name} is now ${r}.`); };
  const remove = (m: Member) => { update((w) => ({ ...w, members: w.members.filter((x) => x.id !== m.id) })); logActivity("removed", m.name, "team"); notify(`${m.name} was removed`, "They no longer have access to this workspace."); toast(`${m.name} removed.`, { undo: () => update((w) => ({ ...w, members: [...w.members, m] })) }); };
  return (
    <div>
      <PageHeader title="Team" sub={`${ws.members.length} people in ${ws.settings.workspace}. Roles control what each person can do. This is a mock team: no emails are sent and nobody else can sign in.`} />
      <Card className="mb-6 !p-0">
        <ul className="divide-y divide-border" aria-label="Members">
          {ws.members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Avatar name={m.name} /><div className="min-w-0 flex-1 basis-40"><p className="truncate text-sm font-medium">{m.name} {m.email === ws.session!.email && <Badge>you</Badge>} {m.status === "invited" && <Badge className="bg-hl/40 text-foreground">pending</Badge>}</p><p className="truncate text-xs text-muted-foreground">{m.email} · {m.status === "invited" ? "invited" : `active ${ago(m.lastActive)}`}</p></div>
              <label className="sr-only" htmlFor={`r-${m.id}`}>Role of {m.name}</label>
              <select id={`r-${m.id}`} value={m.role} disabled={!canManage || m.role === "Owner"} onChange={(e) => setRoleOf(m, e.target.value as Role)} className={field + " !w-32"}>{ROLES.filter((r) => r !== "Owner" || m.role === "Owner").map((r) => <option key={r}>{r}</option>)}</select>
              <Button variant="ghost" className="text-danger" disabled={!canManage || m.role === "Owner"} aria-label={`Remove ${m.name}`} onClick={() => remove(m)}><NTrash /></Button>
            </li>
          ))}
        </ul>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">Invite someone</h2>
          <form onSubmit={invite} className="space-y-3" noValidate>
            <div><label htmlFor="inv-email" className="block text-xs font-medium text-muted-foreground">Work email</label><input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} aria-describedby={err ? "inv-err" : undefined} placeholder="name@company.com" className={field} />{err && <p id="inv-err" role="alert" className="mt-1 text-xs text-danger">{err}</p>}</div>
            <div><label htmlFor="inv-role" className="block text-xs font-medium text-muted-foreground">Role</label><select id="inv-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={field}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select></div>
            <Button type="submit" disabled={!canManage}>Send invitation</Button>{!canManage && <p className="text-xs text-muted-foreground">Only owners and admins can invite.</p>}
          </form></Card>
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">What each role can do</h2>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Role permissions table, scrollable"><table className="w-full min-w-[22rem] text-left text-xs"><thead><tr><th className="py-1 pr-2 font-medium">Capability</th>{ROLES.map((r) => <th key={r} className="px-1 text-center font-medium">{r}</th>)}</tr></thead>
            <tbody>{CAN.map(([c, rs]) => <tr key={c} className="border-t border-border"><td className="py-2 pr-2">{c}</td>{ROLES.map((r) => <td key={r} className="px-1 text-center">{rs.includes(r) ? <span aria-label="allowed">✓</span> : <span aria-label="not allowed" className="text-muted-foreground">–</span>}</td>)}</tr>)}</tbody></table></div>
        </Card>
      </div>
    </div>
  );
}
