// Export formats: CSV, JSON, Notion-ready CSV, Airtable API request bodies.
import { csvCell, priorityLabel, toCSV, type Item, type StageDef } from "./flow";
import { stageLabel } from "./pipeline";

const name = (i: Item) => i.analysis.fields.name ?? i.analysis.fields.company ?? "Unknown sender";
const isoDate = (t: number | null) => (t == null ? "" : new Date(t).toISOString().slice(0, 10));

export function toJSON(items: Item[], stages: StageDef[]): string {
  return JSON.stringify({ source: "flowpilot-ai", exportedAt: new Date().toISOString(), count: items.length, items: items.map((i) => ({ id: i.lead.id, stage: stageLabel(stages, i.stage), priority: priorityLabel(i.score), score: i.score, tags: i.tags, assignee: i.assignee, createdAt: new Date(i.createdAt).toISOString(), dueAt: i.dueAt ? new Date(i.dueAt).toISOString() : null, ...i.analysis, original: i.lead.text, activity: i.activity.map((a) => ({ at: new Date(a.at).toISOString(), text: a.text })) })) }, null, 2);
}
/** Notion imports CSV into a database: first column becomes the title, comma-separated cells become multi-select tags, ISO dates become Date properties. */
export const NOTION_HEADERS = ["Name", "Status", "Priority", "Score", "Category", "Tags", "Due", "Assignee", "Company", "Email", "Budget (USD)", "Summary", "Draft reply"];
export function toNotionCSV(items: Item[], stages: StageDef[]): string {
  const rows = items.map((i) => { const f = i.analysis.fields; return [name(i), stageLabel(stages, i.stage), priorityLabel(i.score), i.score, i.analysis.category.replace("_", " "), i.tags.join(", "), isoDate(i.dueAt), i.assignee, f.company, f.email, f.budget_usd, i.analysis.summary, i.analysis.reply].map(csvCell).join(","); });
  return [NOTION_HEADERS.join(","), ...rows].join("\r\n") + "\r\n";
}
/** Airtable "create records" request bodies (max 10 records per request; typecast lets Airtable create select options). */
export function toAirtableBodies(items: Item[], stages: StageDef[]): { typecast: true; records: { fields: Record<string, unknown> }[] }[] {
  const recs = items.map((i) => { const f = i.analysis.fields; return { fields: { Name: name(i), Status: stageLabel(stages, i.stage), Priority: priorityLabel(i.score), Score: i.score, Category: i.analysis.category.replace("_", " "), Tags: i.tags, Due: isoDate(i.dueAt) || undefined, Assignee: i.assignee ?? undefined, Company: f.company ?? undefined, Email: f.email ?? undefined, "Budget (USD)": f.budget_usd ?? undefined, Summary: i.analysis.summary } }; });
  const out: { typecast: true; records: { fields: Record<string, unknown> }[] }[] = [];
  for (let k = 0; k < recs.length; k += 10) out.push({ typecast: true, records: recs.slice(k, k + 10) });
  return out;
}
export type ExportFormat = "csv" | "json" | "notion" | "airtable";
export const EXPORTS: Record<ExportFormat, { label: string; file: string; mime: string }> = {
  csv: { label: "Download CSV", file: "flowpilot-export.csv", mime: "text/csv;charset=utf-8" },
  json: { label: "Download JSON", file: "flowpilot-export.json", mime: "application/json" },
  notion: { label: "Download for Notion (CSV)", file: "flowpilot-notion.csv", mime: "text/csv;charset=utf-8" },
  airtable: { label: "Download for Airtable (JSON)", file: "flowpilot-airtable.json", mime: "application/json" },
};
export function renderExport(fmt: ExportFormat, items: Item[], stages: StageDef[]): string {
  return fmt === "csv" ? toCSV(items, stages) : fmt === "json" ? toJSON(items, stages) : fmt === "notion" ? toNotionCSV(items, stages) : JSON.stringify(toAirtableBodies(items, stages), null, 2);
}
export function downloadText(file: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = file; a.click();
  URL.revokeObjectURL(url);
}
