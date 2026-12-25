"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/learning/math-text";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { BOXES, adoptBoxes, boxesOf, dueCards, judgeCard, mergeBoxes, moveCard, pickCards, readBoxes, settled, startSession, writeBoxes, type Boxes, type FlashCard, type Session } from "@/lib/leitner";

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
 * Une séance de cartes à retourner. On cherche de tête, on retourne, on se juge.
 * Une seule face est dessinée à la fois : pas de retournement 3D, que certains
 * téléphones affichent à l'envers ou vide, et la carte grandit avec son texte.
 */
export function CardSession({ cards, onJudge, onStop, onEnd }: { cards: FlashCard[]; onJudge: (id: string, known: boolean) => void; onStop: () => void; onEnd: (s: Session) => void }) {
  const t = useT().memo;
  const [s, setS] = useState(() => startSession(cards));
  const [shown, setShown] = useState(false);
  const face = useRef<HTMLDivElement & HTMLButtonElement>(null), moved = useRef(false);
  const card = s.queue[0], turn = `${s.queue.length}.${card?.id}.${s.missed[card?.id ?? ""] ?? 0}`;
  // le clavier et les lecteurs d'écran suivent la carte
  useEffect(() => { if (moved.current) face.current?.focus({ preventScroll: true }); }, [turn, shown]);
  if (!card) return null;
  const judge = (known: boolean) => {
    moved.current = true;
    onJudge(card.id, known);
    const next = judgeCard(s, known);
    setS(next); setShown(false);
    if (!next.queue.length) onEnd(next);
  };
  const box = "flex min-h-56 w-full animate-carte flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-4 px-5 py-5 text-center";
  const back = (s.missed[card.id] ?? 0) > 0;
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-encre-3"><span>{t.progress(settled(s), s.total)}</span><button type="button" onClick={onStop} className="min-h-10 px-2 underline underline-offset-2 hover:text-encre">{t.stop}</button></div>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-craie-2"><div className="h-full rounded-full bg-kola-500 transition-[width] duration-300" style={{ width: `${(settled(s) / s.total) * 100}%` }} /></div>
      </div>
      {shown ? (
        <div key={`${turn}.verso`} ref={face} tabIndex={-1} data-carte="verso" className={cn(box, "border-soleil-400 bg-white outline-none")}>
          <span className="max-w-full text-sm break-words text-encre-3"><MathText>{card.q}</MathText></span>
          <span className="max-w-full font-display text-2xl leading-tight font-bold break-words text-ndop-700 sm:text-3xl"><MathText>{card.a}</MathText></span>
          {back && card.tip ? <span className="mt-1 max-w-md rounded-xl bg-soleil-100 px-3 py-2 text-sm leading-snug font-semibold text-encre"><MathText>{card.tip}</MathText></span> : null}
        </div>
      ) : (
        <button key={`${turn}.recto`} ref={face} type="button" onClick={() => { moved.current = true; setShown(true); }} data-carte="recto" className={cn(box, "motif-ndop border-ndop-300 text-white")}>
          <span className="text-sm text-ndop-100">{back ? t.again : card.skill}</span>
          {card.ask ? <span className="text-sm font-semibold text-soleil-300">{card.ask}</span> : null}
          <span className="max-w-full font-display text-2xl leading-tight font-bold break-words sm:text-3xl"><MathText>{card.q}</MathText></span>
          <span className="inline-flex items-center gap-2 rounded-full bg-soleil-400 px-3 py-1 text-sm font-semibold text-encre"><Icon name="retourner" size={16} />{t.flip}</span>
        </button>
      )}
      {shown ? (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => judge(false)} data-ratee className="min-h-13 rounded-2xl border-2 border-laterite-500 bg-laterite-50 px-3 font-semibold text-laterite-700 hover:bg-laterite-100">{t.missed}</button>
          <button type="button" data-suite onClick={() => judge(true)} className="min-h-13 rounded-2xl bg-kola-500 px-3 font-semibold text-white hover:bg-kola-600">{t.knew}</button>
        </div>
      ) : <p className="flex min-h-13 items-center justify-center text-center text-sm text-encre-3">{t.thinkFirst}</p>}
    </div>
  );
}

/** Bilan d'une séance : ce qui est su, ce qui reste, avec la réponse sous les yeux. */
export function SessionSummary({ s }: { s: Session }) {
  const t = useT().memo;
  return (
    <div role="status" className="space-y-3 rounded-2xl border-2 border-kola-100 bg-kola-50 px-4 py-3">
      <p className="font-semibold text-kola-700">{t.finished(s.first, s.later, s.left.length)}</p>
      {s.left.length ? (
        <ul className="space-y-2">{s.left.map((c) => <li key={c.id} className="rounded-xl bg-white px-3 py-2 leading-snug"><span className="text-encre-2"><MathText>{c.q}</MathText></span> <b className="text-ndop-800"><MathText>{`→ ${c.a}`}</MathText></b></li>)}</ul>
      ) : null}
    </div>
  );
}

export function FlashDeck({ userId, cards, compact = false }: { userId: string; cards: FlashCard[]; compact?: boolean }) {
  const t = useT().memo, max = compact ? 8 : 12;
  const { boxes, ready, blocked, judge } = useBoxes(userId, cards);
  const [run, setRun] = useState<{ n: number; cards: FlashCard[] } | null>(null);
  const [last, setLast] = useState<Session | null>(null);
  const recent = useRef(new Set<string>());
  const due = useMemo(() => dueCards(cards, boxes, Date.now()), [cards, boxes]);
  const counts = useMemo(() => boxesOf(cards, boxes), [cards, boxes]);
  const start = () => { setLast(null); setRun({ n: (run?.n ?? 0) + 1, cards: pickCards(cards, boxes, Date.now(), max, recent.current) }); };

  if (run && !last) return (
    <CardSession key={run.n} cards={run.cards} onStop={() => setRun(null)} onEnd={setLast}
      onJudge={(id, known) => { recent.current.add(id); judge(id, known); }} />
  );
  return (
    <div className="space-y-4">
      {last ? <SessionSummary s={last} /> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant={compact ? "contour" : "primaire"} size={compact ? "md" : "lg"} data-cartes disabled={!ready} onClick={start}><Icon name="memo" size={20} />{!ready ? t.opening : due.length ? t.start(Math.min(due.length, max)) : t.startAnyway}</Button>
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
