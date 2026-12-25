"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Plane, planeHeight } from "./figure";

/**
 * Outils communs aux plateaux de manipulation.
 *
 * La précision au doigt tient à trois règles :
 *  - une pièce suit le DÉPLACEMENT du doigt, elle ne saute jamais sous lui : on
 *    peut donc la tirer en posant le doigt à côté ;
 *  - un cran demande toujours assez de chemin (MIN_NOTCH) pour être visé, même
 *    quand les graduations sont plus serrées que le doigt ;
 *  - tant que le doigt est posé, une loupe montre ce qu'il cache.
 */
export type Lang = "fr" | "en";
export type Pt = { x: number; y: number };
export type Grid = { xmin: number; xmax: number; ymin: number; ymax: number };

export const INK = "var(--color-ndop-700)", SUN = "var(--color-soleil-400)", CLAY = "var(--color-laterite-500)", LEAF = "var(--color-kola-500)", MUTE = "var(--color-encre-3)", LINE = "var(--color-trait)";
export const FONT = { fontFamily: "var(--font-sans)" };
export const minus = (x: number | string) => String(x).replace(/-/g, "−");
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a) || 1);
export const frac = (n: number, d: number) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g] as const; };
export const pair = (p: Pt, lang: Lang) => `(${minus(p.x)}${lang === "en" ? ", " : " ; "}${minus(p.y)})`;
export const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

// ───────── règles de déplacement (testées sans navigateur) ─────────

/** Chemin minimal du doigt, en pixels d'écran, pour passer d'un cran au suivant. */
export const MIN_NOTCH = 16;
/** En deçà, c'est un doigt qui se pose, pas un déplacement. */
export const DEAD = 5;
/**
 * Nombre de crans parcourus pour un déplacement du doigt. Des crans serrés
 * avancent d'abord lentement (réglage fin), puis à la vitesse du doigt pour
 * que l'autre bout reste accessible d'un seul geste.
 */
export function travel(dpx: number, notchPx: number): number {
  if (notchPx >= MIN_NOTCH) return dpx / notchPx;
  const a = Math.abs(dpx), fine = 4 * MIN_NOTCH;
  return Math.sign(dpx) * (a <= fine ? a / MIN_NOTCH : 4 + (a - fine) / notchPx);
}
/** Cran le plus proche, avec un peu d'hystérésis : un doigt qui tremble entre deux crans ne fait pas clignoter la pièce. */
export const settle = (v: number, prev: number) => (Math.abs(v - prev) > 0.6 ? Math.round(v) : prev);

/** Petite vibration à chaque cran, là où le téléphone le permet. */
export const tick = (ms = 6) => { try { if (!still()) navigator.vibrate?.(ms); } catch { /* sans vibreur */ } };
export const still = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Coordonnées du SVG à partir d'un événement pointeur (le SVG est mis à l'échelle), et pixels d'écran par unité. */
export function svgPoint(e: PointerEvent<SVGSVGElement>, w: number, h: number) {
  const r = e.currentTarget.getBoundingClientRect();
  return { px: ((e.clientX - r.left) / r.width) * w, py: ((e.clientY - r.top) / r.height) * h, scale: r.width / w };
}
export const isTouch = (e: PointerEvent) => e.pointerType !== "mouse";

