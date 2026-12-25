"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { Board } from "@p2/pedagogy";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Plane, curvePath, planeHeight } from "./figure";

/**
 * Plateaux de manipulation : l'élève construit sa réponse en déplaçant des
 * pièces. Tout se joue au doigt (glisser ou toucher), à la souris ou au
 * clavier (flèches). Chaque plateau produit exactement la chaîne que le
 * correcteur lit ; il ne connaît jamais la réponse attendue.
 */
type Lang = "fr" | "en";
type Props<B> = { board: B; value: string; onChange: (v: string) => void; disabled: boolean; lang: Lang };
type Curve = Extract<Board, { kind: "curve" }>;
type Interval = Extract<Board, { kind: "interval" }>;
type Angles = Extract<Board, { kind: "angles" }>;
type Bars = Extract<Board, { kind: "bars" }>;

const INK = "var(--color-ndop-700)", SUN = "var(--color-soleil-400)", CLAY = "var(--color-laterite-500)", LEAF = "var(--color-kola-500)", MUTE = "var(--color-encre-3)", LINE = "var(--color-trait)";
const minus = (x: number | string) => String(x).replace(/-/g, "−");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a) || 1);

/** Coordonnées du SVG à partir d'un événement pointeur (le SVG est mis à l'échelle). */
function svgPoint(e: PointerEvent<SVGSVGElement>, w: number, h: number) {
  const r = e.currentTarget.getBoundingClientRect();
  return { px: ((e.clientX - r.left) / r.width) * w, py: ((e.clientY - r.top) / r.height) * h };
}
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Valeur de départ d'un plateau : poignées en place, barres à zéro, rien de posé ailleurs. */
export function boardStart(b: Board): string {
  if (b.kind === "curve") return b.start.map((p) => `${p.x};${p.y}`).join("|");
  if (b.kind === "bars") return b.fixed.map((v) => v ?? clamp(0, b.min, b.max)).join(",");
  return "";
}

export function BoardAnswer({ board, ...rest }: Omit<Props<Board>, "board"> & { board: Board }) {
  switch (board.kind) {
    case "curve": return <CurveBoard board={board} {...rest} />;
    case "interval": return <IntervalBoard board={board} {...rest} />;
    case "angles": return <AnglesBoard board={board} {...rest} />;
    case "bars": return <BarsBoard board={board} {...rest} />;
  }
}

function Help({ children }: { children: ReactNode }) {
  return <p className="text-sm text-encre-2">{children}</p>;
}
function Pad({ label, onMove, disabled }: { label: (d: string) => string; onMove: (dx: number, dy: number) => void; disabled: boolean }) {
  const btn = "grid size-11 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold text-encre-2 enabled:hover:border-ndop-400 enabled:active:translate-y-0.5 disabled:opacity-50";
  return (
    <div className="grid grid-cols-3 gap-1.5" role="group">
      <span />
      <button type="button" className={btn} aria-label={label("up")} disabled={disabled} onClick={() => onMove(0, 1)}>↑</button>
      <span />
      <button type="button" className={btn} aria-label={label("left")} disabled={disabled} onClick={() => onMove(-1, 0)}>←</button>
      <button type="button" className={btn} aria-label={label("down")} disabled={disabled} onClick={() => onMove(0, -1)}>↓</button>
      <button type="button" className={btn} aria-label={label("right")} disabled={disabled} onClick={() => onMove(1, 0)}>→</button>
    </div>
  );
}

// ───────── courbe à façonner ─────────

