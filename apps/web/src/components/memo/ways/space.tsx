"use client";
import { useMemo, useState } from "react";
import { Calebasse, CardSession, SessionSummary, useBoxes } from "@/components/memo/flash-deck";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import type { FlashCard, Session } from "@/lib/leitner";
import { markDone, planOf, ranked } from "@/lib/memo-ways";
import { LessonSelect, type WayProps } from "./parts";

const DAY = 86_400_000;
/** Espacer les révisions : chaque leçon ajoutée revient demain, puis à 3, 7 et 21 jours. */
export function SpaceWay({ userId, lessons, wanted, lang }: WayProps) {
  const memo = useT().memo, all = memo.ways, t = all.espacer;
  const cards = useMemo(() => lessons.flatMap((l) => l.cards), [lessons]);
  const { boxes, ready, blocked, judge } = useBoxes(userId, cards);
  const [run, setRun] = useState<{ name: string; cards: FlashCard[] } | null>(null), [last, setLast] = useState<Session | null>(null);
  const [chosen, setChosen] = useState<string | null>(wanted);
  const now = Date.now();
  const plans = lessons.map((l) => ({ l, plan: planOf(l, boxes, now) }));
  // à revoir aujourd'hui : le calendrier de l'appareil, et ce que disent les exercices de l'élève
  const today = plans.flatMap(({ l, plan }) => (plan?.today.length ? [{ l, cards: plan.today, server: false }] : l.due && !plan ? [{ l, cards: l.cards, server: true }] : []));
  const free = ranked(plans.filter((p) => !p.plan).map((p) => p.l)), add = free.find((l) => l.id === chosen) ?? free[0];
  const on = (d: number) => plans.flatMap(({ l, plan }) => (plan?.days.get(d) ? [{ l, n: plan.days.get(d)! }] : []));
  const later = plans.filter(({ plan }) => plan && [...plan.days.keys()].some((d) => d > 7)).map(({ l }) => l);
  const dayName = (d: number) => (d === 1 ? t.tomorrow : new Date(now + d * DAY).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric" }));
  const go = (name: string, list: FlashCard[]) => { setLast(null); setRun({ name, cards: list }); };
  const end = (s: Session) => { setLast(s); setRun(null); markDone(userId, "espacer"); };

  if (run) return <section className="space-y-3" lang={lang}><h2 className="text-xl font-bold">{run.name}</h2><CardSession cards={run.cards} peers={cards} boxes={boxes} onJudge={judge} onStop={() => setRun(null)} onEnd={end} /></section>;
  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-5 gap-1 rounded-[var(--radius-card)] border border-trait bg-white p-3" aria-label={t.stepsAria}>
        {t.steps.map((x, i) => <li key={x} className="flex flex-col items-center gap-1 text-center text-xs leading-tight font-semibold text-encre-2 sm:text-sm"><Calebasse fill={(i + 1) / 5} n={i + 1} />{x}</li>)}
      </ol>
      {last ? <SessionSummary s={last} /> : null}
      {blocked ? <p className="text-sm font-semibold text-laterite-700">{memo.blocked}</p> : null}

      <Card className="space-y-3 sm:p-6" lang={lang}>
        <h2 className="text-xl font-bold">{t.today}</h2>
        {!ready ? <p className="text-encre-3">{all.wait}</p> : today.length ? (
          <ul className="space-y-2">
            {today.map(({ l, cards: list, server }) => (
              <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-trait px-3 py-2.5">
                <span className="min-w-0"><b className="block leading-tight">{l.name}</b><span className="text-sm text-encre-3">{all.cards(list.length)}{server ? ` · ${t.lateServer}` : ""}</span></span>
                <Button type="button" data-revoir onClick={() => go(l.name, list)}>{t.review}</Button>
              </li>
            ))}
          </ul>
        ) : <p className="text-encre-2">{plans.some((p) => p.plan) ? t.rest : t.nothing}</p>}
      </Card>

      {ready ? (
        <Card className="space-y-3 sm:p-6">
          <h2 className="text-xl font-bold">{t.add}</h2>
          {add ? (
            <><p className="text-encre-2">{t.addText}</p><LessonSelect lessons={lessons.filter((l) => free.includes(l))} value={add.id} onPick={setChosen} label={all.choose} /><Button type="button" variant="soleil" data-ajouter onClick={() => go(add.name, add.cards)}>{t.addGo}</Button></>
          ) : <p className="text-encre-2">{t.all}</p>}
        </Card>
      ) : null}

      {ready && plans.some((p) => p.plan) ? (
        <section aria-labelledby="jours">
          <h2 id="jours" className="mb-3 text-xl font-bold">{t.week}</h2>
          <ol className="divide-y divide-trait overflow-hidden rounded-[var(--radius-card)] border border-trait bg-white">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => { const list = on(d); return (
              <li key={d} className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5"><span className="font-semibold first-letter:uppercase">{dayName(d)}</span>{list.length ? <span lang={lang}>{list.map(({ l, n }) => `${l.name} (${n})`).join(", ")}</span> : <span className="text-encre-3">{t.none}</span>}</li>
            ); })}
            {later.length ? <li className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5"><span className="font-semibold">{t.later}</span><span lang={lang}>{later.map((l) => l.name).join(", ")}</span></li> : null}
          </ol>
          <p className="mt-2 text-sm text-encre-3">{all.device}</p>
        </section>
      ) : null}
    </div>
  );
}
