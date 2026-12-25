"use client";

import type { RewardSummary } from "@/server/gamification/service";
import { Icon } from "@/components/icons";
import { Gauge } from "@/components/ui/gauge";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { BadgeIcon } from "./badge-icon";

/**
 * Ce que la réponse vient de rapporter, posé comme une addition : une ligne par
 * raison, le trait, le total. Pas de chiffre magique, et jamais de bonus de vitesse.
 */
export function RewardsSummary({ rewards, className }: { rewards: RewardSummary; className?: string }) {
  const t = useT().rewards;
  const { gained, xp, level, levelUp, into, needed, streak, badges } = rewards;
  const left = Math.max(0, needed - into);
  return (
    <section aria-label={t.aria} className={cn("rounded-[var(--radius-card)] border border-trait bg-white p-4 sm:p-5", className)}>
      {levelUp ? (
        <p className="tableau -mx-4 -mt-4 mb-4 flex items-center gap-4 rounded-t-[var(--radius-card)] px-4 py-3 sm:-mx-5 sm:-mt-5 sm:px-5">
          <span aria-hidden className="font-display text-5xl leading-none font-extrabold text-craie-jaune">{level}</span>
          <span className="min-w-0 flex-1 font-display text-xl leading-tight font-bold">{t.levelReached(level)}</span>
        </p>
      ) : null}

      {badges.length ? (
        <ul className="mb-4 space-y-3">
          {badges.map((b, i) => (
            <li key={b.code} className="flex items-center gap-4">
              <span className="animate-tampon" style={{ animationDelay: `${0.15 + i * 0.25}s` }}><BadgeIcon code={b.code} iconKey={b.iconKey} trophy={b.isTrophy} earned size={84} /></span>
              <span className="min-w-0"><span className="block text-sm text-encre-2">{t.unlocked(b.isTrophy)}</span><span className="block font-display text-xl leading-tight font-bold">{b.name}</span><span className="block text-sm leading-snug text-encre-2">{b.description}</span></span>
            </li>
          ))}
        </ul>
      ) : null}

      {gained.length ? (
        <table className="w-full max-w-md font-semibold">
          <caption className="mb-1 text-left font-display text-lg font-bold">{t.gainedNow}</caption>
          <tbody>
            {gained.map((g, i) => <tr key={i} className="align-baseline"><th scope="row" className="py-0.5 pr-4 text-left leading-snug font-normal">{g.label}</th><td className="w-20 text-right tabular-nums">{i === gained.length - 1 && i > 0 ? <span aria-hidden className="float-left text-encre-3">+</span> : null}{g.xp}</td></tr>)}
          </tbody>
          <tfoot>
            <tr className="align-baseline"><th scope="row" className="pr-4 text-left leading-snug font-bold">{t.sum}</th><td className="border-t-2 border-encre pt-0.5 text-right font-display text-2xl font-extrabold whitespace-nowrap text-ndop-700 tabular-nums">{xp} XP</td></tr>
          </tfoot>
        </table>
      ) : <><p className="font-display text-lg font-bold">{t.none}</p><p className="mt-1 text-encre-2">{t.noneText}</p></>}

      {streak.extended ? <p className="mt-3 flex items-center gap-2 font-semibold"><Icon name="serie" size={22} className="shrink-0 text-marge" />{t.streakLine(streak.current)}</p> : null}
      <div className="mt-4 max-w-md">
        <Gauge value={into} max={needed} />
        <p className="mt-1 text-sm text-encre-2 tabular-nums">{needed ? t.leftTo(left, level + 1) : t.level(level)}</p>
      </div>
    </section>
  );
}
