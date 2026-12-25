"use client";
import type { GameView } from "@/server/games/service";
import { Icon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

const HEART = "M12 20.500C5.500 16 3 12.600 3 9.200A4.700 4.700 0 0 1 12 7.300a4.700 4.700 0 0 1 9 1.900c0 3.400-2.500 6.800-9 11.300Z";

function Hearts({ lives, max }: { lives: number; max: number }) {
  const t = useT().games;
  return (
    <span role="img" aria-label={t.hearts(lives, max)} className="flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width="24" height="24" aria-hidden className={cn("transition-transform duration-300 ease-[var(--ease-rebond)]", i >= lives && "scale-80")}>
          <path d={HEART} fill={i < lives ? "var(--color-piment-500)" : "transparent"} stroke={i < lives ? "var(--color-piment-700)" : "var(--color-encre-3)"} strokeWidth="1.800" strokeDasharray={i < lives ? undefined : "2.500 2.500"} />
        </svg>
      ))}
    </span>
  );
}

/** Tableau de bord de la partie : cœurs, manches jouées, vie du boss. Du vrai texte, lisible sur un petit écran. */
export function Hud({ view }: { view: GameView }) {
  const t = useT().games;
  const total = view.boss ? Math.max(view.totalRounds, view.results.length + (view.status === "IN_PROGRESS" ? 1 : 0)) : view.totalRounds;
  return (
    <div className="space-y-2.5 border-t border-trait bg-white px-4 py-3">
      <div className="flex items-center gap-4">
        <ol className="flex flex-1 gap-1" aria-label={t.roundsAria(view.results.length, total)}>
          {Array.from({ length: total }, (_, i) => {
            const r = view.results[i], now = i === view.results.length && view.status === "IN_PROGRESS";
            return <li key={i} aria-hidden className={cn("grid h-5 max-w-9 min-w-0 flex-1 place-items-center rounded-[2px] border-[1.5px] transition-colors duration-500", r ? (r.lifeLost ? "border-piment-500 text-piment-500" : r.score >= 1 ? "border-kola-500 bg-kola-500 text-white" : "border-soleil-700 bg-soleil-300 text-encre") : now ? "border-ndop-700 bg-ndop-100" : "border-trait")}>{r ? r.lifeLost ? <Icon name="faux" size={13} /> : r.score >= 1 ? <Icon name="juste" size={14} /> : <span className="text-xs leading-none font-bold">½</span> : null}</li>;
          })}
        </ol>
        <Hearts lives={view.lives} max={view.maxLives} />
      </div>
      {view.boss ? (
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold"><span>{view.boss.name}{view.boss.phase ? <span className="text-laterite-700"> · {view.boss.phase}</span> : null}</span><span className="tabular-nums text-encre-2">{t.hp(view.boss.hp, view.boss.maxHp)}</span></div>
          <div className="mt-1 h-3.5 overflow-hidden rounded-[2px] border-[1.5px] border-encre-3" role="meter" aria-valuemin={0} aria-valuemax={view.boss.maxHp} aria-valuenow={view.boss.hp} aria-label={view.boss.name}>
            <div className="h-full bg-laterite-500 transition-[width] duration-700 ease-out" style={{ width: `${(view.boss.hp / Math.max(1, view.boss.maxHp)) * 100}%` }} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
