import type { SVGProps } from "react";
// Custom 20px line icons: 1.6 stroke, square-ish caps to match the instrument-panel look. Decorative by default.
const base = (p: SVGProps<SVGSVGElement>) => ({ width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false, ...p });
export const Logo = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ width: 28, height: 28, viewBox: "0 0 28 28", ...p })} strokeWidth={1.8}>
    <rect x="2" y="2" width="24" height="24" rx="6" fill="var(--primary)" stroke="none" />
    <path d="M7 19l5-5-5-5" stroke="var(--primary-foreground)" /><path d="M14 19h7" stroke="var(--signal)" /><circle cx="21" cy="9" r="1.6" fill="var(--signal)" stroke="none" />
  </svg>
);
export const IconBoard = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="2.5" y="3" width="4.5" height="14" rx="1" /><rect x="8.8" y="3" width="4.5" height="9" rx="1" /><rect x="15" y="3" width="2.5" height="11" rx="1" /></svg>;
export const IconCheck = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="10" cy="10" r="7.5" /><path d="M6.8 10.3l2.3 2.3 4.2-4.6" /></svg>;
export const IconEval = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 16.5V8M8 16.5V4M13 16.5v-6M18 16.5H2" /></svg>;
export const IconChart = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 15l4.5-5 3.2 3 6.8-8" /><path d="M13 5h4v4" /></svg>;
export const IconRules = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 6h9M15 6h2M3 14h2M8 14h9" /><circle cx="13.5" cy="6" r="1.7" /><circle cx="6.5" cy="14" r="1.7" /></svg>;
export const IconPlug = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M7 2.5V6M13 2.5V6M5 6h10v3.5a5 5 0 01-10 0V6zM10 14.5v3" /></svg>;
export const IconSun = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="10" cy="10" r="3.4" /><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4" /></svg>;
export const IconMoon = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M16.5 11.8A7 7 0 018.2 3.5a7 7 0 108.3 8.3z" /></svg>;
export const IconLock = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="4" y="9" width="12" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 016 0V9" /></svg>;
export const IconAlert = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M10 3l7.5 13h-15L10 3z" /><path d="M10 8.5v3.5M10 14.3v.1" /></svg>;
export const IconInbox = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M2.5 11l2-6.5h11l2 6.5v4.5h-15V11z" /><path d="M2.5 11h4.2l.8 2h5l.8-2h4.2" /></svg>;
export const IconClose = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M5 5l10 10M15 5L5 15" /></svg>;