type Pt = { x: number; y: number };
const frac = (n: number, d: number) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g] as const; };
const fracText = ([n, d]: readonly [number, number]) => (d === 1 ? minus(n) : `${minus(n)}/${d}`);
/** « y = 2x − 3 » ; « y = −(x + 1)² + 4 », comme le correcteur l'écrit. */
function curveLabel(family: Curve["family"], [p, q]: [Pt, Pt]): string | null {
  if (p.x === q.x) return null;
  const coef = (n: number, d: number, rest: string) => { const [a, b] = frac(n, d); return a === b ? rest : a === -b ? `−${rest}` : b === 1 ? `${minus(a)}${rest}` : `(${minus(a)}/${b})${rest}`; };
  const tail = (n: number, d: number) => { const [a, b] = frac(n, d); return a === 0 ? "" : ` ${a < 0 ? "−" : "+"} ${fracText([Math.abs(a), b])}`; };
  if (family === "line") {
    const dn = q.y - p.y, dd = q.x - p.x;
    if (dn === 0) return `y = ${minus(p.y)}`;
    // ordonnée à l'origine : p.y − m p.x = (p.y·dd − dn·p.x)/dd
    return `y = ${coef(dn, dd, "x")}${tail(p.y * dd - dn * p.x, dd)}`;
  }
  if (q.y === p.y) return null;
  const inner = p.x === 0 ? "x²" : `(x ${p.x > 0 ? "−" : "+"} ${Math.abs(p.x)})²`;
  return `y = ${coef(q.y - p.y, (q.x - p.x) ** 2, inner)}${tail(p.y, 1)}`;
}
const parseHandles = (v: string, start: Pt[]): [Pt, Pt] => {
  const m = /^(-?\d+);(-?\d+)\|(-?\d+);(-?\d+)$/.exec(v);
  return m ? [{ x: +m[1]!, y: +m[2]! }, { x: +m[3]!, y: +m[4]! }] : [start[0]!, start[1]!];
};

