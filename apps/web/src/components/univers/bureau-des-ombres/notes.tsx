"use client";
import { cn } from "@/lib/cn";

/** Le choix en cours. Il peut contenir des notes (visages rayés, suspect regardé) avant d'être complet. */
export type Draft = Record<string, unknown> | null;
export type Say = (number | null)[];
export const num = (x: unknown): number | null => (typeof x === "number" ? x : null);
export type Opt = { key: string; label: React.ReactNode; note?: string; on: boolean; pick: Draft; off?: boolean; icon?: React.ReactNode; red?: boolean };
export function Tabs({ list, set, label, cols = "grid-cols-2" }: { list: Opt[]; set: (d: Draft) => void; label?: string; cols?: string }) {
  return <div role="group" aria-label={label} className={cn("grid gap-1.5", cols)}>{list.map((o) => <button key={o.key} type="button" className="fiche" style={o.red ? { borderLeftColor: "var(--rouge)" } : undefined} disabled={o.off} aria-pressed={o.on} onClick={() => set(o.pick)}>{o.icon}<span className="min-w-0">{o.label}{o.note ? <small>{o.note}</small> : null}</span></button>)}</div>;
}
export const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-lg">{children}</h2>;
export const Note = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-snug text-encre-2">{children}</p>;
export function Choose({ label, value, options, onChange }: { label: string; value: number | null; options: { v: number; t: string; off?: boolean }[]; onChange: (v: number | null) => void }) {
  return <label className="flex items-center gap-3 font-bold"><span className="w-28 shrink-0 leading-tight">{label}</span><select className="min-h-11 min-w-0 flex-1 border-2 border-[var(--color-encre)] bg-white px-2" value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}><option value="">?</option>{options.map((o) => <option key={o.v} value={o.v} disabled={o.off}>{o.t}</option>)}</select></label>;
}
