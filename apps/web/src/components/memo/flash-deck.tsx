"use client";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/learning/math-text";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { BOXES, adoptBoxes, boxesOf, dueCards, judgeCard, mergeBoxes, moveCard, pickCards, readBoxes, settled, startSession, writeBoxes, type Boxes, type FlashCard, type Session } from "@/lib/leitner";
import { quizOf, sameAnswer, type Quiz } from "@/lib/recall";

/**
 * Le rangement des cartes d'un élève. `ready` reste faux tant que l'appareil n'a
 * pas été lu : avant, on ne sait pas encore quelles cartes sont dues. Si le
 * stockage est bloqué, le rangement tient en mémoire le temps de la page.
 */
export function useBoxes(userId: string, cards: readonly FlashCard[]) {
  const [boxes, setBoxes] = useState<Boxes>({});
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const mine = useRef<Boxes>({});
  const put = (next: Boxes) => { mine.current = next; setBoxes(next); setBlocked(!writeBoxes(userId, next)); };
  useEffect(() => {
    const read = readBoxes(userId), next = adoptBoxes(read, cards);
    if (next !== read) put(next); else { mine.current = next; setBoxes(next); }
    setReady(true);
    // les cartes d'une page ne changent pas pendant qu'elle est ouverte
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  // relu juste avant d'écrire : un autre onglet a pu ranger des cartes entre-temps
  const judge = (id: string, known: boolean) => put(moveCard(mergeBoxes(mine.current, readBoxes(userId)), id, known, Date.now()));
  return { boxes, ready, blocked, judge };
}

/**
 * Une séance de cartes. On cherche de tête, on répond, on voit pourquoi. La même
 * carte change de forme d'une fois à l'autre (voir lib/recall.ts). Une seule face
 * est dessinée à la fois : pas de retournement 3D, que certains téléphones
 * affichent à l'envers ou vide, et la carte grandit avec son texte.
 */
export function CardSession({ cards, peers = cards, boxes, onJudge, onStop, onEnd }: { cards: FlashCard[]; peers?: readonly FlashCard[]; boxes?: Boxes; onJudge: (id: string, known: boolean) => void; onStop: () => void; onEnd: (s: Session) => void }) {
  const t = useT().memo;
  const [s, setS] = useState(() => startSession(cards));
  const [shown, setShown] = useState(false), [typed, setTyped] = useState("");
  /** Réponse donnée à une question fermée ; null pour une carte retournée. */
  const [said, setSaid] = useState<{ text: string; ok: boolean } | null>(null);
  const face = useRef<HTMLDivElement & HTMLButtonElement>(null), moved = useRef(false);
  const card = s.queue[0], misses = s.missed[card?.id ?? ""] ?? 0, turn = `${s.queue.length}.${card?.id}.${misses}`;
  const quiz = useMemo<Quiz>(() => (card ? quizOf(card, peers, { box: boxes?.[card.id]?.b ?? null, turn: s.first + s.later + Object.values(s.missed).reduce((a, b) => a + b, 0), back: misses > 0 }) : { way: "carte" }),
    // une question se tire une fois par passage : elle ne change pas pendant qu'on y répond
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turn]);
  // le clavier et les lecteurs d'écran suivent la carte
  useEffect(() => { if (moved.current) face.current?.focus({ preventScroll: true }); }, [turn, shown]);
  if (!card) return null;
  const judge = (known: boolean) => {
    moved.current = true;
    onJudge(card.id, known);
    const next = judgeCard(s, known);
    setS(next); setShown(false); setSaid(null); setTyped("");
    if (!next.queue.length) onEnd(next);
  };
  const reply = (text: string, ok: boolean) => { moved.current = true; setSaid({ text, ok }); setShown(true); };
  const box = "flex w-full animate-carte flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-4 px-5 py-5 text-center";
  const back = misses > 0, big = "max-w-full font-display leading-tight font-bold break-words";
  const size = (x: string) => (x.length > 40 ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl");
  const head = (
    <>
      <span className="text-sm text-ndop-100">{back ? t.again : card.skill}</span>
      {card.ask || card.label ? <span className="text-sm font-semibold text-soleil-300">{card.ask ?? card.label}</span> : null}
    </>
  );
  const cue = quiz.way === "envers" ? card.a : card.q;
  const option = "min-h-13 w-full rounded-2xl border-2 border-encre/15 bg-white px-4 py-2.5 text-left leading-snug font-semibold break-words hover:border-ndop-400";
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-encre-3"><span>{t.progress(settled(s), s.total)}</span><button type="button" onClick={onStop} className="min-h-10 px-2 underline underline-offset-2 hover:text-encre">{t.stop}</button></div>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-craie-2"><div className="h-full rounded-full bg-kola-500 transition-[width] duration-300" style={{ width: `${(settled(s) / s.total) * 100}%` }} /></div>
      </div>
      {shown ? (
        <div key={`${turn}.verso`} ref={face} tabIndex={-1} data-carte="verso" className={cn(box, "min-h-56 bg-white outline-none", said ? (said.ok ? "border-kola-500" : "border-laterite-500") : "border-soleil-400")}>
          {said ? <p data-verdict={said.ok ? "juste" : "faux"} className={cn("font-semibold", said.ok ? "text-kola-700" : "text-laterite-700")}>{said.ok ? t.right : <>{t.wrong} <span className="font-normal text-encre-2">{t.youSaid} <MathText>{said.text}</MathText></span></>}</p> : null}
          <span className="max-w-full text-sm break-words text-encre-3">{card.ask ? `${card.ask} : ` : ""}<MathText>{card.q}</MathText></span>
          <span className={cn(big, size(card.a), "text-ndop-700")}><MathText>{card.a}</MathText></span>
          {card.why ? <span className="max-w-md leading-snug text-encre-2"><MathText>{card.why}</MathText></span> : null}
          {(back || said?.ok === false) && card.tip && !card.why ? <span className="mt-1 max-w-md rounded-xl bg-soleil-100 px-3 py-2 text-sm leading-snug font-semibold text-encre"><MathText>{card.tip}</MathText></span> : null}
        </div>
      ) : quiz.way === "carte" ? (
        <button key={`${turn}.recto`} ref={face} type="button" onClick={() => { moved.current = true; setShown(true); }} data-carte="recto" className={cn(box, "motif-ndop min-h-56 border-ndop-300 text-white")}>
          {head}
          <span className={cn(big, size(cue))}><MathText>{cue}</MathText></span>
          <span className="inline-flex items-center gap-2 rounded-full bg-soleil-400 px-3 py-1 text-sm font-semibold text-encre"><Icon name="retourner" size={16} />{t.flip}</span>
        </button>
      ) : (
        <div key={`${turn}.recto`} ref={face} tabIndex={-1} data-carte={quiz.way} className={cn(box, "motif-ndop min-h-36 border-ndop-300 text-white outline-none")}>
          {quiz.way === "envers" ? <span className="text-sm text-ndop-100">{card.skill}</span> : head}
          <span className={cn(big, size(cue))}><MathText>{cue}</MathText></span>
          {quiz.way === "vrai" ? <span className={cn(big, "text-xl text-soleil-300 sm:text-2xl")}><MathText>{`→ ${quiz.shown}`}</MathText></span> : null}
        </div>
      )}
      {shown ? (
        said && (said.ok || quiz.way !== "ecrire") ? <button type="button" data-suite onClick={() => judge(said.ok)} className="min-h-13 w-full rounded-2xl bg-ndop-700 px-3 font-semibold text-white hover:bg-ndop-800">{t.next}</button> : (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => judge(false)} data-ratee className="min-h-13 rounded-2xl border-2 border-laterite-500 bg-laterite-50 px-3 font-semibold text-laterite-700 hover:bg-laterite-100">{t.missed}</button>
            <button type="button" data-suite onClick={() => judge(true)} className="min-h-13 rounded-2xl bg-kola-500 px-3 font-semibold text-white hover:bg-kola-600">{said ? t.wasRight : t.knew}</button>
          </div>
        )
      ) : quiz.way === "carte" ? <p className="flex min-h-13 items-center justify-center text-center text-sm text-encre-3">{t.thinkFirst}</p>
      : quiz.way === "ecrire" ? (
        <form data-ecrire className="space-y-2.5" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) reply(typed.trim(), sameAnswer(typed, card.a)); }}>
          <label className="block"><span className="mb-1 block font-semibold">{t.write}</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={40} className="h-13 w-full rounded-2xl border-2 border-encre/15 bg-white px-4 text-lg font-semibold" /></label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" data-sais-pas onClick={() => { moved.current = true; setShown(true); }} className="min-h-13 rounded-2xl border-2 border-encre/15 bg-white px-3 font-semibold hover:border-ndop-400">{t.dontKnow}</button>
            <button type="submit" disabled={!typed.trim()} className="min-h-13 rounded-2xl bg-ndop-700 px-3 font-semibold text-white enabled:hover:bg-ndop-800 disabled:opacity-50">{t.checkIt}</button>
          </div>
        </form>
      ) : quiz.way === "vrai" ? (
        <div role="group" aria-label={t.trueOrFalse} className="space-y-2.5">
          <p className="font-semibold">{t.trueOrFalse}</p>
          <div className="grid grid-cols-2 gap-3">{([true, false] as const).map((v) => <button key={String(v)} type="button" data-option onClick={() => reply(v ? t.yes : t.no, v === quiz.good)} className="min-h-13 rounded-2xl border-2 border-encre/15 bg-white px-3 font-semibold hover:border-ndop-400">{v ? t.yes : t.no}</button>)}</div>
        </div>
      ) : (
        <div role="group" aria-label={quiz.way === "choix" ? t.choose : t.chooseCue} className="space-y-2.5">
          <p className="font-semibold">{quiz.way === "choix" ? t.choose : t.chooseCue}</p>
          <div className="grid gap-2.5 sm:grid-cols-2">{quiz.options.map((o) => <button key={o} type="button" data-option onClick={() => reply(o, o === quiz.good)} className={option}><MathText>{o}</MathText></button>)}</div>
        </div>
      )}
    </div>
  );
}

