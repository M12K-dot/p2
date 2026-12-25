"use client";
import { useState } from "react";
import { CardSession, SessionSummary, useBoxes } from "@/components/memo/flash-deck";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import type { Session } from "@/lib/leitner";
import { foundIn, markDone, readLog, sheetCards, writeLog, type WayLesson } from "@/lib/memo-ways";
import { Helps, LessonPicker, SortRow, WayEnd, useLesson, type WayProps } from "./parts";

/** Se tester avant de relire : une feuille blanche, puis on ouvre la leçon et on compte ce qui manquait. */
export function SheetWay({ userId, lessons, wanted, lang }: WayProps) {
  const { lesson, mine, pick } = useLesson(lessons, wanted);
  const [round, setRound] = useState(0), [busy, setBusy] = useState(false);
  return (
    <div className="space-y-5" lang={lang}>
      {busy ? null : <LessonPicker lessons={lessons} lesson={lesson} mine={mine} onPick={pick} />}
      <Sheet key={`${lesson.id}.${round}`} userId={userId} lesson={lesson} onOpen={() => setBusy(true)} onAgain={() => { setBusy(false); setRound((n) => n + 1); }} />
    </div>
  );
}

function Sheet({ userId, lesson, onOpen, onAgain }: { userId: string; lesson: WayLesson; onOpen: () => void; onAgain: () => void }) {
  const all = useT().memo.ways, t = all.tester;
  const { boxes, judge } = useBoxes(userId, lesson.cards);
  const [step, setStep] = useState<"write" | "compare" | "fill" | "end">("write");
  const [text, setText] = useState(""), [paper, setPaper] = useState(false);
  const [had, setHad] = useState<Record<string, boolean>>({}), [found, setFound] = useState<string[]>([]);
  const [before, setBefore] = useState<{ ok: number; n: number } | null>(null), [filled, setFilled] = useState<Session | null>(null);
  const cards = sheetCards(lesson.cards), missed = cards.filter((c) => had[c.id] === false), left = cards.filter((c) => had[c.id] === undefined).length, ok = cards.length - missed.length;

  const open = () => {
    const seen = paper ? [] : cards.filter((c) => foundIn(text, c.a)).map((c) => c.id);
    setFound(seen); setHad(Object.fromEntries(seen.map((id) => [id, true]))); setStep("compare"); onOpen();
  };
  const close = () => {
    for (const c of cards) judge(c.id, had[c.id]!);
    setBefore(readLog(userId).sheets[lesson.id] ?? null);
    writeLog(userId, (l) => ({ ...l, sheets: { ...l.sheets, [lesson.id]: { ok, n: cards.length } } }));
    markDone(userId, "tester"); setStep("end");
  };

  if (step === "write") return (
    <Card className="space-y-4 sm:p-6">
      <div><h2 className="text-xl font-bold">{paper ? t.paper : t.ask}</h2><p className="mt-1 text-encre-2">{paper ? t.paperText : t.hint}</p></div>
      {paper ? null : (
        <textarea aria-label={t.sheet} data-feuille value={text} onChange={(e) => setText(e.target.value)} placeholder={t.placeholder} rows={9} maxLength={4000}
          className="block w-full resize-y rounded-2xl border-2 border-ndop-200 bg-white px-4 text-base leading-8 outline-none focus:border-ndop-500 [background-image:linear-gradient(transparent_31px,var(--color-ndop-100)_31px)] [background-size:100%_32px] [background-attachment:local]" />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="lg" data-ouvrir onClick={open}>{t.open}</Button>
        <Button type="button" variant="discret" onClick={() => setPaper(!paper)}>{paper ? t.typed : t.paper}</Button>
      </div>
    </Card>
  );
  if (step === "compare") return (
    <section className="space-y-4">
      <div><h2 className="text-xl font-bold">{t.compare}</h2><p className="mt-1 text-encre-2">{t.compareText(cards.length)}</p></div>
      {text.trim() ? <blockquote className="max-h-40 overflow-y-auto rounded-2xl bg-craie-2 px-4 py-3 text-sm whitespace-pre-wrap">{text}</blockquote> : null}
      <ul className="grid gap-3 sm:grid-cols-2">{cards.map((c) => <SortRow key={c.id} card={c} value={had[c.id]} onChange={(v) => setHad({ ...had, [c.id]: v })} yes={all.had} no={all.missed} note={found.includes(c.id) ? t.seen : null} />)}</ul>
      <Button type="button" size="lg" data-finir disabled={left > 0} onClick={close}>{left ? t.left(left) : all.finish}</Button>
    </section>
  );
  if (step === "fill") return <CardSession cards={missed} peers={lesson.cards} boxes={boxes} onJudge={judge} onStop={() => setStep("end")} onEnd={(s) => { setFilled(s); setStep("end"); }} />;
  return (
    <WayEnd title={t.result(ok, cards.length)} lesson={lesson} boxes={boxes} onAgain={onAgain} againLabel={all.other}>
      {before ? <p className="text-encre-2">{t.before(before.ok, before.n)}</p> : null}
      {filled ? <SessionSummary s={filled} /> : missed.length ? (
        <><p>{t.gaps(missed.length)}</p><Button type="button" variant="soleil" data-combler onClick={() => setStep("fill")}>{t.fill}</Button></>
      ) : <p>{t.perfect}</p>}
      {missed.length ? <Helps tips={lesson.tips.slice(0, 2)} /> : null}
    </WayEnd>
  );
}