function CurveBoard({ board: b, value, onChange, disabled }: Props<Curve>) {
  const t = useT().answer.board, id = useId();
  const g = b.grid, W = 340, H = planeHeight(g, W), pad = 14, u = (W - 2 * pad) / (g.xmax - g.xmin), v = (H - 2 * pad) / (g.ymax - g.ymin);
  const hs = parseHandles(value, b.start);
  const [active, setActive] = useState(b.lockFirst ? 1 : 0);
  const drag = useRef<number | null>(null);
  const locked = (i: number) => b.lockFirst && i === 0;
  const put = (i: number, p: Pt) => {
    if (disabled || locked(i)) return;
    const next = [...hs] as [Pt, Pt];
    next[i] = { x: clamp(Math.round(p.x), g.xmin, g.xmax), y: clamp(Math.round(p.y), g.ymin, g.ymax) };
    if (next[i]!.x !== hs[i]!.x || next[i]!.y !== hs[i]!.y) onChange(next.map((q) => `${q.x};${q.y}`).join("|"));
  };
  const toGrid = (e: PointerEvent<SVGSVGElement>) => { const { px, py } = svgPoint(e, W, H); return { x: g.xmin + (px - pad) / u, y: g.ymax - (py - pad) / v }; };
  const nearest = (p: { x: number; y: number }) => {
    const d = hs.map((h, i) => (locked(i) ? Infinity : Math.hypot(h.x - p.x, h.y - p.y)));
    const i = d[0]! <= d[1]! ? 0 : 1;
    return d[i]! < 1.2 ? i : null;
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const p = toGrid(e), i = nearest(p);
    if (i !== null) { drag.current = i; setActive(i); e.currentTarget.setPointerCapture(e.pointerId); }
    else put(active, p); // toucher la grille y amène la poignée choisie
  };
  const move = (e: PointerEvent<SVGSVGElement>) => { if (drag.current !== null) put(drag.current, toGrid(e)); };
  const up = () => { drag.current = null; };
  const key = (i: number) => (e: KeyboardEvent<SVGGElement>) => { const a = ARROWS[e.key]; if (!a) return; e.preventDefault(); put(i, { x: hs[i]!.x + a[0], y: hs[i]!.y + a[1] }); };

  const label = curveLabel(b.family, hs);
  const problem = hs[0].x === hs[1].x ? t.vertical : b.family === "parabola" && hs[0].y === hs[1].y ? t.flat : null;
  const coeffs = (() => {
    const [p, q] = hs;
    if (p.x === q.x) return null;
    if (b.family === "line") { const m = (q.y - p.y) / (q.x - p.x); return [p.y - m * p.x, m]; }
    if (q.y === p.y) return null;
    const a = (q.y - p.y) / (q.x - p.x) ** 2; return [a * p.x * p.x + p.y, -2 * a * p.x, a];
  })();
  const names = b.family === "parabola" ? [t.vertex, t.point] : [t.handle(1), t.handle(2)];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.curveHelp}{b.family === "parabola" ? ` ${t.vertexHelp}` : ""}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-jeu="courbe"
        className={cn("mx-auto block w-full max-w-md touch-none select-none rounded-2xl border-2 border-ndop-200 bg-white", !disabled && "cursor-crosshair")} aria-describedby={`${id}-eq`}>
        <Plane {...g} w={W}>
          {(sx, sy) => (
            <>
              {b.backdrop.map((poly, i) => <path key={i} d={curvePath(poly, g, sx, sy)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.85} />)}
              {coeffs ? <path d={curvePath(coeffs, g, sx, sy)} fill="none" stroke={CLAY} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /> : null}
              {b.targets.map((p, i) => <g key={`t${i}`} aria-label={t.target}><circle cx={sx(p.x)} cy={sy(p.y)} r={11} fill="none" stroke={LEAF} strokeWidth={3} strokeDasharray="4 3" /><circle cx={sx(p.x)} cy={sy(p.y)} r={3} fill={LEAF} /></g>)}
              {b.marks.map((m) => <g key={m.label}><circle cx={sx(m.x)} cy={sy(m.y)} r={5} fill={INK} /><text x={sx(m.x) + 9} y={sy(m.y) - 9} fontSize={14} fontWeight={700} fill={INK} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={{ fontFamily: "var(--font-sans)" }}>{m.label}</text></g>)}
              {hs.map((h, i) => (
                <g key={i} role="slider" tabIndex={disabled || locked(i) ? -1 : 0} aria-label={locked(i) ? t.locked : names[i]} aria-valuetext={`(${minus(h.x)} ; ${minus(h.y)})`}
                  onKeyDown={key(i)} onFocus={() => !locked(i) && setActive(i)} className="outline-none [&:focus-visible>circle:first-child]:stroke-soleil-400">
                  <circle cx={sx(h.x)} cy={sy(h.y)} r={active === i && !disabled ? 17 : 15} fill="transparent" stroke={active === i && !locked(i) ? SUN : "transparent"} strokeWidth={3} />
                  <circle cx={sx(h.x)} cy={sy(h.y)} r={b.family === "parabola" && i === 0 ? 10 : 8} fill={locked(i) ? INK : i === 0 ? SUN : "#fff"} stroke={INK} strokeWidth={3} />
                  {locked(i) ? <path d={`M${sx(h.x) - 3} ${sy(h.y)}h6M${sx(h.x)} ${sy(h.y) - 3}v6`} stroke="#fff" strokeWidth={2} /> : null}
                </g>
              ))}
            </>
          )}
        </Plane>
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {!b.lockFirst ? (
          <div className="flex gap-1.5" role="radiogroup" aria-label={t.handle(1)}>
            {[0, 1].map((i) => (
              <button key={i} type="button" role="radio" aria-checked={active === i} onClick={() => setActive(i)}
                className={cn("h-11 rounded-xl border-2 px-3 text-sm font-semibold", active === i ? "border-ndop-500 bg-ndop-50 text-ndop-800" : "border-trait bg-white text-encre-2")}>{names[i]}</button>
            ))}
          </div>
        ) : null}
        <Pad label={t.move} disabled={disabled} onMove={(dx, dy) => put(active, { x: hs[active]!.x + dx, y: hs[active]!.y + dy })} />
      </div>
      <p id={`${id}-eq`} aria-live="polite" className={cn("min-h-6 text-center text-sm", problem ? "text-laterite-700" : "text-encre-3")}>
        {problem ?? (b.readout && label ? <>{t.equation} <span className="font-mono font-semibold text-encre">{label}</span></> : null)}
      </p>
    </fieldset>
  );
}

// ───────── droite graduée ─────────

