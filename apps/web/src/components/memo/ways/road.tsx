"use client";
import { useEffect, useState } from "react";
import { MathText } from "@/components/learning/math-text";
import { useBoxes } from "@/components/memo/flash-deck";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { pickCards } from "@/lib/leitner";
import { PLACES, PLACE_MAX, markDone, readLog, shuffled, writeLog, type WayLesson } from "@/lib/memo-ways";
import type { Route } from "@/server/memo/ways";
import { Helps, LessonPicker, WayEnd, useLesson, type WayProps } from "./parts";
import { RoadScene } from "./road-scene";

/** Ce qu'on pose à un endroit : une ligne de méthode, ou la réponse d'une carte (avec sa question). */
type Stop = { cue: string | null; text: string; card: string | null };

/** Le chemin de l'école : une étape par endroit, puis on refait le trajet de mémoire. */
export function RoadWay({ userId, lessons, wanted, lang, routes }: WayProps & { routes: Record<string, Route> }) {
  const { lesson, mine, pick } = useLesson(lessons, wanted);
  const [busy, setBusy] = useState(false), [round, setRound] = useState(0);
  return (
    <div className="space-y-5" lang={lang}>
      {busy ? null : <LessonPicker lessons={lessons} lesson={lesson} mine={mine} onPick={pick} />}
      <Walk key={`${lesson.id}.${round}`} userId={userId} lesson={lesson} route={routes[lesson.id] ?? null} onBusy={() => setBusy(true)} onOther={() => { setBusy(false); setRound((n) => n + 1); }} />
    </div>
  );
}

