// Inbox import: pasted text, CSV, single .eml, and mbox-lite (the plain-text mbox Gmail Takeout produces). No dependencies.
export type Imported = { text: string; source?: "lead" | "support"; receivedAt?: number };
export type ImportResult = { messages: Imported[]; format: "mbox" | "eml" | "csv" | "text"; skipped: number };
export const MAX_MESSAGES = 200;
const MAX_CHARS = 8000;

/** RFC 4180 CSV parser (quotes, escaped quotes, CRLF, newlines inside cells). */
export function parseCSV(src: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = src.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const bytesToText = (b: Uint8Array) => new TextDecoder("utf-8", { fatal: false }).decode(b);
export function decodeQP(s: string): string {
  const t = s.replace(/=\r?\n/g, "");
  const out: number[] = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(t.slice(i + 1, i + 3))) { out.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; }
    else out.push(...new TextEncoder().encode(t[i]));
  }
  return bytesToText(Uint8Array.from(out));
}
export function decodeB64(s: string): string {
  try { return bytesToText(Uint8Array.from(atob(s.replace(/\s+/g, "")), (c) => c.charCodeAt(0))); } catch { return s; }
}
/** Decode RFC 2047 encoded words in headers (=?UTF-8?B?...?= / =?UTF-8?Q?...?=). */
export function decodeMimeWords(s: string): string {
  return s.replace(/=\?[^?]+\?([bBqQ])\?([^?]*)\?=/g, (_, enc: string, data: string) => (enc.toLowerCase() === "b" ? decodeB64(data) : decodeQP(data.replace(/_/g, " "))));
}
function splitHeaders(raw: string): { headers: Record<string, string>; body: string } {
  const norm = raw.replace(/\r\n/g, "\n");
  const idx = norm.indexOf("\n\n");
  const head = idx < 0 ? norm : norm.slice(0, idx);
  const body = idx < 0 ? "" : norm.slice(idx + 2);
  const headers: Record<string, string> = {};
  for (const line of head.replace(/\n[ \t]+/g, " ").split("\n")) {
    const m = line.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (m && !(m[1].toLowerCase() in headers)) headers[m[1].toLowerCase()] = m[2];
  }
  return { headers, body };
}
const stripHtml = (h: string) => h.replace(/<(style|script)[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\n{3,}/g, "\n\n");

function bodyText(headers: Record<string, string>, body: string): string {
  const ct = headers["content-type"] ?? "text/plain";
  const boundary = ct.match(/boundary="?([^";]+)"?/i)?.[1];
  if (/multipart\//i.test(ct) && boundary) {
    const parts = body.split("--" + boundary).slice(1).filter((p) => !p.startsWith("--")).map((p) => splitHeaders(p.replace(/^\r?\n/, "")));
    const plain = parts.find((p) => /text\/plain|multipart\//i.test(p.headers["content-type"] ?? "text/plain"));
    const html = parts.find((p) => /text\/html/i.test(p.headers["content-type"] ?? ""));
    if (plain) return bodyText(plain.headers, plain.body);
    if (html) return stripHtml(bodyText({ ...html.headers, "content-type": "text/plain" }, html.body));
    return "";
  }
  const enc = (headers["content-transfer-encoding"] ?? "").toLowerCase();
  const t = enc === "quoted-printable" ? decodeQP(body) : enc === "base64" ? decodeB64(body) : body;
  return /text\/html/i.test(ct) ? stripHtml(t) : t;
}
const clean = (s: string) => s.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_CHARS);
const parseDate = (v?: string) => { const t = v ? Date.parse(v) : NaN; return Number.isFinite(t) && t <= Date.now() ? t : undefined; };

/** Parse one RFC 822 message. The text keeps From/Subject so extraction can read them. */
export function parseEml(raw: string): Imported | null {
  const { headers, body } = splitHeaders(raw.replace(/^From .*\n/, ""));
  const text = clean(bodyText(headers, body));
  if (!text) return null;
  const from = decodeMimeWords(headers.from ?? ""), subject = decodeMimeWords(headers.subject ?? "");
  const head = [from && `From: ${from}`, subject && `Subject: ${subject}`].filter(Boolean).join("\n");
  const full = head ? `${head}\n\n${text}` : text;
  return { text: full.slice(0, MAX_CHARS), receivedAt: parseDate(headers.date), source: /support|help|issue|bug|broken|refund|invoice/i.test(subject) ? "support" : undefined };
}
export function parseMbox(raw: string): Imported[] {
  const chunks = raw.replace(/\r\n/g, "\n").split(/^From (?=\S+ +\S+.*\d{4}\s*$)/m).map((c) => c.replace(/^.*\n/, "")).filter((c) => c.trim());
  return chunks.map((c) => parseEml(c)).filter((m): m is Imported => !!m);
}
const BODY_COLS = ["message", "body", "text", "content", "email", "snippet", "description", "enquiry", "inquiry"];
export function parseCSVMessages(src: string): Imported[] {
  const rows = parseCSV(src);
  if (rows.length < 2) throw new Error("CSV needs a header row and at least one message.");
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (names: string[]) => head.findIndex((h) => names.includes(h));
  const b = col(BODY_COLS);
  if (b < 0) throw new Error(`CSV needs a message column (one of: ${BODY_COLS.slice(0, 5).join(", ")}).`);
  const f = col(["from", "sender", "email address", "name"]), s = col(["subject", "title"]), d = col(["date", "received", "created", "created_at"]), t = col(["type", "source", "kind"]);
  const out: Imported[] = [];
  for (const r of rows.slice(1)) {
    const body = clean(r[b] ?? "");
    if (!body) continue;
    const text = [f >= 0 && r[f]?.trim() && `From: ${r[f].trim()}`, s >= 0 && r[s]?.trim() && `Subject: ${r[s].trim()}`].filter(Boolean).join("\n");
    out.push({ text: (text ? `${text}\n\n${body}` : body).slice(0, MAX_CHARS), receivedAt: d >= 0 ? parseDate(r[d]) : undefined, source: t >= 0 && /support|help|ticket/i.test(r[t] ?? "") ? "support" : undefined });
  }
  return out;
}
/** Detect the format and return messages. Plain text may hold several messages separated by a line of --- or ===. */
export function parseInbox(text: string, filename = ""): ImportResult {
  const t = text.replace(/^﻿/, "");
  const ext = filename.toLowerCase().split(".").pop();
  let format: ImportResult["format"], msgs: Imported[];
  if (ext === "csv" || (!ext && /^[^\n]*\b(message|body|text|content)\b[^\n]*,|,[^\n]*\b(message|body)\b/i.test(t.split("\n")[0]) && t.split("\n").length > 1 && t.split("\n")[0].includes(","))) { format = "csv"; msgs = parseCSVMessages(t); }
  else if (ext === "mbox" || /^From \S+ +\S+.*\d{4}\s*$/m.test(t.slice(0, 400))) { format = "mbox"; msgs = parseMbox(t); }
  else if (ext === "eml" || /^(From|Subject|Date|To|Message-ID|MIME-Version|Return-Path):/im.test(t.slice(0, 300).split("\n\n")[0])) { format = "eml"; const m = parseEml(t); msgs = m ? [m] : []; }
  else { format = "text"; msgs = t.split(/\n\s*(?:-{3,}|={3,})\s*\n/).map(clean).filter(Boolean).map((x) => ({ text: x })); }
  const skipped = Math.max(0, msgs.length - MAX_MESSAGES);
  return { messages: msgs.slice(0, MAX_MESSAGES), format, skipped };
}
