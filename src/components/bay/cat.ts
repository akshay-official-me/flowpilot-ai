export const CAT_LABEL: Record<string, string> = { sales_lead: "Sales lead", support_request: "Support request", partnership: "Partnership", spam: "Spam", other: "Other" };
export const catColor = (c: string) => `var(--c-${c in CAT_LABEL ? c : "other"})`;
export const bandOf = (c: number) => (c >= 0.75 ? "high" : c >= 0.5 ? "medium" : "low");
export const bandColor = (c: number) => (c >= 0.75 ? "var(--accent)" : c >= 0.5 ? "var(--hl)" : "var(--danger)");
export const nameOf = (n: string | null) => n ?? "Unknown sender";
