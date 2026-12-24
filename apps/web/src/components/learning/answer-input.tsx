"use client";

import { useId, useRef } from "react";
import { evalPoly, formatDecimal, formatPoly, formatReal, parseRootSet, parseSingle, readError, readThousands } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Icon } from "@/components/icons";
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

function TextAnswer({ kind, value, onChange, disabled, label, error, lang, brief }: { brief?: boolean; kind: "roots" | "number" | "expression"; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string; lang: Lang }) {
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
      <p id={`${id}-lu`} aria-live="polite" className={cn("min-h-6 text-sm", error ? "text-piment-700" : p?.ok === false ? "text-laterite-700" : "text-encre-3", brief && "empty:hidden")}>
        {error ?? (p ? (p.ok ? <>{t.readAs} <span className="font-mono font-semibold text-encre">{p.text}</span></> : p.text) : brief ? "" : t.readHere)}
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

export type OptionReview = { id: string; label: string; correct: boolean; why: string | null };
const LETTERS = "ABCDEFGH";

/**
 * Choix en cartes lettrées. Une fois la réponse corrigée, chaque proposition
 * garde sa place et dit pourquoi elle est juste ou fausse, y compris celles que
 * l'élève n'a pas choisies : on apprend aussi des pièges évités.
 */
function ChoiceAnswer({ choices, value, onChange, disabled, label, error, review }: { choices: { id: string; label: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean; label: string; error?: string; review?: OptionReview[] | null }) {
  const name = useId(), t = useT().correction;
  const short = choices.length > 2 && choices.every((c) => c.label.length <= 16) && !review;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold text-encre-2"><MathText>{label}</MathText></legend>
      <div className={cn("grid gap-2.5", short && "grid-cols-2")}>
        {choices.map((c, i) => {
          const r = review?.find((x) => x.id === c.id), mine = value === c.id;
          const state = r ? (r.correct ? "right" : mine ? "wrong" : "other") : mine ? "picked" : "free";
          return (
            <label key={c.id} data-choix={c.id} className={cn("flex items-start gap-3 rounded-2xl border-2 p-3 transition-[transform,background-color,border-color,box-shadow] duration-150 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-soleil-400",
              state === "free" && "cursor-pointer border-trait bg-white shadow-[0_3px_0_0_var(--color-trait)] hover:border-ndop-300 active:translate-y-0.5 active:shadow-none",
              state === "picked" && "border-ndop-500 bg-ndop-50 shadow-[0_3px_0_0_var(--color-ndop-300)]", state === "right" && "border-kola-500 bg-kola-50", state === "wrong" && "border-laterite-500 bg-laterite-50", state === "other" && "border-trait bg-craie/60")}>
              <input type="radio" name={name} value={c.id} checked={mine} disabled={disabled} onChange={() => onChange(c.id)} className="sr-only" />
              <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-xl font-display text-base font-extrabold",
                state === "right" ? "bg-kola-500 text-white" : state === "wrong" ? "bg-laterite-500 text-white" : state === "picked" ? "bg-ndop-700 text-white" : "bg-ndop-50 text-ndop-700")}>
                {state === "right" ? <Icon name="juste" size={19} /> : state === "wrong" ? <Icon name="faux" size={17} /> : LETTERS[i]}
              </span>
              <span className="min-w-0 flex-1 self-center">
                <span className="block text-[1.050rem] leading-snug font-semibold"><MathText>{c.label}</MathText></span>
                {r ? (
                  <span className="mt-1 block text-[0.950rem] leading-snug text-encre-2">
                    {r.correct ? <b className="text-kola-700">{mine ? t.optionRightMine : t.optionRight} </b> : mine ? <b className="text-laterite-700">{t.optionMine} </b> : null}
                    {r.why ? <MathText>{r.why}</MathText> : null}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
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
  /** Sans la phrase d'aide : elle est déjà donnée par le premier champ. */
  brief?: boolean;
  /** Après correction : l'explication de chaque proposition. */
  review?: OptionReview[] | null;
}) {
  const { kind, value, onChange, disabled, label, error, lang = "fr", review, brief } = props;
  if (kind === "coefficients") return <CoeffAnswer value={typeof value === "object" ? value : { a: "", b: "", c: "" }} onChange={onChange} disabled={disabled} label={label} error={error} lang={lang} />;
  if (kind === "text") return <WordAnswer value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} />;
  if (kind === "choice") return <ChoiceAnswer choices={props.choices ?? []} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} review={review} />;
  return <TextAnswer kind={kind} value={typeof value === "string" ? value : ""} onChange={onChange} disabled={disabled} label={label} error={error} lang={lang} brief={brief} />;
}

export const emptyValue = (kind: string): PartValue => (kind === "coefficients" ? { a: "", b: "", c: "" } : "");

export function isFilled(kind: string, v: PartValue): boolean {
  if (kind === "coefficients") return typeof v === "object" && !!(v.a.trim() && v.b.trim() && v.c.trim());
  return typeof v === "string" && v.trim().length > 0;
}