type Seg = { lo: number | null; hi: number | null; loC: boolean; hiC: boolean };
/** Positions en crans (k/ticks) ; null = infini. */
function parseSegs(v: string, ticks: number): Seg[] | "empty" {
  if (v === "∅") return "empty";
  if (!v) return [];
  const num = (s: string) => { if (s.endsWith("inf")) return null; const [n, d] = s.split("/"); return Math.round((Number(n) / Number(d ?? 1)) * ticks); };
  return v.split("U").flatMap((p) => { const m = /^([[\]])([^;]+);([^[\]]+)([[\]])$/.exec(p); return m ? [{ lo: num(m[2]!), hi: num(m[3]!), loC: m[1] === "[", hiC: m[4] === "]" }] : []; });
}
const ratText = (k: number, ticks: number) => { const [n, d] = frac(k, ticks); return d === 1 ? String(n) : `${n}/${d}`; };
function serial(segs: Seg[] | "empty", ticks: number): string {
  if (segs === "empty") return "∅";
  return [...segs].sort((a, b) => (a.lo ?? -1e9) - (b.lo ?? -1e9)).map((s) => `${s.lo !== null && s.loC ? "[" : "]"}${s.lo === null ? "-inf" : ratText(s.lo, ticks)};${s.hi === null ? "+inf" : ratText(s.hi, ticks)}${s.hi !== null && s.hiC ? "]" : "["}`).join("U");
}
function showSet(segs: Seg[] | "empty", ticks: number, lang: Lang): string {
  if (segs === "empty") return "∅";
  const n = (k: number) => minus(ratText(k, ticks)), en = lang === "en";
  return [...segs].sort((a, b) => (a.lo ?? -1e9) - (b.lo ?? -1e9)).map((s) => {
    const l = s.lo === null ? `${en ? "(" : "]"}−∞` : `${s.loC ? "[" : en ? "(" : "]"}${n(s.lo)}`;
    const r = s.hi === null ? `${en ? "" : "+"}∞${en ? ")" : "["}` : `${n(s.hi)}${s.hiC ? "]" : en ? ")" : "["}`;
    return en ? `${l}, ${r}` : `${l} ; ${r}`;
  }).join(" ∪ ");
}

