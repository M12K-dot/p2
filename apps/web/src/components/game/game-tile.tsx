import type { ReactNode } from "react";
import { startGameFormAction } from "@/app/actions/games";
import { buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/cn";
import type { GameCard } from "@/server/games/catalog";

/** Emblèmes de chaque décor (mêmes formes que sur le plateau). */
export function Emblem({ scene, size = 48 }: { scene: string; size?: number }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  const shapes: Record<string, ReactNode> = {
    portes: <g {...s}><path d="M10 50V26a10 10 0 0 1 20 0v24M34 50V26a10 10 0 0 1 20 0v24" /><path d="M6 50h52" /></g>,
    loupe: <g {...s}><circle cx="27" cy="27" r="13" /><path d="m37 37 13 13" /><path d="M21 27h12" /></g>,
    paires: <g {...s}><rect x="8" y="18" width="18" height="26" rx="4" /><rect x="38" y="18" width="18" height="26" rx="4" /><path d="M26 31h12" /></g>,
    forge: <g {...s}><path d="M8 26h40c0 7-6 11-13 11v6l7 9H16l7-9v-6C15 37 8 33 8 26Z" /><path d="M48 26h9" /><path d="m30 18 4-9 12 5-4 9Z" /></g>,
    marche: <g {...s}><path d="M8 26 14 12h36l6 14Z" /><path d="M8 26a6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0" /><path d="M13 32v20h38V32M13 42h38" /></g>,
    pirogue: <g {...s}><path d="M6 34c6 10 14 12 26 12s20-2 26-12c-8 3-16 4-26 4S14 37 6 34Z" /><path d="M36 38 48 10M45 9l6 3" /><path d="M6 54c4-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0" /></g>,
    mont: <g {...s}><path d="M5 52 25 18l10 16 7-10 17 28Z" /><path d="m19 28 6 5 5-6" /><path d="M42 24V10l9 4-9 4" /></g>,
    tambours: <g {...s}><ellipse cx="32" cy="18" rx="17" ry="6.5" /><path d="M15 18c1 12 5 18 6 34h22c1-16 5-22 6-34" /><path d="m18 28 12 24M32 25l-5 27M46 28 34 52" /></g>,
    boss: <g {...s}><path d="M14 50 20 26l12-12 12 12 6 24Z" /><path d="m27 40 5-8 5 8Z" /><path d="M24 30h3M37 30h3" /></g>,
  };
  return <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>{shapes[scene] ?? shapes.portes}</svg>;
}

const STAR = "m24 5 5.7 12.1 13.3 1.7-9.8 9.1 2.5 13.200L24 34.600l-11.7 6.5 2.5-13.200L5 18.800l13.3-1.700Z";

/** Un niveau = une étoile. Pleine : gagné. Contour plein : ouvert. Pointillés : fermé. */
function LevelStar({ n, state, dark }: { n: number; state: "won" | "open" | "locked"; dark: boolean }) {
  const fill = state === "won" ? "var(--color-soleil-400)" : state === "open" ? (dark ? "var(--color-ndop-700)" : "#fff") : "transparent";
  const line = state === "locked" ? (dark ? "var(--color-ndop-300)" : "var(--color-encre-3)") : state === "won" ? "var(--color-soleil-700)" : dark ? "var(--color-soleil-300)" : "var(--color-ndop-600)";
  const ink = state === "won" ? "var(--color-encre)" : line;
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden>
      <path d={STAR} fill={fill} stroke={line} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={state === "locked" ? "3 4" : undefined} opacity={state === "locked" ? 0.6 : 1} />
      <text x="24" y="29.5" textAnchor="middle" fontSize="14" fontWeight="800" fill={ink} opacity={state === "locked" ? 0.7 : 1} style={{ fontFamily: "var(--font-display)" }}>{n}</text>
    </svg>
  );
}

function Hidden({ g, chapter }: { g: GameCard; chapter: string }) {
  return <><input type="hidden" name="code" value={g.code} /><input type="hidden" name="chapter" value={chapter} /></>;
}

export function LockIcon() {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden className="mt-0.5 shrink-0"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor" /><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

export function GameTile({ g, chapter, t, classBoss = false }: { g: GameCard; chapter: string; t: Messages["games"]; classBoss?: boolean }) {
  const dark = g.boss;
  const muted = dark ? "text-white/70" : "text-encre-3";
  return (
    <li className={cn("flex flex-col gap-4 rounded-[var(--radius-card)] border p-5", dark ? "motif-ndop border-0 text-white sm:col-span-full" : "border-trait bg-white shadow-[var(--shadow-relief)]")}>
      <div className="flex items-start gap-4">
        <span className={cn("grid size-15 shrink-0 place-items-center rounded-2xl", dark ? "bg-ndop-950/50 text-soleil-300" : "bg-ndop-50 text-ndop-700")}><Emblem scene={dark ? "boss" : g.scene} /></span>
        <div className="min-w-0 flex-1" lang={g.lang}>
          <h3 className="text-xl leading-tight font-bold">{g.name}</h3>
          {dark || g.inProgress ? (
            <p className="mt-1 flex flex-wrap gap-2">
              {dark ? <Badge tone="soleil">{classBoss ? t.classBoss : t.chapterBoss}</Badge> : null}
              {g.inProgress ? <Badge tone="kola">{t.inProgress}</Badge> : null}
            </p>
          ) : null}
          <p className={cn("mt-1.5 text-[0.95rem]", dark ? "max-w-2xl text-white/85" : "text-encre-2")}>{g.pitch}</p>
        </div>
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
            <p className={cn("text-xs font-semibold uppercase tracking-[0.12em]", muted)}>{t.chooseLevel}</p>
            <div className="-ml-1 flex items-start gap-1.5">
              {([1, 2, 3] as const).filter((n) => n <= g.maxStars).map((n) => {
                const state = n <= g.stars ? "won" : n <= g.openLevel ? "open" : "locked";
                return (
                  <button key={n} name="level" value={n} disabled={state === "locked"} aria-label={`${state === "won" ? t.levelWon(n) : state === "open" ? t.level(n) : t.levelLocked(n)}${n === g.suggested ? `, ${t.advised}` : ""}`}
                    className="group flex w-16 flex-col items-center rounded-xl py-1 disabled:cursor-not-allowed">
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
    </li>
  );
}