function Walk({ userId, lesson, route, onBusy, onOther }: { userId: string; lesson: WayLesson; route: Route | null; onBusy: () => void; onOther: () => void }) {
  const all = useT().memo.ways, t = all.chemin;
  const { boxes, ready, judge } = useBoxes(userId, lesson.cards);
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => { setNames(readLog(userId).places); }, [userId]);
  const [step, setStep] = useState<"places" | "put" | "walk" | "order" | "end">("places"), [at, setAt] = useState(0), [shown, setShown] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]), [goal, setGoal] = useState<string[]>([]), [tiles, setTiles] = useState<{ text: string; used: boolean }[]>([]);
  const [missed, setMissed] = useState<number[]>([]), [slips, setSlips] = useState(0), [wrong, setWrong] = useState<number | null>(null);
  const place = (i: number) => names[i]?.trim() || t.places[i]!;
  const n = stops.length, here = stops[at];

  const start = () => {
    writeLog(userId, (l) => ({ ...l, places: names }));
    const list: Stop[] = route ? route.learn.lines.slice(0, PLACES).map((text) => ({ cue: null, text, card: null }))
      : pickCards(lesson.cards.filter((c) => c.short), boxes, Date.now(), PLACES).map((c) => ({ cue: c.ask ? `${c.ask} : ${c.q}` : c.q, text: c.a, card: c.id }));
    setStops(list); setAt(0); setShown(false); setMissed([]); setSlips(0); setWrong(null); setStep("put"); onBusy();
  };
  const placed = () => { if (at + 1 < n) setAt(at + 1); else { setAt(0); setShown(false); setStep("walk"); } };
  const recall = (ok: boolean) => {
    if (here!.card) judge(here!.card, ok);
    if (!ok) setMissed([...missed, at]);
    setShown(false);
    if (at + 1 < n) { setAt(at + 1); return; }
    const lines = route ? route.replay.lines.slice(0, PLACES) : stops.map((s) => s.text);
    let mixed = shuffled(lines);
    if (mixed.every((x, i) => x === lines[i])) mixed = [...mixed.slice(1), mixed[0]!];
    setGoal(lines); setTiles(mixed.map((text) => ({ text, used: false }))); setAt(0); setStep("order");
  };
  const tap = (i: number) => {
    if (tiles[i]!.text !== goal[at]) { setSlips(slips + 1); setWrong(i); return; }
    setWrong(null); setTiles(tiles.map((x, k) => (k === i ? { ...x, used: true } : x)));
    if (at + 1 < goal.length) setAt(at + 1); else { markDone(userId, "chemin"); setStep("end"); }
  };
  const sign = "rounded-2xl border-2 px-4 py-3 text-lg leading-snug font-semibold break-words";

  if (step === "places") return (
    <Card className="space-y-4 sm:p-6">
      <RoadScene active={null} count={PLACES} />
      <div><h2 className="text-xl font-bold">{t.mine}</h2><p className="mt-1 text-encre-2">{t.mineText}</p></div>
      <ol className="grid gap-2.5 sm:grid-cols-2">
        {t.places.map((p, i) => <li key={i}><label className="flex items-center gap-2.5"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ndop-700 font-display text-sm font-bold text-white">{i + 1}</span><span className="sr-only">{t.place(i + 1)}</span>
          <input data-endroit value={names[i] ?? ""} placeholder={p} maxLength={PLACE_MAX} onChange={(e) => setNames(Array.from({ length: PLACES }, (_, k) => (k === i ? e.target.value : names[k] ?? "")))} className="h-12 w-full min-w-0 rounded-2xl border-2 border-trait bg-white px-3 text-base outline-none focus:border-ndop-500" /></label></li>)}
      </ol>
      <Button type="button" size="lg" data-poser disabled={!ready} onClick={start}>{t.start}</Button>
    </Card>
  );
  if (step === "put") return (
    <Card className="space-y-4 sm:p-6">
      <RoadScene active={at} count={n} />
      {route ? <p className="rounded-2xl bg-craie-2 px-4 py-3 font-semibold"><MathText>{route.learn.goal}</MathText></p> : null}
      <h2 className="text-xl font-bold">{t.put(place(at))}</h2>
      <div className={cn(sign, "border-soleil-500 bg-soleil-100")}>{here!.cue ? <span className="block text-base font-normal text-encre-2"><MathText>{here!.cue}</MathText></span> : null}<MathText>{here!.text}</MathText></div>
      <p className="text-encre-2">{t.putText}</p>
      <Button type="button" size="lg" data-pose onClick={placed}>{t.placed}</Button>
    </Card>
  );
  if (step === "walk") return (
    <Card className="space-y-4 sm:p-6">
      <RoadScene active={at} count={n} />
      <h2 className="text-xl font-bold">{t.walk}</h2>
      {route ? <p className="text-encre-2"><MathText>{route.learn.goal}</MathText></p> : null}
      <p className="text-lg font-semibold">{t.walkAsk(place(at))}</p>
      {here!.cue ? <p className="text-encre-2"><MathText>{here!.cue}</MathText></p> : null}
      {shown ? (
        <><div className={cn(sign, "border-soleil-500 bg-soleil-100")} aria-live="polite"><MathText>{here!.text}</MathText></div>
          <div className="grid grid-cols-2 gap-3"><button type="button" data-non onClick={() => recall(false)} className="min-h-13 rounded-2xl border-2 border-laterite-500 bg-laterite-50 px-3 font-semibold text-laterite-700">{all.missed}</button><button type="button" data-oui onClick={() => recall(true)} className="min-h-13 rounded-2xl bg-kola-500 px-3 font-semibold text-white">{all.had}</button></div></>
      ) : <Button type="button" size="lg" data-regarder onClick={() => setShown(true)}>{t.look}</Button>}
    </Card>
  );
  if (step === "order") return (
    <Card className="space-y-4 sm:p-6">
      <RoadScene active={at} count={goal.length} />
      <div><h2 className="text-xl font-bold">{t.order}</h2><p className="mt-1 text-encre-2">{route ? t.orderSteps : t.orderCards}</p></div>
      {route ? <p className="rounded-2xl bg-craie-2 px-4 py-3 font-semibold"><MathText>{route.replay.goal}</MathText></p> : null}
      <ol className="space-y-1.5" aria-live="polite">{goal.slice(0, at).map((x, i) => <li key={i} className="flex gap-3 rounded-xl bg-kola-50 px-3 py-2 font-semibold"><span className="text-kola-700">{i + 1}</span><span className="min-w-0 break-words"><MathText>{x}</MathText></span></li>)}</ol>
      <p className="font-semibold">{t.here(place(at))}{!route && stops[at]?.cue ? <span className="block font-normal text-encre-2"><MathText>{stops[at]!.cue!}</MathText></span> : null}</p>
      <div className="grid gap-2">{tiles.map((x, i) => x.used ? null : <button key={i} type="button" data-ligne={x.text} onClick={() => tap(i)} className={cn("min-h-12 rounded-2xl border-2 px-4 py-2 text-left leading-snug font-semibold break-words", wrong === i ? "border-laterite-500 bg-laterite-50" : "border-soleil-500 bg-soleil-100 hover:bg-soleil-300")}><MathText>{x.text}</MathText></button>)}</div>
      <p role="status" className="min-h-6 text-sm font-semibold text-laterite-700">{wrong !== null ? t.wrong : ""}</p>
    </Card>
  );
  return (
    <WayEnd title={t.result(n - missed.length, n)} {...(route ? {} : { lesson, boxes })} onAgain={onOther} againLabel={all.other}>
      <p>{slips ? t.slips(slips) : t.clean}</p>
      {route?.method ? <p className="rounded-2xl border-l-4 border-ndop-500 bg-craie-2 px-4 py-3"><b className="block text-sm text-ndop-700">{t.method}</b><MathText>{route.method}</MathText></p> : null}
      <p className="text-encre-2">{t.tomorrow}</p>
      {missed.length ? <Helps tips={lesson.tips.slice(0, 2)} /> : null}
    </WayEnd>
  );
}
