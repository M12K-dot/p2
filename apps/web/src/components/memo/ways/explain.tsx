"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { MathText } from "@/components/learning/math-text";
import { useBoxes } from "@/components/memo/flash-deck";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { pickCards, type FlashCard } from "@/lib/leitner";
import { markDone, talkCards, type WayLesson } from "@/lib/memo-ways";
import { Helps, LessonPicker, SortRow, WayEnd, useLesson, type WayProps } from "./parts";

const SECONDS = 60, POINTS = 5;
/** Expliquer à voix haute : une minute pour enseigner une leçon, et on repère où ça bloque. Aucun micro : rien n'est enregistré. */
export function ExplainWay({ userId, lessons, wanted, lang }: WayProps) {
  const { lesson, mine, pick } = useLesson(lessons, wanted);
  const [busy, setBusy] = useState(false), [round, setRound] = useState(0);
  return (
    <div className="space-y-5" lang={lang}>
      {busy ? null : <LessonPicker lessons={lessons} lesson={lesson} mine={mine} onPick={pick} />}
      <Talk key={`${lesson.id}.${round}`} userId={userId} lesson={lesson} onBusy={() => setBusy(true)} onOther={() => { setBusy(false); setRound((n) => n + 1); }} />
    </div>
  );
}

function Talk({ userId, lesson, onBusy, onOther }: { userId: string; lesson: WayLesson; onBusy: () => void; onOther: () => void }) {
  const all = useT().memo.ways, t = all.expliquer;
  const { boxes, ready, judge } = useBoxes(userId, lesson.cards);
  const [step, setStep] = useState<"who" | "talk" | "check" | "end">("who"), [who, setWho] = useState(0);
  const [points, setPoints] = useState<FlashCard[]>([]), [stuck, setStuck] = useState<string[]>([]), [said, setSaid] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    if (step !== "talk") return;
    const from = Date.now(), id = setInterval(() => setLeft(Math.max(0, SECONDS - Math.floor((Date.now() - from) / 1000))), 250);
    return () => clearInterval(id);
  }, [step]);
  // les points les moins sûrs de l'élève d'abord ; à la deuxième fois, les mêmes
  const talk = (list: FlashCard[]) => { setPoints(list); setStuck([]); setSaid({}); setLeft(SECONDS); setStep("talk"); onBusy(); };
  const check = () => { setSaid(Object.fromEntries(stuck.map((id) => [id, false]))); setStep("check"); };
  const close = () => { for (const c of points) judge(c.id, said[c.id]!); markDone(userId, "expliquer"); setStep("end"); };
  const missing = points.filter((c) => said[c.id] === undefined).length, forgot = points.filter((c) => said[c.id] === false), ok = points.length - forgot.length;

  if (step === "who") return (
    <Card className="space-y-4 sm:p-6">
      <h2 className="text-xl font-bold">{t.who}</h2>
      <div className="grid gap-2.5" role="group">
        {t.audience.map((a, i) => (
          <button key={a.name} type="button" data-public aria-pressed={who === i} onClick={() => setWho(i)} className={cn("rounded-2xl border-2 px-4 py-3 text-left", who === i ? "border-ndop-700 bg-ndop-50" : "border-encre-3/80 bg-white hover:border-ndop-700")}><b className="block">{a.name}</b><span className="text-sm text-encre-2">{a.rule}</span></button>
        ))}
      </div>
      <Button type="button" size="lg" data-parler disabled={!ready} onClick={() => talk(talkCards(lesson.cards, (left, n) => pickCards(left, boxes, Date.now(), n), POINTS))}>{t.start}</Button>
    </Card>
  );
  if (step === "talk") return (
    <section className="space-y-4">
      <div className="tableau flex items-center gap-4 rounded-[var(--radius-card)] p-4 sm:p-5">
        {/* la minute qui passe : un cadran que la craie referme */}
        <svg viewBox="0 0 56 56" aria-hidden className="size-14 shrink-0 -rotate-90"><circle cx="28" cy="28" r="23" fill="none" stroke="var(--color-tableau-2)" strokeWidth="6" /><circle cx="28" cy="28" r="23" fill="none" stroke="var(--color-craie-jaune)" strokeWidth="6" pathLength="1" strokeDasharray={`${left / SECONDS} 1`} /></svg>
        <div className="min-w-0"><h2 className="text-xl leading-tight font-bold">{lesson.name}</h2><p className="mt-1 text-sm text-craie-blanche/85">{t.audience[who]!.rule}</p><p className="mt-1 font-semibold text-craie-jaune tabular-nums" role="timer">{left ? t.left(left) : t.minute}</p></div>
      </div>
      <div><h3 className="text-lg font-bold">{t.points}</h3><p className="text-encre-2">{t.pointsText}</p></div>
      <ul className="space-y-2.5">
        {points.map((c) => { const open = stuck.includes(c.id); return (
          <li key={c.id}><button type="button" data-bloque aria-expanded={open} disabled={open} onClick={() => setStuck([...stuck, c.id])} className={cn("flex min-h-13 w-full items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left", open ? "border-soleil-500 bg-soleil-100" : "border-encre-3/80 bg-white hover:border-ndop-700")}>
            <span className="min-w-0 flex-1 leading-snug font-semibold break-words">{c.kind === "p" ? <span className="block text-sm text-laterite-700">{c.ask}</span> : null}<MathText>{c.q}</MathText>{open ? <span className="mt-0.5 block text-ndop-800"><MathText>{`→ ${c.a}`}</MathText></span> : null}</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-soleil-700"><Icon name="indice" size={18} />{open ? null : t.stuck}</span>
          </button></li>
        ); })}
      </ul>
      <Button type="button" size="lg" data-fini onClick={check}>{t.end}</Button>
    </section>
  );
  if (step === "check") return (
    <section className="space-y-4">
      <div><h2 className="text-xl font-bold">{t.check}</h2><p className="mt-1 text-encre-2">{t.checkText}</p></div>
      <ul className="grid gap-3 sm:grid-cols-2">{points.map((c) => <SortRow key={c.id} card={c} value={said[c.id]} onChange={(v) => setSaid({ ...said, [c.id]: v })} yes={t.said} no={t.notSaid} note={stuck.includes(c.id) ? t.stuckOn : null} />)}</ul>
      <Button type="button" size="lg" data-finir disabled={missing > 0} onClick={close}>{missing ? all.tester.left(missing) : all.finish}</Button>
    </section>
  );
  return (
    <WayEnd title={t.result(ok, points.length)} lesson={lesson} boxes={boxes} onAgain={() => (forgot.length ? talk(points) : onOther())} againLabel={forgot.length ? t.second : all.other}>
      <p>{forgot.length ? t.again : t.perfect}</p>
      {forgot.length ? <><ul className="space-y-2">{forgot.map((c) => <li key={c.id} className="rounded-xl bg-craie-2 px-3 py-2 leading-snug"><MathText>{c.q}</MathText> <b className="text-ndop-800"><MathText>{`→ ${c.a}`}</MathText></b></li>)}</ul><Helps tips={lesson.tips.slice(0, 2)} /></> : null}
    </WayEnd>
  );
}
