import { startGameFormAction } from "@/app/actions/games";
import { buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { GameCard } from "@/server/games/catalog";
import { SceneArt } from "./scene-art";

const STAR = "m24 5 5.7 12.1 13.3 1.7-9.8 9.1 2.5 13.200L24 34.600l-11.7 6.5 2.5-13.200L5 18.800l13.3-1.700Z";

/** Un niveau = une étoile. Pleine : gagné. Contour plein : ouvert. Pointillés : fermé. */
function LevelStar({ n, state, dark }: { n: number; state: "won" | "open" | "locked"; dark: boolean }) {
  const fill = state === "won" ? "var(--color-soleil-400)" : state === "open" ? (dark ? "var(--color-ndop-700)" : "#fff") : "transparent";
  const line = state === "locked" ? (dark ? "var(--color-ndop-300)" : "var(--color-encre-3)") : state === "won" ? "var(--color-soleil-700)" : dark ? "var(--color-soleil-300)" : "var(--color-ndop-600)";
  const ink = state === "won" ? "var(--color-encre)" : line;
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden>
      <path d={STAR} fill={fill} stroke={line} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={state === "locked" ? "3 4" : undefined} opacity={state === "locked" ? 0.6 : 1} />
      <text x="24" y="29.5" textAnchor="middle" fontSize="14" fontWeight="800" fill={ink} opacity={state === "locked" ? 0.7 : 1} style={{ fontFamily: "var(--font-display)" }}>{n}</text>
    </svg>
  );
}

/** `chapter` : le lieu de la page où se trouve la tuile (voir lib/game-places) ; l'élève y revient après la partie. */
function Hidden({ g, chapter }: { g: GameCard; chapter: string }) {
  return <><input type="hidden" name="code" value={g.code} /><input type="hidden" name="chapter" value={chapter} /></>;
}

export function LockIcon() {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden className="mt-0.5 shrink-0"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor" /><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

export function GameTile({ g, chapter, t, classBoss = false, note }: { g: GameCard; chapter: string; t: Messages["games"]; classBoss?: boolean; note?: string }) {
  const dark = g.boss;
  const muted = dark ? "text-white/70" : "text-encre-3";
  return (
    <li id={g.code} className={cn("flex scroll-mt-20 overflow-hidden md:scroll-mt-24 rounded-[var(--radius-card)] border", dark ? "border-0 bg-ndop-800 text-white sm:col-span-full max-sm:flex-col sm:flex-row" : "border-trait bg-white shadow-[var(--shadow-relief)] sm:flex-col")}>
      <SceneArt scene={dark ? "boss" : g.scene} className={cn("shrink-0", dark ? "h-40 w-full sm:h-auto sm:w-72" : "mt-3.5 ml-3.5 size-20 self-start rounded-2xl sm:m-0 sm:h-auto sm:aspect-[14/5] sm:w-full sm:rounded-none")} />
      <div className={cn("flex min-w-0 flex-1 flex-col gap-3", dark ? "p-5 sm:p-6" : "p-3.5 sm:p-4")}>
        <div lang={g.lang}>
          <h3 className={cn("leading-tight font-bold", dark ? "text-2xl" : "text-lg")}>{g.name}</h3>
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
                <div className="h-3 overflow-hidden rounded-full bg-ndop-950/60"><div className="h-full rounded-full bg-soleil-400" style={{ width: `${(g.gate.won / Math.max(1, g.gate.needed)) * 100}%` }} /></div>
                <p className="mt-1 text-sm text-white/70 tabular-nums">{t.bossGate(g.gate.won, g.gate.needed)}</p>
              </div>
            ) : null}
            <p className={cn("flex items-start gap-2 text-sm font-semibold", dark ? "text-soleil-300" : "text-encre-3")}><LockIcon /><span>{g.lockReason}</span></p>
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
                    <span className="transition-transform duration-200 ease-[var(--ease-rebond)] group-enabled:group-hover:scale-112 group-enabled:group-active:scale-95"><LevelStar n={n} state={state} dark={dark} /></span>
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
