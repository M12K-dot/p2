"use client";

import { useId, useRef } from "react";
import { evalPoly, formatPoly, formatReal, MathError, parseRootSet, parseSingle } from "@p2/pedagogy";
import { cn } from "@/lib/cn";

export type Coeffs = { a: string; b: string; c: string };
export type PartValue = string | Coeffs;
export type InputKind = "roots" | "number" | "coefficients" | "choice" | "expression" | "text";

const control =
  "w-full h-12 rounded-2xl border-2 border-trait bg-white px-4 font-mono text-lg text-encre placeholder:font-sans placeholder:text-base placeholder:text-encre-3/70 focus:border-ndop-500 focus:outline-none aria-[invalid=true]:border-piment-500";

/** Lecture en direct : l'élève voit exactement ce que le correcteur comprendra. */
export function preview(kind: InputKind, v: PartValue): { ok: boolean; text: string } | null {
  try {
    if (kind === "roots" && typeof v === "string" && v.trim()) {
      const r = parseRootSet(v);
      return { ok: true, text: r.length ? `S = { ${r.map((x) => formatReal(x)).join(" ; ")} }` : "S = ∅ (aucune solution réelle)" };
    }
    if (kind === "number" && typeof v === "string" && v.trim()) return { ok: true, text: formatReal(parseSingle(v)) };
    if (kind === "expression" && typeof v === "string" && v.trim()) return { ok: true, text: formatPoly(evalPoly(v)) };
    if (kind === "coefficients" && typeof v === "object" && (v.a || v.b || v.c)) {
      const show = (s: string) => (s.trim() ? formatReal(parseSingle(s)) : "?");
      return { ok: true, text: `a = ${show(v.a)}   b = ${show(v.b)}   c = ${show(v.c)}` };
    }
  } catch (e) {
    return { ok: false, text: e instanceof MathError ? e.message : "Écriture non reconnue." };
  }
  return null;
}

const KEYS: Record<"roots" | "number" | "expression", { label: string; insert: string; title: string }[]> = {
  roots: [
    { label: "√", insert: "√(", title: "racine carrée" }, { label: "/", insert: "/", title: "fraction" },
    { label: "−", insert: "-", title: "moins" }, { label: ";", insert: " ; ", title: "séparer deux solutions" },
    { label: "∅", insert: "∅", title: "aucune solution" }, { label: "( )", insert: "(", title: "parenthèse" },
  ],
  number: [
    { label: "√", insert: "√(", title: "racine carrée" }, { label: "/", insert: "/", title: "fraction" },
    { label: "−", insert: "-", title: "moins" }, { label: "( )", insert: "(", title: "parenthèse" },
  ],
  expression: [
    { label: "x²", insert: "x²", title: "x au carré" }, { label: "x", insert: "x", title: "inconnue" },
    { label: "/", insert: "/", title: "fraction" }, { label: "−", insert: "-", title: "moins" }, { label: "( )", insert: "(", title: "parenthèse" },
  ],
};

const PLACEHOLDER: Record<string, string> = {
  roots: "ex. −1 ; 3/2   ou   ∅",
  number: "ex. 49   ou   −3/2",
  expression: "ex. 2x² − 3x + 1",
};

function TextAnswer({ kind, value, onChange, disabled, label, error }: { kind: "roots" | "number" | "expression"; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string }) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const p = preview(kind, value);
  const insert = (s: string) => {
    const el = ref.current;
    if (!el) return onChange(value + s);
    const start = el.selectionStart ?? value.length, end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + s + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + s.length, start + s.length); });
  };
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-encre-2">{label}</label>
      <input
        ref={ref} id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}
        className={control} placeholder={PLACEHOLDER[kind]} autoComplete="off" autoCapitalize="none" spellCheck={false}
        inputMode="text" aria-invalid={!!error || (p ? !p.ok : undefined)} aria-describedby={`${id}-lu`}
      />
      <div className="flex flex-wrap gap-1.5" aria-label="Symboles">
        {KEYS[kind].map((k) => (
          <button key={k.label} type="button" title={k.title} aria-label={`Insérer ${k.title}`} disabled={disabled}
            onClick={() => insert(k.insert)}
            className="h-9 min-w-10 rounded-xl border-2 border-trait bg-craie px-2 font-mono text-base font-semibold text-encre-2 hover:border-ndop-400 disabled:opacity-50">
            {k.label}
          </button>
        ))}
      </div>
      <p id={`${id}-lu`} aria-live="polite" className={cn("min-h-6 text-sm", error ? "text-piment-700" : p?.ok === false ? "text-laterite-700" : "text-encre-3")}>
        {error ?? (p ? (p.ok ? <>Lu comme : <span className="font-mono font-semibold text-encre">{p.text}</span></> : p.text) : "Ta réponse s'affichera ici telle que le correcteur la lit.")}
      </p>
    </div>
  );
}

