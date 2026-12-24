"use client";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/learning/math-text";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { BOXES, boxesOf, dueCards, moveCard, readBoxes, writeBoxes, type Boxes, type FlashCard } from "@/lib/leitner";

/**
 * Cartes à retourner. On cherche de tête, on retourne, on se juge soi-même.
 * Une carte ratée revient quelques cartes plus loin ; une carte sue change de
 * calebasse et revient de plus en plus tard. Le rangement reste sur l'appareil.
 */
export function FlashDeck({ userId, cards, compact = false }: { userId: string; cards: FlashCard[]; compact?: boolean }) {
  const t = useT().memo;
  const [boxes, setBoxes] = useState<Boxes>({});
  const [queue, setQueue] = useState<FlashCard[] | null>(null);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState({ known: 0, missed: 0 });
  useEffect(() => { setBoxes(readBoxes(userId)); }, [userId]);
  const due = useMemo(() => dueCards(cards, boxes, Date.now()), [cards, boxes]);
  const counts = useMemo(() => boxesOf(cards, boxes), [cards, boxes]);

  const start = (list: FlashCard[]) => { setQueue(list.slice(0, compact ? 8 : 12)); setShown(false); setDone({ known: 0, missed: 0 }); };
  const judge = (known: boolean) => {
    const [card, ...rest] = queue!;
    // relu juste avant d'écrire : un autre onglet a pu ranger des cartes entre-temps
    const next = moveCard(readBoxes(userId), card!.id, known, Date.now());
    writeBoxes(userId, next); setBoxes(next);
    setDone((d) => ({ known: d.known + (known ? 1 : 0), missed: d.missed + (known ? 0 : 1) }));
    setQueue(known ? rest : [...rest.slice(0, 3), card!, ...rest.slice(3)]);
    setShown(false);
  };

  const card = queue?.[0];
  return (
    <div className="space-y-4">
      {card ? (
        <>
          <div className="flex items-center justify-between gap-3 text-sm font-semibold text-encre-3"><span>{t.left(queue!.length)}</span><button type="button" onClick={() => setQueue(null)} className="underline underline-offset-2 hover:text-encre">{t.stop}</button></div>
          <div className="[perspective:1100px]">
            <div className="relative h-56 transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: shown ? "rotateY(180deg)" : undefined }}>
              <button type="button" onClick={() => setShown(true)} disabled={shown} data-carte="recto" aria-hidden={shown} className="motif-ndop absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-4 border-ndop-300 px-6 text-center text-white [backface-visibility:hidden]">
                <span className="text-sm text-ndop-100">{card.skill}</span>
                <span className="font-display text-2xl leading-tight font-bold sm:text-3xl"><MathText>{card.q}</MathText></span>
                <span className="inline-flex items-center gap-2 rounded-full bg-soleil-400 px-3 py-1 text-sm font-semibold text-encre"><Icon name="retourner" size={16} />{t.flip}</span>
              </button>
              <div aria-hidden={!shown} className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-4 border-soleil-400 bg-white px-6 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span className="text-sm text-encre-3"><MathText>{card.q}</MathText></span>
                <span className="font-display text-2xl leading-tight font-bold text-ndop-700 sm:text-3xl" aria-live="polite">{shown ? <MathText>{card.a}</MathText> : null}</span>
              </div>
            </div>
          </div>
          {shown ? (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => judge(false)} className="min-h-13 rounded-2xl border-2 border-laterite-500 bg-laterite-50 px-3 font-semibold text-laterite-700 hover:bg-laterite-100">{t.missed}</button>
              <button type="button" data-suite onClick={() => judge(true)} className="min-h-13 rounded-2xl bg-kola-500 px-3 font-semibold text-white hover:bg-kola-600">{t.knew}</button>
            </div>
          ) : <p className="text-center text-sm text-encre-3">{t.thinkFirst}</p>}
        </>
      ) : (
        <>
          {queue ? <p className="rounded-2xl border-2 border-kola-100 bg-kola-50 px-4 py-3 font-semibold text-kola-700" role="status">{t.finished(done.known, done.missed)}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant={compact ? "contour" : "primaire"} size={compact ? "md" : "lg"} data-cartes onClick={() => start(due.length ? due : cards)}><Icon name="memo" size={20} />{due.length ? t.start(Math.min(due.length, compact ? 8 : 12)) : t.startAnyway}</Button>
            {due.length ? null : <p className="text-sm text-encre-3">{t.allDone}</p>}
          </div>
          {compact ? null : (
            <div>
              <ol className="grid grid-cols-5 gap-2" aria-label={t.boxesAria}>
                {counts.map((n, i) => (
                  <li key={i} className="flex flex-col items-center gap-1 text-center">
                    <Calebasse fill={cards.length ? n / cards.length : 0} n={i + 1} />
                    <span className="font-display text-lg font-bold tabular-nums">{n}</span>
                    <span className="text-xs leading-tight text-encre-3">{i ? t.every(BOXES[i]!) : t.toLearn}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-sm text-encre-3">{t.onDevice}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Une calebasse qui se remplit : la part des cartes rangées à cette étape. */
function Calebasse({ fill, n }: { fill: number; n: number }) {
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
