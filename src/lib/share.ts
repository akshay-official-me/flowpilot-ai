import type { Item } from "./flow";

/** Read-only snapshot of one item, packed into the URL hash (gzip + base64url). Contains the message text, so it is only as private as where you paste the link. */
export type Snapshot = Pick<Item, "lead" | "analysis" | "score" | "mode" | "stage">;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function pipe(data: Uint8Array, s: CompressionStream | DecompressionStream) {
  const w = s.writable.getWriter(); w.write(data as BufferSource).catch(() => {}); w.close().catch(() => {});
  return new Uint8Array(await new Response(s.readable).arrayBuffer());
}
export async function encodeShare(it: Item): Promise<string> {
  const snap: Snapshot = { lead: it.lead, analysis: it.analysis, score: it.score, mode: it.mode, stage: it.stage };
  return b64(await pipe(new TextEncoder().encode(JSON.stringify(snap)), new CompressionStream("gzip")));
}
export async function decodeShare(s: string): Promise<Snapshot> {
  const snap = JSON.parse(new TextDecoder().decode(await pipe(unb64(s), new DecompressionStream("gzip")))) as Snapshot;
  if (!snap?.lead?.text || !snap.analysis) throw new Error("Not a FlowPilot snapshot.");
  return snap;
}