export type LessonLink = { href: string; title: string; open: boolean };
/** Où reprendre une compétence : sa leçon, et l'exercice qui la fait pratiquer. */
export function LessonLinks({ lesson }: { lesson: LessonLink }) {
  const t = useT().memo, link = "inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-xl border-2 border-trait bg-white px-3 py-1.5 text-sm font-semibold hover:border-ndop-400";
  return (
    <span className="flex flex-wrap gap-2">
      <Link href={lesson.href} data-lecon-lien className={link}><span className="shrink-0 text-ndop-600"><Icon name="lien" size={18} /></span><span className="min-w-0">{lesson.open ? t.reread(lesson.title) : t.unlock(lesson.title)}</span></Link>
      {lesson.open ? <Link href={`${lesson.href}#entrainement`} className={link}>{t.practise}</Link> : null}
    </span>
  );
}

/** Bilan d'une séance : ce qui est su, ce qui reste, avec la réponse sous les yeux et la leçon à rouvrir. */
export function SessionSummary({ s, lessons }: { s: Session; lessons?: Record<string, LessonLink> }) {
  const t = useT().memo, again = [...new Set(s.left.map((c) => c.of ?? ""))].flatMap((id) => lessons?.[id] ?? []);
  return (
    <div role="status" className="space-y-3 rounded-2xl border-2 border-kola-100 bg-kola-50 px-4 py-3">
      <p className="font-semibold text-kola-700">{t.finished(s.first, s.later, s.left.length)}</p>
      {s.left.length ? (
        <ul className="space-y-2">{s.left.map((c) => <li key={c.id} className="rounded-xl bg-white px-3 py-2 leading-snug"><span className="text-encre-2"><MathText>{c.q}</MathText></span> <b className="text-ndop-800"><MathText>{`→ ${c.a}`}</MathText></b></li>)}</ul>
      ) : null}
      {again.slice(0, 3).map((l) => <LessonLinks key={l.href} lesson={l} />)}
    </div>
  );
}

