import type { RewardSummary } from "@/server/gamification/service";
import { cn } from "@/lib/cn";
import { BadgeIcon } from "./badge-icon";

/**
 * Ce que la réponse vient de rapporter. Chaque ligne d'XP dit d'où elle vient :
 * pas de chiffre magique, et jamais de bonus de vitesse.
 */
export function RewardsSummary({ rewards, className }: { rewards: RewardSummary; className?: string }) {
  const { gained, xp, level, levelUp, into, needed, streak, badges, missionsCompleted } = rewards;
  const nothing = xp === 0 && badges.length === 0 && !levelUp;
  return (
    <section aria-label="Récompenses" className={cn("rounded-[var(--radius-card)] border-2 border-soleil-300 bg-soleil-100/40 p-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-lg font-bold">
          {nothing ? "Pas d'XP cette fois" : <>+{xp} XP{levelUp ? <span className="ml-2 text-ndop-700">· Niveau {level} atteint !</span> : null}</>}
        </p>
        <div className="min-w-40 flex-1 sm:max-w-56" aria-label={`Niveau ${level} : ${into} XP sur ${needed} vers le niveau suivant`}>
          <div className="flex justify-between text-xs font-semibold text-encre-3"><span>Niveau {level}</span><span className="tabular-nums">{into} / {needed}</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-soleil-500 transition-[width] duration-700" style={{ width: `${Math.min(100, (into / Math.max(1, needed)) * 100)}%` }} />
          </div>
        </div>
      </div>
      {gained.length ? (
        <ul className="mt-2 space-y-0.5 text-sm text-encre-2">
          {gained.map((g, i) => <li key={i} className="flex justify-between gap-3"><span>{g.label}</span><span className="font-semibold tabular-nums">+{g.xp}</span></li>)}
        </ul>
      ) : <p className="mt-1 text-sm text-encre-2">L'XP récompense les réponses justes ou en partie justes. Rien n'est perdu : ta maîtrise, elle, tient compte de chaque essai.</p>}
      {streak.extended ? <p className="mt-2 text-sm font-semibold text-laterite-700">Série : {streak.current} jour{streak.current > 1 ? "s" : ""} d'affilée.</p> : null}
      {missionsCompleted.map((m, i) => <p key={i} className="mt-1 text-sm font-semibold text-kola-700">Mission accomplie : {m.title} (+{m.xp} XP)</p>)}
      {badges.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b.code} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-[var(--shadow-relief)]">
              <BadgeIcon iconKey={b.iconKey} trophy={b.isTrophy} earned size={36} />
              <span><span className="block text-xs font-semibold uppercase tracking-wide text-encre-3">{b.isTrophy ? "Trophée" : "Badge"} débloqué</span><span className="font-semibold">{b.name}</span></span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
