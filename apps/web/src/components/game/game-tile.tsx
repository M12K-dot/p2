import { startGameFormAction } from "@/app/actions/games";
import { buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { GameCard } from "@/server/games/catalog";
import { Board } from "@/components/figures/board";
import { Icon } from "@/components/icons";
import { Gauge } from "@/components/ui/gauge";

const STAR = "m24 5 5.7 12.1 13.3 1.7-9.8 9.1 2.5 13.200L24 34.600l-11.7 6.5 2.5-13.200L5 18.800l13.3-1.700Z";

/** Un niveau = une étoile. Pleine : gagné. Contour plein : ouvert. Pointillés : fermé. */
function LevelStar({ n, state, dark }: { n: number; state: "won" | "open" | "locked"; dark: boolean }) {
  const fill = state === "won" ? "var(--color-soleil-400)" : state === "open" ? (dark ? "var(--color-tableau-2)" : "#fff") : "transparent";
  const line = state === "locked" ? (dark ? "var(--color-craie-blanche)" : "var(--color-encre-3)") : state === "won" ? "var(--color-soleil-700)" : dark ? "var(--color-soleil-300)" : "var(--color-ndop-600)";
  const ink = state === "won" ? "var(--color-encre)" : line;
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden>
      <path d={STAR} fill={fill} stroke={line} strokeWidth={state === "locked" ? 1.8 : 2.6} strokeLinejoin="round" strokeDasharray={state === "locked" ? "2.5 3" : undefined} />
      <text x="24" y="29.5" textAnchor="middle" fontSize="15" fontWeight="800" fill={ink} style={{ fontFamily: "var(--font-display)" }}>{n}</text>
    </svg>
  );
}

/** `chapter` : le lieu de la page où se trouve la tuile (voir lib/game-places) ; l'élève y revient après la partie. */
function Hidden({ g, chapter }: { g: GameCard; chapter: string }) {
  return <><input type="hidden" name="code" value={g.code} /><input type="hidden" name="chapter" value={chapter} /></>;
}

/**
 * Un jeu à choisir : son nom, ce qu'on y fait, ses niveaux. Pas d'image : la figure
 * de la leçon est en haut de la page, une fois. Le boss, lui, est au tableau.
 */
export function GameTile({ g, chapter, t, classBoss = false, note, name }: { g: GameCard; chapter: string; t: Messages["games"]; classBoss?: boolean; note?: string; /** Nom court, quand la leçon est déjà écrite au-dessus. */ name?: string }) {
  const dark = g.boss;
  const muted = dark ? "text-white/70" : "text-encre-3";
  return (
    <li id={g.code} className={cn("flex scroll-mt-20 rounded-[var(--radius-card)] md:scroll-mt-24", dark ? "tableau sm:col-span-full max-sm:flex-col" : "border border-trait bg-white")}>
      {dark ? <Board name="epreuve" className="my-6 ml-3 w-48 shrink-0 self-start max-sm:hidden" /> : null}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-3", dark ? "p-5 sm:p-6" : "p-4")}>
        <div lang={g.lang}>
          <h3 className={cn("leading-tight font-bold", dark ? "text-2xl" : "text-lg")}>{name ?? g.name}</h3>
          {note ? <p className="text-sm font-semibold text-ndop-600">{note}</p> : null}
          {dark || g.inProgress ? (
            <p className="mt-1 flex flex-wrap gap-2">
              {dark ? <Badge tone="soleil">{classBoss ? t.classBoss : t.chapterBoss}</Badge> : null}
              {g.inProgress ? <Badge tone="kola">{t.inProgress}</Badge> : null}
            </p>
          ) : null}
          <p className={cn("mt-1 leading-snug", dark ? "max-w-2xl text-white/85" : "line-clamp-3 text-[0.930rem] text-encre-2")}>{g.pitch}</p>
        </div>

      <div className="mt-auto space-y-2">
        {!g.unlocked ? (
          <>
            {g.gate ? (
              <div className="max-w-md" role="meter" aria-valuemin={0} aria-valuemax={g.gate.needed} aria-valuenow={g.gate.won} aria-label={t.bossGate(g.gate.won, g.gate.needed)}>
                <Gauge value={g.gate.won} max={Math.max(1, g.gate.needed)} tone="craie" />
                <p className="mt-1 text-sm text-white/70 tabular-nums">{t.bossGate(g.gate.won, g.gate.needed)}</p>
              </div>
            ) : null}
            <p className={cn("flex items-start gap-2 text-sm font-semibold", dark ? "text-soleil-300" : "text-encre-3")}><Icon name="cadenas" size={18} className="mt-px shrink-0" /><span>{g.lockReason}</span></p>
          </>
        ) : g.inProgress || g.maxStars === 1 ? (
          <form action={startGameFormAction}><Hidden g={g} chapter={chapter} />
            <button className={buttonClass(dark ? "soleil" : "primaire")} aria-label={`${g.inProgress ? t.resume : t.play} : ${g.name}`}>{g.inProgress ? t.resume : g.plays ? t.again : t.play}</button>
          </form>
        ) : (
          <form action={startGameFormAction} aria-label={`${t.chooseLevel} : ${g.name}`}><Hidden g={g} chapter={chapter} />
            <p className="sr-only">{t.chooseLevel}</p>
            <div className="-ml-1.5 flex items-start gap-1">
              {([1, 2, 3] as const).filter((n) => n <= g.maxStars).map((n) => {
                const state = n <= g.stars ? "won" : n <= g.openLevel ? "open" : "locked";
                return (
                  <button key={n} name="level" value={n} disabled={state === "locked"} aria-label={`${state === "won" ? t.levelWon(n) : state === "open" ? t.level(n) : t.levelLocked(n)}${n === g.suggested ? `, ${t.advised}` : ""}`}
                    className="group flex w-14 flex-col items-center rounded-xl pt-1 disabled:cursor-not-allowed">
                    <span className="transition-transform duration-200 ease-[var(--ease-rebond)] group-enabled:group-hover:scale-108 group-enabled:group-active:scale-95"><LevelStar n={n} state={state} dark={dark} /></span>
                    <span className={cn("h-4 text-[0.72rem] font-semibold", dark ? "text-soleil-300" : "text-ndop-600")}>{n === g.suggested ? t.advised : ""}</span>
                  </button>
                );
              })}
            </div>
          </form>
        )}
        {g.plays > 0 ? <p className={cn("text-sm tabular-nums", muted)}>{t.record(g.wins, g.plays, g.bestAccuracy === null ? null : Math.round(g.bestAccuracy * 100))}</p> : null}
      </div>
      </div>
    </li>
  );
}