export type DeckGroup = { id: string; label: string; skills: string[] };
/** Ce que l'élève choisit de revoir : tout, un genre de carte, ou un chapitre. */
const KINDS = { sens: ["s", "q"], erreurs: ["p"], exemples: ["e"] } as const;
const inFocus = (c: FlashCard, focus: string, groups: readonly DeckGroup[]) =>
  !focus || (Object.hasOwn(KINDS, focus) ? (KINDS[focus as keyof typeof KINDS] as readonly string[]).includes(c.kind ?? "") : groups.some((g) => g.id === focus && g.skills.includes(c.of ?? "")));

export function FlashDeck({ userId, cards, compact = false, groups = [], lessons }: { userId: string; cards: FlashCard[]; compact?: boolean; groups?: DeckGroup[]; lessons?: Record<string, LessonLink> }) {
  const t = useT().memo, max = compact ? 8 : 12, focusId = useId();
  const { boxes, ready, blocked, judge } = useBoxes(userId, cards);
  const [run, setRun] = useState<{ n: number; cards: FlashCard[] } | null>(null);
  const [last, setLast] = useState<Session | null>(null), [focus, setFocus] = useState("");
  const recent = useRef(new Set<string>());
  const mine = useMemo(() => cards.filter((c) => inFocus(c, focus, groups)), [cards, focus, groups]);
  const due = useMemo(() => dueCards(mine, boxes, Date.now()), [mine, boxes]);
  const counts = useMemo(() => boxesOf(cards, boxes), [cards, boxes]);
  const start = () => { setLast(null); setRun({ n: (run?.n ?? 0) + 1, cards: pickCards(mine, boxes, Date.now(), max, recent.current) }); };

  if (run && !last) return (
    <CardSession key={run.n} cards={run.cards} peers={cards} boxes={boxes} onStop={() => setRun(null)} onEnd={setLast}
      onJudge={(id, known) => { recent.current.add(id); judge(id, known); }} />
  );
  return (
    <div className="space-y-4">
      {last ? <SessionSummary s={last} lessons={lessons} /> : null}
      {groups.length ? (
        <div>
          <label htmlFor={focusId} className="mb-1 block text-sm font-semibold text-encre-3">{t.focus.label}</label>
          <select id={focusId} data-focus value={focus} onChange={(e) => { setFocus(e.target.value); setLast(null); setRun(null); }} className="h-12 w-full min-w-0 rounded-2xl border-2 border-encre/15 bg-white px-3 text-base font-semibold hover:border-ndop-400">
            <option value="">{t.focus.all}</option>
            <optgroup label={t.focus.kinds}>{(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => <option key={k} value={k}>{t.focus[k]}</option>)}</optgroup>
            <optgroup label={t.focus.chapters}>{groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</optgroup>
          </select>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant={compact ? "contour" : "primaire"} size={compact ? "md" : "lg"} data-cartes disabled={!ready || !mine.length} onClick={start}><Icon name="memo" size={20} />{!ready ? t.opening : due.length ? t.start(Math.min(due.length, max)) : t.startAnyway}</Button>
        {ready && !due.length ? <p className="text-sm text-encre-3">{t.allDone}</p> : null}
      </div>
      {blocked ? <p className="text-sm font-semibold text-laterite-700">{t.blocked}</p> : null}
      {compact ? null : (
        <div>
          <ol className="grid grid-cols-5 gap-2" aria-label={t.boxesAria}>
            {counts.map((n, i) => (
              <li key={i} className="flex flex-col items-center gap-1 text-center">
                <Calebasse fill={cards.length ? n / cards.length : 0} n={i + 1} />
                <span className="font-display text-lg font-bold tabular-nums">{ready ? n : "·"}</span>
                <span className="text-xs leading-tight text-encre-3">{i ? t.every(BOXES[i]!) : t.toLearn}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-encre-3">{t.onDevice}</p>
        </div>
      )}
    </div>
  );
}
/** Une calebasse qui se remplit : la part des cartes rangées à cette étape. */
export function Calebasse({ fill, n }: { fill: number; n: number }) {
  const h = Math.round(34 * Math.min(1, Math.max(fill, fill > 0 ? 0.180 : 0)));
  return (
    <svg viewBox="0 0 56 60" className={cn("w-12 sm:w-14")} aria-hidden>
      <defs><clipPath id={`cal-${n}`}><path d="M23 4h10v9c0 4 3 6 6.500 9A19 19 0 1 1 16.500 22C20 19 23 17 23 13Z" /></clipPath></defs>
      <path d="M23 4h10v9c0 4 3 6 6.500 9A19 19 0 1 1 16.500 22C20 19 23 17 23 13Z" fill="var(--color-craie-2)" />
      <rect x="6" y={55 - h} width="44" height={h} fill="var(--color-soleil-400)" clipPath={`url(#cal-${n})`} />
      <path d="M23 4h10v9c0 4 3 6 6.500 9A19 19 0 1 1 16.500 22C20 19 23 17 23 13Z" fill="none" stroke="var(--color-laterite-700)" strokeWidth="2.500" />
      <path d="M12 34l5 5 5-5 5 5 5-5 5 5 5-5" fill="none" stroke="var(--color-laterite-700)" strokeWidth="1.800" strokeLinejoin="round" />
    </svg>
  );
}