/** Avancement de 0 à 1, relancé à chaque changement de `run` (0 : à l'arrêt, sur l'état final). */
export function useTween(run: number, ms: number): number {
  const [t, setT] = useState(run ? 0 : 1);
  useEffect(() => {
    if (!run || still()) { setT(1); return; }
    let id = 0, t0 = 0;
    const step = (now: number) => { t0 ||= now; const x = Math.min(1, (now - t0) / ms); setT(x); if (x < 1) id = requestAnimationFrame(step); };
    setT(0); id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [run, ms]);
  return t;
}
export const ease = (t: number) => t * t * (3 - 2 * t);

// ───────── boutons ─────────

const square = "grid place-items-center rounded-xl border-2 border-encre-3/80 bg-white text-lg font-bold text-encre-2 enabled:hover:border-ndop-700 enabled:active:translate-y-0.5 disabled:opacity-50 select-none touch-manipulation";
/** Bouton d'un cran ; maintenu, il avance tout seul. */
export function Notch({ onStep, label, children, disabled, className }: { onStep: () => void; label: string; children: ReactNode; disabled?: boolean; className?: string }) {
  const latest = useRef(onStep), timer = useRef<ReturnType<typeof setTimeout> | null>(null), ran = useRef(false);
  latest.current = onStep;
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  const start = () => { ran.current = false; stop(); const loop = () => { ran.current = true; latest.current(); timer.current = setTimeout(loop, 95); }; timer.current = setTimeout(loop, 420); };
  return (
    <button type="button" aria-label={label} disabled={disabled} className={cn(square, className ?? "size-11")} onContextMenu={(e) => e.preventDefault()}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onClick={() => { if (!ran.current) latest.current(); ran.current = false; }}>{children}</button>
  );
}
export function Pad({ label, onMove, disabled }: { label: (d: string) => string; onMove: (dx: number, dy: number) => void; disabled: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-1.5" role="group">
      <span />
      <Notch label={label("up")} disabled={disabled} onStep={() => onMove(0, 1)}>↑</Notch>
      <span />
      <Notch label={label("left")} disabled={disabled} onStep={() => onMove(-1, 0)}>←</Notch>
      <Notch label={label("down")} disabled={disabled} onStep={() => onMove(0, -1)}>↓</Notch>
      <Notch label={label("right")} disabled={disabled} onStep={() => onMove(1, 0)}>→</Notch>
    </div>
  );
}
export const toolClass = (on = false) => cn("min-h-11 rounded-xl border-2 px-3 text-sm font-semibold touch-manipulation", on ? "border-ndop-500 bg-ndop-50 text-ndop-800" : "border-trait bg-white text-encre-2 enabled:hover:border-ndop-700");

// ───────── loupe ─────────

/**
 * Morceau du plateau agrandi, dessiné loin du doigt. `children` est la même
 * scène que le plateau, donc la loupe ne peut pas montrer autre chose.
 */
export function Lens({ x, y, w, left, size = 112, zoom = 2.2, label, top = 6, children }: { x: number; y: number; w: number; left?: boolean; size?: number; zoom?: number; top?: number; label?: string; children: ReactNode }) {
  const side = left ?? x > w / 2, lx = side ? 6 : w - size - 6, half = size / zoom / 2;
  return (
    <g pointerEvents="none" aria-hidden data-loupe>
      <rect x={lx - 1} y={top + 2} width={size + 2} height={size + 2} rx={16} fill="rgb(16 21 58 / 0.18)" />
      <rect x={lx} y={top} width={size} height={size} rx={15} fill="#fff" />
      <svg x={lx + 3} y={top + 3} width={size - 6} height={size - 6} viewBox={`${x - half} ${y - half} ${2 * half} ${2 * half}`}>{children}</svg>
      <rect x={lx} y={top} width={size} height={size} rx={15} fill="none" stroke={SUN} strokeWidth={4} />
      {label ? <><rect x={lx + 10} y={top + size - 13} width={size - 20} height={24} rx={12} fill={INK} /><text x={lx + size / 2} y={top + size - 0.5} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={700} fill="#fff" style={FONT}>{label}</text></> : null}
    </g>
  );
}

/** Éclat bref sur une pièce bien placée. */
export function Burst({ x, y, r = 22, delay = 0 }: { x: number; y: number; r?: number; delay?: number }) {
  return (
    <g aria-hidden pointerEvents="none" className="animate-eclat" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}ms` }}>
      {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); return <line key={i} x1={x + c * r * 0.62} y1={y + s * r * 0.62} x2={x + c * r} y2={y + s * r} stroke={i % 2 ? SUN : LEAF} strokeWidth={3.5} strokeLinecap="round" />; })}
    </g>
  );
}

/** Ce que les couleurs veulent dire, une fois la réponse corrigée. */
export function Legend({ items }: { items: { color: string; label: string; dash?: boolean }[] }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-semibold text-encre-2">
      {items.map((i) => <span key={i.label} className="inline-flex items-center gap-1.5"><svg width="26" height="8" aria-hidden><line x1="2" x2="24" y1="4" y2="4" stroke={i.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={i.dash ? "5 6" : undefined} /></svg>{i.label}</span>)}
    </p>
  );
}

export const boardFrame = "mx-auto block w-full max-w-md touch-none select-none rounded-2xl border-2 bg-white";
export const frameTone = (correct: boolean | undefined) => (correct === undefined ? "border-ndop-200" : correct ? "border-kola-500" : "border-laterite-300");

// ───────── plan à poignées ─────────

export type Handle = Pt & { name: string; /** Lettre affichée à côté. */ tag?: string; locked?: boolean; r?: number; fill?: string };
type Sx = (x: number) => number;
type StageProps = {
  grid: Grid; handles: readonly Handle[]; active: number; onActive: (i: number) => void; onMove: (i: number, p: Pt) => void;
  disabled: boolean; lang: Lang; name: string; correct?: boolean;
  /** Dessin sous les poignées ; repris tel quel dans la loupe. */
  children: (sx: Sx, sy: Sx) => ReactNode;
  /** Dessin par-dessus, absent de la loupe (éclats, bonne réponse). */
  over?: (sx: Sx, sy: Sx) => ReactNode;
  /** Aucune poignée encore posée : le premier toucher la pose. */
  onPlace?: (p: Pt) => void;
  describedBy?: string; lockedName?: string;
};
export const W = 340, PAD = 14;

/** Repère où l'on tire des poignées à coordonnées entières : glisser, toucher, flèches du clavier. */
export function GridStage({ grid: g, handles: hs, active, onActive, onMove, disabled, lang, name, correct, children, over, onPlace, describedBy, lockedName }: StageProps) {
  const H = planeHeight(g, W), u = (W - 2 * PAD) / (g.xmax - g.xmin), v = (H - 2 * PAD) / (g.ymax - g.ymin);
  const drag = useRef<{ i: number; x0: number; y0: number; from: Pt; at: Pt; nx: number; ny: number; moved: boolean } | null>(null);
  const [lens, setLens] = useState(false);
  const inside = (p: Pt): Pt => ({ x: clamp(p.x, g.xmin, g.xmax), y: clamp(p.y, g.ymin, g.ymax) });
  const put = (i: number, p: Pt) => { const q = inside(p), h = hs[i]; if (disabled || h?.locked || (h && q.x === h.x && q.y === h.y)) return; if (h) onMove(i, q); else onPlace?.(q); };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled || (!hs.length && !onPlace)) return;
    const { px, py, scale } = svgPoint(e, W, H), hx = (h: Pt) => PAD + (h.x - g.xmin) * u, hy = (h: Pt) => PAD + (g.ymax - h.y) * v;
    let best = -1, d = Math.max(1.2 * u, 28 / scale);
    hs.forEach((h, i) => { const k = Math.hypot(hx(h) - px, hy(h) - py) - (i === active ? 3 : 0); if (!h.locked && k < d) { d = k; best = i; } });
    let i = best, at: Pt;
    if (i >= 0) at = { x: hs[i]!.x, y: hs[i]!.y };
    else {
      i = !hs.length ? 0 : hs[active]?.locked ? hs.findIndex((h) => !h.locked) : active;
      if (i < 0) return;
      // toucher la grille y amène la poignée choisie ; on peut enchaîner en glissant
      at = inside({ x: Math.round(g.xmin + (px - PAD) / u), y: Math.round(g.ymax - (py - PAD) / v) });
      put(i, at); tick();
    }
    onActive(i);
    drag.current = { i, x0: e.clientX, y0: e.clientY, from: at, at, nx: u * scale, ny: v * scale, moved: false };
    setLens(isTouch(e)); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.moved && Math.hypot(dx, dy) < DEAD) return;
    d.moved = true;
    const q = inside({ x: settle(d.from.x + travel(dx, d.nx), d.at.x), y: settle(d.from.y - travel(dy, d.ny), d.at.y) });
    if (q.x === d.at.x && q.y === d.at.y) return;
    d.at = q; put(d.i, q); tick();
  };
  const up = () => { drag.current = null; setLens(false); };
  const key = (i: number) => (e: KeyboardEvent<SVGGElement>) => { const a = ARROWS[e.key]; if (!a) return; e.preventDefault(); put(i, { x: hs[i]!.x + a[0], y: hs[i]!.y + a[1] }); };
  const cur = hs[active], open = !disabled && cur && !cur.locked;
  const draw = (live: boolean) => (
    <Plane {...g} w={W}>
      {(sx, sy) => (
        <>
          {/* lecture sur les axes de la poignée tenue */}
          {open ? <path d={`M${sx(cur.x)} ${sy(clamp(0, g.ymin, g.ymax))}V${sy(cur.y)}H${sx(clamp(0, g.xmin, g.xmax))}`} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.55} /> : null}
          {children(sx, sy)}
          {hs.map((h, i) => {
            const on = active === i && !disabled && !h.locked, r = h.r ?? 8;
            // dans la loupe, la poignée tenue n'est qu'une mire : on voit le croisement de la grille à travers
            if (!live) return <g key={i}><circle cx={sx(h.x)} cy={sy(h.y)} r={on ? 7 : 5} fill={on ? "none" : "#fff"} stroke={on ? "var(--color-soleil-500)" : INK} strokeWidth={2} /><circle cx={sx(h.x)} cy={sy(h.y)} r={1.8} fill={INK} /></g>;
            const body = (
              <>
                <circle cx={sx(h.x)} cy={sy(h.y)} r={r + 7} fill={on ? "rgb(249 201 55 / 0.28)" : "transparent"} stroke={on ? SUN : "transparent"} strokeWidth={3} />
                <circle cx={sx(h.x)} cy={sy(h.y)} r={r} fill={h.locked ? INK : h.fill ?? "#fff"} stroke={INK} strokeWidth={3} />
                {h.locked ? <path d={`M${sx(h.x) - 3} ${sy(h.y)}h6M${sx(h.x)} ${sy(h.y) - 3}v6`} stroke="#fff" strokeWidth={2} /> : <circle cx={sx(h.x)} cy={sy(h.y)} r={1.6} fill={INK} />}
                {h.tag ? <text x={sx(h.x) > W - 34 ? sx(h.x) - r - 5 : sx(h.x) + r + 5} y={sy(h.y) < 28 ? sy(h.y) + r + 14 : sy(h.y) - r - 4} textAnchor={sx(h.x) > W - 34 ? "end" : "start"} fontSize={14} fontWeight={700} fill={INK} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={FONT}>{h.tag}</text> : null}
              </>
            );
            return (
              <g key={i} role="slider" tabIndex={disabled || h.locked ? -1 : 0} aria-label={h.locked ? lockedName ?? h.name : h.name} aria-valuenow={h.x} aria-valuetext={pair(h, lang)}
                onKeyDown={key(i)} onFocus={() => !h.locked && onActive(i)} className="outline-none [&:focus-visible>circle:first-child]:stroke-soleil-400">{body}</g>
            );
          })}
        </>
      )}
    </Plane>
  );
  const X = cur ? PAD + (cur.x - g.xmin) * u : 0, Y = cur ? PAD + (g.ymax - cur.y) * v : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-jeu={name}
      className={cn(boardFrame, frameTone(correct), !disabled && "cursor-crosshair")} aria-describedby={describedBy}>
      {draw(true)}
      {over ? <Plane {...g} w={W} bare>{(sx, sy) => over(sx, sy)}</Plane> : null}
      {lens && cur && !disabled ? <Lens x={X} y={Y} w={W} label={pair(cur, lang)}>{draw(false)}</Lens> : null}
    </svg>
  );
}

/** Coordonnées de chaque poignée, toujours visibles ; toucher une étiquette choisit la poignée à déplacer. */
export function HandleBar({ handles, active, onActive, disabled, lang, label }: { handles: readonly Handle[]; active: number; onActive: (i: number) => void; disabled: boolean; lang: Lang; label: string }) {
  const id = useId();
  return (
    <div className="flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label={label} id={id}>
      {handles.map((h, i) => (h.locked ? null : (
        <button key={i} type="button" role="radio" aria-checked={active === i} disabled={disabled} onClick={() => onActive(i)} className={cn(toolClass(active === i && !disabled), "py-1 leading-tight")}>
          <span className="block text-xs font-semibold opacity-80">{h.name}</span><span className="block font-mono text-[0.950rem] font-bold tabular-nums">{pair(h, lang)}</span>
        </button>
      )))}
    </div>
  );
}