/** Réponse en toutes lettres (langues, histoire, sciences…) : pas de clavier mathématique. */
function WordAnswer({ value, onChange, disabled, label, error }: { value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-encre-2">{label}</label>
      <input id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} maxLength={200}
        className={cn(control, "font-sans")} autoComplete="off" spellCheck={false} lang="" aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-err` : undefined} />
      {error ? <p id={`${id}-err`} className="text-sm text-piment-700">{error}</p> : null}
    </div>
  );
}

function CoeffAnswer({ value, onChange, disabled, label, error }: { value: Coeffs; onChange: (v: Coeffs) => void; disabled?: boolean; label: string; error?: string }) {
  const id = useId();
  const p = preview("coefficients", value);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-encre-2">{label}</legend>
      <div className="grid grid-cols-3 gap-2">
        {(["a", "b", "c"] as const).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <span className="font-display text-xl font-bold text-ndop-700">{k} =</span>
            <input value={value[k]} disabled={disabled} onChange={(e) => onChange({ ...value, [k]: e.target.value })}
              className={cn(control, "px-3")} autoComplete="off" spellCheck={false} aria-describedby={`${id}-lu`} />
          </label>
        ))}
      </div>
      <p id={`${id}-lu`} aria-live="polite" className={cn("min-h-6 text-sm", error ? "text-piment-700" : p?.ok === false ? "text-laterite-700" : "text-encre-3")}>
        {error ?? (p ? (p.ok ? <>Lu comme : <span className="font-mono font-semibold text-encre">{p.text}</span></> : p.text) : "Écris −2, 3/4 ou 0 si le terme manque.")}
      </p>
    </fieldset>
  );
}

function ChoiceAnswer({ choices, value, onChange, disabled, label, error }: { choices: { id: string; label: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string }) {
  const name = useId();
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-encre-2">{label}</legend>
      <div className="grid gap-2">
        {choices.map((c) => (
          <label key={c.id} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-colors",
            value === c.id ? "border-ndop-500 bg-ndop-50" : "border-trait bg-white hover:border-ndop-300")}>
            <input type="radio" name={name} value={c.id} checked={value === c.id} disabled={disabled} onChange={() => onChange(c.id)} className="size-4 accent-ndop-600" />
            <span className="font-mono text-[1.05rem]">{c.label}</span>
          </label>
        ))}
      </div>
      {error ? <p className="text-sm text-piment-700">{error}</p> : null}
    </fieldset>
  );
}

export function AnswerInput(props: {
  kind: InputKind; value: PartValue; onChange: (v: PartValue) => void; disabled?: boolean; label: string; error?: string;
  choices?: { id: string; label: string }[];
}) {
  const { kind, value, onChange, disabled, label, error } = props;
  if (kind === "coefficients") return <CoeffAnswer value={typeof value === "object" ? value : { a: "", b: "", c: "" }} onChange={onChange} disabled={disabled} label={label} error={error} />;
  if (kind === "text") return <WordAnswer value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
  if (kind === "choice") return <ChoiceAnswer choices={props.choices ?? []} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
  return <TextAnswer kind={kind} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
}

export const emptyValue = (kind: string): PartValue => (kind === "coefficients" ? { a: "", b: "", c: "" } : "");

export function isFilled(kind: string, v: PartValue): boolean {
  if (kind === "coefficients") return typeof v === "object" && !!(v.a.trim() && v.b.trim() && v.c.trim());
  return typeof v === "string" && v.trim().length > 0;
}
