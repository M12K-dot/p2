"use client";

import { useId, useRef } from "react";
import { evalPoly, formatDecimal, formatPoly, formatReal, parseRootSet, parseSingle, readError, readThousands } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { MathText } from "./math-text";

export type Coeffs = { a: string; b: string; c: string };
export type PartValue = string | Coeffs;
type Lang = "fr" | "en";
export type InputKind = "roots" | "number" | "coefficients" | "choice" | "expression" | "text";

const control =
  "w-full h-12 rounded-2xl border-2 border-trait bg-white px-4 font-mono text-lg text-encre placeholder:font-sans placeholder:text-base placeholder:text-encre-3/70 focus:border-ndop-500 focus:outline-none aria-[invalid=true]:border-piment-500";

/** Lecture en direct : l'élève voit exactement ce que le correcteur comprendra. */
export function preview(kind: InputKind, v: PartValue, lang: Lang = "fr"): { ok: boolean; text: string } | null {
  try {
    if (kind === "roots" && typeof v === "string" && v.trim()) {
      const r = parseRootSet(v);
      return { ok: true, text: r.length ? `S = { ${r.map((x) => formatReal(x)).join(" ; ")} }` : (lang === "en" ? "S = ∅ (no real solution)" : "S = ∅ (aucune solution réelle)") };
    }
    if (kind === "number" && typeof v === "string" && v.trim()) {
      const x = parseSingle(readThousands(v, lang));
      // un nombre écrit avec une virgule se relit avec une virgule, pas en fraction
      return { ok: true, text: (/[.,]/.test(v) ? formatDecimal(x, lang) : null) ?? formatReal(x) };
    }
    if (kind === "expression" && typeof v === "string" && v.trim()) return { ok: true, text: formatPoly(evalPoly(v)) };
    if (kind === "coefficients" && typeof v === "object" && (v.a || v.b || v.c)) {
      const show = (s: string) => (s.trim() ? formatReal(parseSingle(s)) : "?");
      return { ok: true, text: `a = ${show(v.a)}   b = ${show(v.b)}   c = ${show(v.c)}` };
    }
  } catch (e) {
    return { ok: false, text: readError(e, lang) };
  }
  return null;
}

type KeyName = "root" | "fraction" | "minus" | "separator" | "none" | "bracket" | "square" | "unknown";
const KEYS: Record<"roots" | "number" | "expression", { label: string; insert: string; title: KeyName }[]> = {
  roots: [
    { label: "√", insert: "√(", title: "root" }, { label: "/", insert: "/", title: "fraction" },
    { label: "−", insert: "-", title: "minus" }, { label: ";", insert: " ; ", title: "separator" },
    { label: "∅", insert: "∅", title: "none" }, { label: "( )", insert: "(", title: "bracket" },
  ],
  number: [
    { label: "√", insert: "√(", title: "root" }, { label: "/", insert: "/", title: "fraction" },
    { label: "−", insert: "-", title: "minus" }, { label: "( )", insert: "(", title: "bracket" },
  ],
  expression: [
    { label: "x²", insert: "x²", title: "square" }, { label: "x", insert: "x", title: "unknown" },
    { label: "/", insert: "/", title: "fraction" }, { label: "−", insert: "-", title: "minus" }, { label: "( )", insert: "(", title: "bracket" },
  ],
};

function TextAnswer({ kind, value, onChange, disabled, label, error, lang }: { kind: "roots" | "number" | "expression"; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string; lang: Lang }) {
  const t = useT().answer;
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const p = preview(kind, value, lang);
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
      <label htmlFor={id} className="block text-sm font-semibold text-encre-2"><MathText>{label}</MathText></label>
      <input
        ref={ref} id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}
        className={control} placeholder={t.placeholder[kind]} autoComplete="off" autoCapitalize="none" spellCheck={false}
        inputMode="text" aria-invalid={!!error || (p ? !p.ok : undefined)} aria-describedby={`${id}-lu`}
      />
      <div className="flex flex-wrap gap-1.5" aria-label={t.symbols}>
        {KEYS[kind].map((k) => (
          <button key={k.label} type="button" title={t.keys[k.title]} aria-label={t.insert(t.keys[k.title])} disabled={disabled}
            onClick={() => insert(k.insert)}
            className="h-9 min-w-10 rounded-xl border-2 border-trait bg-craie px-2 font-mono text-base font-semibold text-encre-2 hover:border-ndop-400 disabled:opacity-50">
            {k.label}
          </button>
        ))}
      </div>
      <p id={`${id}-lu`} aria-live="polite" className={cn("min-h-6 text-sm", error ? "text-piment-700" : p?.ok === false ? "text-laterite-700" : "text-encre-3")}>
        {error ?? (p ? (p.ok ? <>{t.readAs} <span className="font-mono font-semibold text-encre">{p.text}</span></> : p.text) : t.readHere)}
      </p>
    </div>
  );
}

/** Réponse en toutes lettres (langues, histoire, sciences…) : pas de clavier mathématique. */
function WordAnswer({ value, onChange, disabled, label, error }: { value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-encre-2"><MathText>{label}</MathText></label>
      <input id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} maxLength={200}
        className={cn(control, "font-sans")} autoComplete="off" spellCheck={false} lang="" aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-err` : undefined} />
      {error ? <p id={`${id}-err`} className="text-sm text-piment-700">{error}</p> : null}
    </div>
  );
}

function CoeffAnswer({ value, onChange, disabled, label, error, lang }: { value: Coeffs; onChange: (v: Coeffs) => void; disabled?: boolean; label: string; error?: string; lang: Lang }) {
  const t = useT().answer;
  const id = useId();
  const p = preview("coefficients", value, lang);
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-encre-2"><MathText>{label}</MathText></legend>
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
        {error ?? (p ? (p.ok ? <>{t.readAs} <span className="font-mono font-semibold text-encre">{p.text}</span></> : p.text) : t.coeffHelp)}
      </p>
    </fieldset>
  );
}

function ChoiceAnswer({ choices, value, onChange, disabled, label, error }: { choices: { id: string; label: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string }) {
  const name = useId();
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-encre-2"><MathText>{label}</MathText></legend>
      <div className="grid gap-2">
        {choices.map((c) => (
          <label key={c.id} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-colors",
            value === c.id ? "border-ndop-500 bg-ndop-50" : "border-trait bg-white hover:border-ndop-300")}>
            <input type="radio" name={name} value={c.id} checked={value === c.id} disabled={disabled} onChange={() => onChange(c.id)} className="size-4 accent-ndop-600" />
            <span className="text-[1.05rem] font-semibold"><MathText>{c.label}</MathText></span>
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
  /** Langue de l'exercice : règle la lecture des nombres (12,500 en anglais, 12 500 en français). */
  lang?: Lang;
}) {
  const { kind, value, onChange, disabled, label, error, lang = "fr" } = props;
  if (kind === "coefficients") return <CoeffAnswer value={typeof value === "object" ? value : { a: "", b: "", c: "" }} onChange={onChange} disabled={disabled} label={label} error={error} lang={lang} />;
  if (kind === "text") return <WordAnswer value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
  if (kind === "choice") return <ChoiceAnswer choices={props.choices ?? []} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
  return <TextAnswer kind={kind} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} lang={lang} />;
}

export const emptyValue = (kind: string): PartValue => (kind === "coefficients" ? { a: "", b: "", c: "" } : "");

export function isFilled(kind: string, v: PartValue): boolean {
  if (kind === "coefficients") return typeof v === "object" && !!(v.a.trim() && v.b.trim() && v.c.trim());
  return typeof v === "string" && v.trim().length > 0;
}
