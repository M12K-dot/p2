"use client";
import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import { MathText } from "@/components/learning/math-text";
import { MemoTips } from "@/components/memo/memo-skill";
import { LessonLinks } from "@/components/memo/flash-deck";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import type { Boxes, FlashCard } from "@/lib/leitner";
import { daysAgo, planOf, ranked, readLog, type Way, type WayLesson } from "@/lib/memo-ways";
import type { MemoSkill } from "@/server/memo/service";

/** Pièces communes aux cinq activités du Carnet mémo. */
export type WayProps = { userId: string; lessons: WayLesson[]; wanted: string | null; lang: "fr" | "en" };

/** La leçon travaillée : celle du lien, sinon la mieux placée pour cet élève. */
export function useLesson(lessons: WayLesson[], wanted: string | null) {
  const [id, setId] = useState(() => wanted ?? ranked(lessons)[0]!.id);
  const [mine, setMine] = useState(wanted !== null);
  return { lesson: lessons.find((l) => l.id === id) ?? lessons[0]!, mine, pick: (next: string) => { setId(next); setMine(true); } };
}

export function LessonSelect({ lessons, value, onPick, label }: { lessons: WayLesson[]; value: string; onPick: (id: string) => void; label: string }) {
  const t = useT().memo.ways, id = useId();
  const chapters = [...new Set(lessons.map((l) => l.slug))];
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-encre-3">{label}</label>
      <select id={id} data-lecon value={value} onChange={(e) => onPick(e.target.value)} className="h-12 w-full min-w-0 rounded-2xl border-2 border-encre-3/80 bg-white px-3 text-base font-semibold hover:border-ndop-700">
        {chapters.map((c) => (
          <optgroup key={c} label={lessons.find((l) => l.slug === c)!.chapter}>
            {lessons.filter((l) => l.slug === c).map((l) => <option key={l.id} value={l.id}>{l.name}{l.due ? ` · ${t.dueTag}` : ""}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

/** Choix de la leçon, et pourquoi celle-ci est proposée. */
export function LessonPicker({ lessons, lesson, mine, onPick }: { lessons: WayLesson[]; lesson: WayLesson; mine: boolean; onPick: (id: string) => void }) {
  const t = useT().memo.ways;
  const why = mine ? null : lesson.due ? t.why.due : lesson.mastery !== null ? t.why.weak(Math.round(lesson.mastery * 100)) : t.why.first;
  return (
    <div className="space-y-1.5">
      <LessonSelect lessons={lessons} value={lesson.id} onPick={onPick} label={t.choose} />
      {why ? <p className="text-sm text-encre-3">{why}</p> : null}
    </div>
  );
}

/** Une carte à ranger soi-même : question, réponse, et deux boutons qui restent changeables. */
export function SortRow({ card, value, onChange, yes, no, note }: { card: FlashCard; value: boolean | undefined; onChange: (v: boolean) => void; yes: string; no: string; note?: string | null }) {
  const button = "min-h-11 flex-1 rounded-xl border-2 px-3 font-semibold";
  return (
    <li className="space-y-2.5 rounded-2xl border border-trait bg-white p-3.5">
      <p className="leading-snug break-words"><span className="block text-encre-2">{card.ask ? `${card.ask} : ` : ""}<MathText>{card.q}</MathText></span><b className="text-lg text-ndop-800"><MathText>{card.a}</MathText></b>{card.why ? <span className="mt-1 block text-sm text-encre-2"><MathText>{card.why}</MathText></span> : null}</p>
      {note ? <p className="text-sm font-semibold text-kola-700">{note}</p> : null}
      <div className="flex gap-2">
        <button type="button" data-oui aria-pressed={value === true} onClick={() => onChange(true)} className={cn(button, value === true ? "border-kola-500 bg-kola-500 text-white" : "border-trait bg-white hover:border-kola-500")}>{yes}</button>
        <button type="button" data-non aria-pressed={value === false} onClick={() => onChange(false)} className={cn(button, value === false ? "border-laterite-500 bg-laterite-500 text-white" : "border-trait bg-white hover:border-laterite-500")}>{no}</button>
      </div>
    </li>
  );
}

/** Fin d'activité : le résultat, quand la leçon revient, et la suite. */
export function WayEnd({ title, children, lesson, boxes, onAgain, againLabel }: { title: string; children?: ReactNode; lesson?: WayLesson; boxes?: Boxes; onAgain: () => void; againLabel?: string }) {
  const t = useT().memo.ways, plan = lesson && boxes ? planOf(lesson, boxes, Date.now()) : null;
  return (
    <Card className="space-y-4 border-2 border-kola-100 sm:p-6" role="status">
      <h2 className="text-2xl leading-tight font-bold">{title}</h2>
      {children}
      {plan ? <p className="text-sm font-semibold text-encre-2">{t.comesBack(plan.next)}</p> : null}
      {lesson?.lesson ? <LessonLinks lesson={lesson.lesson} /> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="button" data-encore onClick={onAgain}>{againLabel ?? t.again}</Button>
        <Link href="/eleve/memo" className={buttonClass("contour")}>{t.toBook}</Link>
      </div>
    </Card>
  );
}

export function Helps({ tips }: { tips: WayLesson["tips"] }) {
  const t = useT().memo.ways;
  return <div className="space-y-2.5 rounded-2xl border-2 border-soleil-300 bg-soleil-100/50 p-4"><p className="font-semibold text-soleil-700">{t.helps}</p><MemoTips tips={tips as MemoSkill["tips"]} /></div>;
}

/** « Faite hier » : ce que l'élève a déjà utilisé, lu sur l'appareil. */
export function WayDone({ userId, way }: { userId: string; way: Way }) {
  const t = useT().memo.ways;
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => { setAt(readLog(userId).done[way]?.at ?? null); }, [userId, way]);
  if (at === null) return null;
  const d = daysAgo(at, Date.now());
  return <span className="rounded-[var(--radius-pill)] bg-kola-100 px-2.5 py-0.5 text-xs font-semibold text-kola-700">{d === 0 ? t.doneToday : d === 1 ? t.doneYesterday : t.doneAgo(d)}</span>;
}