function IntervalBoard({ board: b, value, onChange, disabled, lang }: Props<Interval>) {
  const t = useT().answer.board;
  const { min, max, ticks } = b.axis, W = 340, H = 120, left = 34, right = W - 34, y0 = 58;
  const N = (max - min) * ticks, sx = (k: number) => left + ((k - min * ticks) / N) * (right - left);
  const parsed = parseSegs(value, ticks), segs = parsed === "empty" ? [] : parsed;
  const [sel, setSel] = useState<{ seg: number; end: "lo" | "hi" }>({ seg: 0, end: "lo" });
  const drag = useRef<{ seg: number; end: "lo" | "hi"; x0: number; moved: boolean } | null>(null);
  const emit = (next: Seg[] | "empty") => onChange(serial(next, ticks));
  const kOf = (px: number) => (px < left - 12 ? null : px > right + 12 ? null : clamp(Math.round(min * ticks + ((px - left) / (right - left)) * N), min * ticks, max * ticks));
  const update = (seg: number, end: "lo" | "hi", f: (s: Seg) => Seg) => {
    const next = segs.map((s, i) => (i === seg ? f({ ...s }) : s));
    const s = next[seg]!;
    if (s.lo !== null && s.hi !== null && s.lo > s.hi) { if (end === "lo") s.lo = s.hi; else s.hi = s.lo; }
    emit(next);
  };
  const setEnd = (seg: number, end: "lo" | "hi", px: number) => update(seg, end, (s) => {
    const k = kOf(px);
    // pousser une borne au bout de la droite l'envoie à l'infini, de son côté seulement
    if (k === null) { if ((end === "lo" && px < left) || (end === "hi" && px > right)) s[end] = null; return s; }
    s[end] = k;
    if (end === "lo" && s.lo === null) s.loC = false;
    return s;
  });
  const toggle = (seg: number, end: "lo" | "hi") => update(seg, end, (s) => { if (s[end] !== null) { if (end === "lo") s.loC = !s.loC; else s.hiC = !s.hiC; } return s; });
  const add = () => {
    const c = Math.round(((min + max) / 2) * ticks), w = 2 * ticks;
    const fresh: Seg = segs.length ? { lo: clamp(c + w, min * ticks, max * ticks), hi: null, loC: true, hiC: false } : { lo: c - w, hi: c + w, loC: true, hiC: true };
    emit([...segs, fresh]); setSel({ seg: segs.length, end: "lo" });
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { px, py } = svgPoint(e, W, H);
    let best: { seg: number; end: "lo" | "hi"; d: number } | null = null;
    segs.forEach((s, i) => (["lo", "hi"] as const).forEach((end) => {
      const k = s[end], x = k === null ? (end === "lo" ? left - 18 : right + 18) : sx(k), d = Math.abs(x - px) + Math.abs(py - y0) * 0.3;
      if (!best || d < best.d) best = { seg: i, end, d };
    }));
    if (best && (best as { d: number }).d < 26) { const b0 = best as { seg: number; end: "lo" | "hi" }; drag.current = { ...b0, x0: px, moved: false }; setSel(b0); e.currentTarget.setPointerCapture(e.pointerId); }
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    const { px } = svgPoint(e, W, H);
    if (!d.moved && Math.abs(px - d.x0) < 5) return;
    d.moved = true; setEnd(d.seg, d.end, px);
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && !d.moved) toggle(d.seg, d.end); };
  const nudge = (dir: number) => {
    const s = segs[sel.seg]; if (!s) return;
    const k = s[sel.end];
    if (k === null) { update(sel.seg, sel.end, (x) => { x[sel.end] = sel.end === "lo" ? min * ticks : max * ticks; return x; }); return; }
    const nk = k + dir;
    if (nk < min * ticks || nk > max * ticks) { update(sel.seg, sel.end, (x) => { x[sel.end] = null; return x; }); return; }
    update(sel.seg, sel.end, (x) => { x[sel.end] = nk; return x; });
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); nudge(e.key === "ArrowLeft" ? -1 : 1); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(sel.seg, sel.end); }
  };
  const en = lang === "en";
  /** Crochet (ou parenthèse en anglais) dessiné à la borne. */
  const bracket = (x: number, end: "lo" | "hi", closed: boolean, on: boolean) => {
    const dir = (end === "lo") === closed ? 1 : -1, c = on ? SUN : INK;
    if (en && !closed) return <path d={`M${x + 7 * (end === "lo" ? 1 : -1)} ${y0 - 14}q${-12 * (end === "lo" ? 1 : -1)} 14 0 28`} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />;
    return <path d={`M${x + 8 * dir} ${y0 - 14}H${x}V${y0 + 14}H${x + 8 * dir}`} fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />;
  };
  const labels: number[] = []; for (let k = min; k <= max; k += max - min > 14 ? 2 : 1) labels.push(k);
  const cur = segs[sel.seg];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.intervalHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} onKeyDown={key}
        tabIndex={disabled || !segs.length ? -1 : 0} role="group" aria-label={`${t.piece(sel.seg + 1)}, ${sel.end === "lo" ? t.lower : t.upper}`} data-jeu="droite"
        className="mx-auto block w-full max-w-md touch-none select-none rounded-2xl border-2 border-ndop-200 bg-white outline-none focus-visible:border-soleil-400">
        <path d={`M${left - 26} ${y0}H${right + 26}m-7 -5 7 5 -7 5M${left - 26} ${y0}m7 -5 -7 5 7 5`} stroke={MUTE} strokeWidth={2} fill="none" />
        {Array.from({ length: N + 1 }, (_, i) => { const k = min * ticks + i, major = k % ticks === 0; return <line key={i} x1={sx(k)} x2={sx(k)} y1={y0 - (major ? 7 : 4)} y2={y0 + (major ? 7 : 4)} stroke={major ? MUTE : LINE} strokeWidth={major ? 1.6 : 1.2} />; })}
        {labels.map((k) => <text key={k} x={sx(k * ticks)} y={y0 + 27} textAnchor="middle" fontSize={11.5} fill={MUTE} style={{ fontFamily: "var(--font-sans)" }}>{minus(k)}</text>)}
        <text x={left - 22} y={y0 - 16} fontSize={12} fill={MUTE} textAnchor="middle">−∞</text><text x={right + 22} y={y0 - 16} fontSize={12} fill={MUTE} textAnchor="middle">+∞</text>
        {segs.map((s, i) => {
          const a = s.lo === null ? left - 22 : sx(s.lo), z = s.hi === null ? right + 22 : sx(s.hi);
          return (
            <g key={i}>
              <rect x={a} y={y0 - 6} width={Math.max(0, z - a)} height={12} rx={3} fill={i ? LEAF : CLAY} opacity={0.55} />
              {s.lo === null ? null : bracket(a, "lo", s.loC, sel.seg === i && sel.end === "lo" && !disabled)}
              {s.hi === null ? null : bracket(z, "hi", s.hiC, sel.seg === i && sel.end === "hi" && !disabled)}
              {s.lo === null ? <circle cx={a} cy={y0} r={6} fill={sel.seg === i && sel.end === "lo" ? SUN : INK} /> : null}
              {s.hi === null ? <circle cx={z} cy={y0} r={6} fill={sel.seg === i && sel.end === "hi" ? SUN : INK} /> : null}
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {segs.length && cur ? (
          <>
            <div className="flex gap-1" role="radiogroup" aria-label={t.piece(sel.seg + 1)}>
              {segs.flatMap((_, i) => (["lo", "hi"] as const).map((end) => (
                <button key={`${i}${end}`} type="button" role="radio" aria-checked={sel.seg === i && sel.end === end} onClick={() => setSel({ seg: i, end })}
                  className={cn("h-11 rounded-xl border-2 px-2.5 text-xs font-semibold", sel.seg === i && sel.end === end ? "border-ndop-500 bg-ndop-50 text-ndop-800" : "border-trait bg-white text-encre-2")}>
                  {segs.length > 1 ? `${i + 1} · ` : ""}{end === "lo" ? t.lower : t.upper}
                </button>
              )))}
            </div>
            <button type="button" onClick={() => nudge(-1)} aria-label={t.move("left")} className="grid size-11 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold">←</button>
            <button type="button" onClick={() => nudge(1)} aria-label={t.move("right")} className="grid size-11 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold">→</button>
            {cur[sel.end] !== null ? <button type="button" onClick={() => toggle(sel.seg, sel.end)} className="h-11 rounded-xl border-2 border-trait bg-white px-3 text-sm font-semibold">{(sel.end === "lo" ? cur.loC : cur.hiC) ? t.exclude : t.include}</button> : null}
            <button type="button" onClick={() => update(sel.seg, sel.end, (x) => { x[sel.end] = x[sel.end] === null ? (sel.end === "lo" ? min * ticks : max * ticks) : null; return x; })} className="h-11 rounded-xl border-2 border-trait bg-white px-3 text-sm font-semibold">{cur[sel.end] === null ? t.fromInfinity : t.toInfinity}</button>
          </>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {segs.length < 2 && parsed !== "empty" ? <button type="button" onClick={add} className="h-11 rounded-xl border-2 border-ndop-300 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800">{t.addPiece}</button> : null}
        {segs.length ? <button type="button" onClick={() => { emit(segs.filter((_, i) => i !== sel.seg)); setSel({ seg: 0, end: "lo" }); }} className="h-11 rounded-xl border-2 border-trait bg-white px-3 text-sm font-semibold text-encre-2">{t.removePiece}</button> : null}
        <button type="button" aria-pressed={parsed === "empty"} onClick={() => emit(parsed === "empty" ? [] : "empty")} className={cn("h-11 rounded-xl border-2 px-3 text-sm font-semibold", parsed === "empty" ? "border-ndop-500 bg-ndop-50 text-ndop-800" : "border-trait bg-white text-encre-2")}>{t.emptySet}</button>
      </div>
      <p aria-live="polite" className="min-h-6 text-center text-sm text-encre-3">
        {parsed === "empty" || segs.length ? <>{t.yourSet} <span className="font-mono font-semibold text-encre">{showSet(parsed, ticks, lang)}</span></> : t.nothingYet}
      </p>
    </fieldset>
  );
}

// ───────── cercle trigonométrique ─────────

function AnglesBoard({ board: b, value, onChange, disabled }: Props<Angles>) {
  const t = useT().answer.board;
  const S = 300, C = S / 2, R = 112, n = 360 / b.step;
  const chosen = value ? value.split(",").map(Number) : [];
  const [cursor, setCursor] = useState(chosen[0] ?? 0);
  const drag = useRef(false);
  const pos = (deg: number, r = R) => ({ x: C + r * Math.cos((deg * Math.PI) / 180), y: C - r * Math.sin((deg * Math.PI) / 180) });
  const snap = (e: PointerEvent<SVGSVGElement>) => { const { px, py } = svgPoint(e, S, S); const a = (Math.atan2(C - py, px - C) * 180) / Math.PI; return ((Math.round(a / b.step) * b.step) % 360 + 360) % 360; };
  const emit = (xs: number[]) => onChange([...new Set(xs)].sort((x, y) => x - y).join(","));
  const toggle = (deg: number) => emit(chosen.includes(deg) ? chosen.filter((x) => x !== deg) : [...chosen, deg]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { px, py } = svgPoint(e, S, S);
    if (Math.hypot(px - C, py - C) < R * 0.45) return; // le centre ne désigne aucun angle
    const d = snap(e); setCursor(d);
    if (b.many) toggle(d); else { emit([d]); drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
  };
  const move = (e: PointerEvent<SVGSVGElement>) => { if (!drag.current) return; const d = snap(e); setCursor(d); emit([d]); };
  const turn = (k: number) => { const d = ((cursor + k * b.step) % 360 + 360) % 360; setCursor(d); if (!b.many) emit([d]); };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); turn(1); }
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); turn(-1); }
    else if ((e.key === " " || e.key === "Enter") && b.many) { e.preventDefault(); toggle(cursor); }
  };
  const show = b.many ? cursor : chosen[0];
  const P = show === undefined ? null : pos(show);
  const marks = [Math.SQRT1_2, Math.sqrt(3) / 2, 0.5];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{b.many ? t.anglesHelpMany : t.anglesHelpOne}</legend>
      <svg viewBox={`0 0 ${S} ${S}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} onKeyDown={key}
        tabIndex={disabled ? -1 : 0} role="group" aria-label={b.many ? t.placed(chosen.length) : t.anglesHelpOne} data-jeu="cercle"
        className="mx-auto block w-full max-w-xs touch-none select-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-soleil-300">
        <circle cx={C} cy={C} r={C - 4} fill="var(--color-ndop-50)" />
        <path d={`M${C - R - 22} ${C}H${C + R + 22}M${C} ${C + R + 22}V${C - R - 22}`} stroke={MUTE} strokeWidth={1.6} />
        {marks.flatMap((m) => [m, -m]).map((m) => <g key={m}><line x1={C + R * m} x2={C + R * m} y1={C - 4} y2={C + 4} stroke={MUTE} /><line y1={C - R * m} y2={C - R * m} x1={C - 4} x2={C + 4} stroke={MUTE} /></g>)}
        <text x={C + R + 8} y={C - 8} fontSize={12} fill={MUTE}>1</text><text x={C + 6} y={C - R - 8} fontSize={12} fill={MUTE}>1</text>
        <circle cx={C} cy={C} r={R} fill="none" stroke={INK} strokeWidth={3} />
        {Array.from({ length: n }, (_, i) => { const p = pos(i * b.step); return <circle key={i} cx={p.x} cy={p.y} r={i * b.step % 90 === 0 ? 3.5 : 2.5} fill={MUTE} />; })}
        {P ? <path d={`M${P.x} ${P.y}V${C}M${P.x} ${P.y}H${C}`} stroke={CLAY} strokeWidth={2} strokeDasharray="5 4" /> : null}
        {P && !b.many ? <path d={`M${C} ${C}L${P.x} ${P.y}`} stroke={CLAY} strokeWidth={2.5} /> : null}
        {b.many && !disabled ? <circle cx={pos(cursor).x} cy={pos(cursor).y} r={13} fill="none" stroke={SUN} strokeWidth={3} /> : null}
        {chosen.map((d) => { const p = pos(d); return <circle key={d} cx={p.x} cy={p.y} r={9} fill={SUN} stroke={INK} strokeWidth={3} />; })}
        <circle cx={C} cy={C} r={3} fill={INK} />
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => turn(-1)} aria-label={t.rotate("minus")} className="grid size-11 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold">↻</button>
        {b.many ? <button type="button" onClick={() => toggle(cursor)} className="h-11 rounded-xl border-2 border-ndop-300 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800">{t.toggle}</button> : null}
        <button type="button" onClick={() => turn(1)} aria-label={t.rotate("plus")} className="grid size-11 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold">↺</button>
        {b.many && chosen.length ? <button type="button" onClick={() => onChange("")} className="h-11 rounded-xl border-2 border-trait bg-white px-3 text-sm font-semibold text-encre-2">{t.clear}</button> : null}
      </div>
      {b.many ? <p aria-live="polite" className="text-center text-sm text-encre-3">{t.placed(chosen.length)}</p> : null}
    </fieldset>
  );
}

// ───────── barres ─────────

function BarsBoard({ board: b, value, onChange, disabled }: Props<Bars>) {
  const t = useT().answer.board;
  const vals = (() => { const xs = value.split(",").map(Number); return xs.length === b.fixed.length && xs.every(Number.isFinite) ? xs : b.fixed.map((v) => v ?? clamp(0, b.min, b.max)); })();
  const n = vals.length, W = 340, H = 230, left = 38, right = W - 10, top = 14, bottom = H - 34;
  const sy = (v: number) => bottom - ((v - b.min) / (b.max - b.min)) * (bottom - top), slot = (right - left) / n, bw = Math.min(34, slot * 0.6);
  const cx = (i: number) => left + slot * (i + 0.5);
  const drag = useRef<number | null>(null);
  const set = (i: number, v: number) => {
    if (disabled || b.fixed[i] !== null) return;
    const s = clamp(b.min + Math.round((v - b.min) / b.step) * b.step, b.min, b.max);
    if (s !== vals[i]) onChange(vals.map((x, j) => (j === i ? s : x)).join(","));
  };
  const valueAt = (py: number) => b.min + ((bottom - py) / (bottom - top)) * (b.max - b.min);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { px, py } = svgPoint(e, W, H), i = Math.floor((px - left) / slot);
    if (i < 0 || i >= n || b.fixed[i] !== null) return;
    drag.current = i; set(i, valueAt(py)); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => { if (drag.current === null) return; set(drag.current, valueAt(svgPoint(e, W, H).py)); };
  const span = b.max - b.min, gridStep = [1, 2, 5, 10, 20, 25, 50].map((k) => k * b.step).find((k) => span / k <= 8) ?? span;
  const lines: number[] = []; for (let v = Math.ceil(b.min / gridStep) * gridStep; v <= b.max; v += gridStep) lines.push(v);
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.barsHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} data-jeu="barres"
        className="mx-auto block w-full max-w-md touch-none select-none rounded-2xl border-2 border-ndop-200 bg-white">
        <defs><pattern id="donnee" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--color-ndop-100)" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ndop-300)" strokeWidth="2.500" /></pattern></defs>
        {lines.map((v) => <g key={v}><line x1={left} x2={right} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? MUTE : LINE} strokeWidth={v === 0 ? 1.6 : 1} /><text x={left - 6} y={sy(v) + 4} textAnchor="end" fontSize={11} fill={MUTE} style={{ fontFamily: "var(--font-sans)" }}>{minus(v)}</text></g>)}
        {vals.map((v, i) => {
          const fixed = b.fixed[i] !== null, base = sy(clamp(0, b.min, b.max)), y = sy(v);
          return (
            <g key={i} role="slider" tabIndex={disabled || fixed ? -1 : 0} aria-label={`${t.bar(b.labels[i]!)}${fixed ? `, ${t.given}` : ""}`} aria-valuemin={b.min} aria-valuemax={b.max} aria-valuenow={v} aria-readonly={fixed || undefined}
              onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); set(i, v + (e.key === "ArrowUp" ? b.step : -b.step)); } }} className="outline-none [&:focus-visible>rect:first-child]:stroke-soleil-400">
              <rect x={cx(i) - bw / 2} y={Math.min(y, base)} width={bw} height={Math.max(2, Math.abs(base - y))} rx={4} fill={fixed ? "url(#donnee)" : v < 0 ? LEAF : CLAY} stroke={fixed ? "var(--color-ndop-300)" : INK} strokeWidth={2} />
              {!fixed ? <rect x={cx(i) - bw / 2 - 3} y={y - 5} width={bw + 6} height={10} rx={5} fill={SUN} stroke={INK} strokeWidth={2} /> : null}
              <text x={cx(i)} y={(v < 0 ? Math.max(y, base) + 16 : Math.min(y, base) - 9)} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={INK} style={{ fontFamily: "var(--font-sans)" }}>{minus(v)}</text>
              <text x={cx(i)} y={H - 12} textAnchor="middle" fontSize={12} fill={MUTE} style={{ fontFamily: "var(--font-sans)" }}>{b.labels[i]}</text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap justify-center gap-1.5">
        {vals.map((v, i) => (b.fixed[i] !== null ? null : (
          <div key={i} className="flex items-center gap-1 rounded-xl bg-craie px-1.5 py-1" role="group" aria-label={t.bar(b.labels[i]!)}>
            <button type="button" onClick={() => set(i, v - b.step)} aria-label={`${t.bar(b.labels[i]!)} −`} className="grid size-9 place-items-center rounded-lg border-2 border-trait bg-white font-bold">−</button>
            <span className="min-w-9 text-center text-xs font-semibold text-encre-2">{b.labels[i]}</span>
            <button type="button" onClick={() => set(i, v + b.step)} aria-label={`${t.bar(b.labels[i]!)} +`} className="grid size-9 place-items-center rounded-lg border-2 border-trait bg-white font-bold">+</button>
          </div>
        )))}
      </div>
    </fieldset>
  );
}
