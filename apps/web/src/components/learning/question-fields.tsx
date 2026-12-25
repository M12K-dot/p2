"use client";

import type { AnySolution } from "@p2/pedagogy";
import type { ExerciseView } from "@/server/learning/service";
import { useT } from "@/i18n/client";
import { AnswerInput, emptyValue, isFilled, type InputKind, type OptionReview, type PartValue } from "./answer-input";
import { MemoryAnswer, OrderAnswer, PairsAnswer, PointAnswer, SortAnswer } from "./card-answers";
import { BoardAnswer, boardStart, type BoardReview } from "./boards";
import { PlusAnswer, plusFilled, plusStart, type PlusReview } from "./boards-plus";
import { CopyAnswer } from "./copy-answer";
import { LabAnswer, labReady, labStart } from "./labo";
import { FigureView } from "./figure";
import { MathText } from "./math-text";

/** Énoncé et champs de réponse, communs aux leçons et aux jeux. */
export type Values = Record<string, PartValue>;
/** Ce que la correction ajoute sur place : une raison par proposition, un signe par carte. */
export type Reviewed = { options?: OptionReview[] | null; marks?: Record<string, boolean>; /** Plateau : la bonne construction, dessinée sur celle de l'élève. */ board?: { correct: boolean; solution: AnySolution }; lab?: { correct: boolean; solution: string }; point?: { correct: boolean; x: number; y: number } };
const CLASSIC = ["curve", "interval", "angles", "bars"] as const;
type AnyBoard = NonNullable<ExerciseView["board"]>;
type ClassicBoard = Extract<AnyBoard, { kind: (typeof CLASSIC)[number] }>;
const isClassic = (b: AnyBoard): b is ClassicBoard => (CLASSIC as readonly string[]).includes(b.kind);
type Q = Pick<ExerciseView, "statement" | "question" | "input" | "choices" | "parts" | "figure" | "layout" | "grid" | "lang" | "board" | "lab">;

export const initialValues = (q: Q | null): Values =>
  !q ? {} : q.parts ? Object.fromEntries(q.parts.map((p) => [p.id, emptyValue(p.input)])) : q.board ? { _: isClassic(q.board) ? boardStart(q.board) : plusStart(q.board) } : q.lab ? { _: labStart(q.lab) } : { _: emptyValue(q.input) };
export const answerOf = (q: Q, v: Values): unknown => (q.parts ? v : v._);
export function allFilled(q: Q, v: Values): boolean {
  if (q.parts) return q.parts.every((p) => isFilled(p.input, v[p.id]!));
  if (q.lab) return labReady(q.lab, String(v._ ?? ""));
  if (q.input === "order") return typeof v._ === "string" && v._.split(",").filter(Boolean).length === (q.choices?.length ?? 0);
  if (q.board && !isClassic(q.board)) return plusFilled(q.board.kind, String(v._ ?? ""));
  return isFilled(q.input, v._!);
}

export function QuestionText({ q }: { q: Q }) {
  return (
    <div lang={q.lang}>
      {q.statement ? <p className="text-[1.05rem] leading-relaxed"><MathText>{q.statement}</MathText></p> : null}
      {q.figure ? <FigureView figure={q.figure} /> : null}
      <p className="mt-2 text-[1.05rem] font-semibold"><MathText>{q.question}</MathText></p>
    </div>
  );
}

export function QuestionFields({ q, values, onChange, disabled, reviewed }: { q: Q; values: Values; onChange: (v: Values) => void; disabled: boolean; reviewed?: Reviewed }) {
  const t = useT().player;
  const text = values as Record<string, string>;
  if (q.parts && q.layout) {
    const parts = q.parts.map((p) => ({ id: p.id, label: p.label, choices: p.choices ?? [] }));
    const Cards = q.layout === "memory" ? MemoryAnswer : q.layout === "pairs" ? PairsAnswer : SortAnswer;
    return <Cards parts={parts} values={text} onChange={onChange} disabled={disabled} marks={reviewed?.marks} />;
  }
  if (q.parts) return q.parts.map((p, i) => (
    <div key={p.id} className="rounded-2xl bg-craie p-3 sm:p-4">
      <AnswerInput kind={p.input as InputKind} label={`${i + 1}. ${p.label}`} value={values[p.id]!} disabled={disabled} choices={p.choices} lang={q.lang} brief={i > 0} onChange={(v) => onChange({ ...values, [p.id]: v })} />
    </div>
  ));
  const one = (v: PartValue) => onChange({ _: v });
  if (q.board) {
    const common = { value: String(values._ ?? ""), onChange: one, disabled, lang: q.lang };
    return isClassic(q.board) ? <BoardAnswer board={q.board} {...common} {...(reviewed?.board ? { review: reviewed.board as BoardReview } : {})} /> : <PlusAnswer board={q.board} {...common} {...(reviewed?.board ? { review: reviewed.board as PlusReview } : {})} />;
  }
  if (q.layout === "copy" && q.choices) return <CopyAnswer choices={q.choices} value={String(values._ ?? "")} onChange={one} disabled={disabled} review={reviewed?.options} />;
  if (q.lab) return <LabAnswer board={q.lab} value={String(values._ ?? "")} onChange={one} disabled={disabled} lang={q.lang} {...(reviewed?.lab ? { review: reviewed.lab } : {})} />;
  if (q.input === "order") return <OrderAnswer choices={q.choices ?? []} value={String(values._ ?? "")} onChange={one} disabled={disabled} />;
  if (q.input === "point" && q.grid) return <PointAnswer grid={q.grid} value={String(values._ ?? "")} onChange={one} disabled={disabled} lang={q.lang} review={reviewed?.point} />;
  return <AnswerInput kind={q.input as InputKind} label={t.yourAnswer} value={values._!} disabled={disabled} choices={q.choices} lang={q.lang} onChange={one} review={reviewed?.options} />;
}
