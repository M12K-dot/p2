"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { PlusBoard, PlusSolution } from "@p2/pedagogy";
import { arity, tryClaim } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import {
  Burst, CLAY, DEAD, FONT, GridStage, HandleBar, INK, LEAF, LINE, Legend, Lens, MUTE, Notch, PAD, Pad, SUN, W, boardFrame, clamp, ease, frac, frameTone, isTouch, minus, pair, settle, svgPoint, tick, toolClass, travel, useTween,
  type Grid, type Handle, type Lang, type Pt,
} from "./board-kit";
import { Plane, curvePath, planeHeight } from "./figure";

/**
 * Plateaux où l'on cherche : figure à construire sous contraintes, repères sur
 * une courbe, tableau de signes, région du plan, aire à délimiter, arbre de
 * probabilités, affirmation à juger.
 *
 * Mêmes règles que boards.tsx : chaque plateau écrit exactement la chaîne que
 * le correcteur lit, se joue au doigt, à la souris et au clavier, et ne connaît
 * la bonne réponse qu'après la correction.
 */
export type PlusReview = { correct: boolean; solution: PlusSolution };
type Props<K extends PlusBoard["kind"]> = { board: Extract<PlusBoard, { kind: K }>; value: string; onChange: (v: string) => void; disabled: boolean; lang: Lang; review?: PlusReview };
const sol = <K extends PlusSolution["kind"]>(r: PlusReview | undefined, kind: K) => (r?.solution.kind === kind ? (r.solution as Extract<PlusSolution, { kind: K }>) : null);
const HALO = { stroke: "#fff", strokeWidth: 4, paintOrder: "stroke" } as const;
const KOLA7 = "var(--color-kola-700)", CLAY7 = "var(--color-laterite-700)";
const focusRing = "outline-none [&:focus-visible>.anneau]:stroke-soleil-400";

/** Ce que montre un plateau avant le premier geste. */
export function plusStart(b: PlusBoard): string {
  switch (b.kind) {
    case "shape": return b.points.filter((p) => p.free).map((p) => `${p.x};${p.y}`).join("|");
    case "signs": return b.rows.map((r) => r.cells.map((c) => c ?? "?").join("")).join("/");
    case "area": return b.start.map((x) => halfText(x, false)).join(";");
    case "tree": return b.fixed.map((p) => p ?? "").join(",");
    default: return "";
  }
}
/** Le plateau est-il prêt à être corrigé ? Une case ou une branche vide le retient. */
export function plusFilled(kind: PlusBoard["kind"], v: string): boolean {
  if (kind === "signs") return v.length > 0 && !v.includes("?");
  if (kind === "tree") { const xs = v.split(","); return xs.length === 6 && xs.every(Boolean); }
  return v.length > 0;
}

export function PlusAnswer({ board, ...rest }: Omit<Props<"shape">, "board"> & { board: PlusBoard }) {
  switch (board.kind) {
    case "shape": return <ShapeBoard board={board} {...rest} />;
    case "spots": return <SpotsBoard board={board} {...rest} />;
    case "signs": return <SignsBoard board={board} {...rest} />;
    case "region": return <RegionBoard board={board} {...rest} />;
    case "area": return <AreaBoard board={board} {...rest} />;
    case "tree": return <TreeBoard board={board} {...rest} />;
    case "witness": return <WitnessBoard board={board} {...rest} />;
  }
}

/** Entier ou demi : « 5/2 » pour le correcteur, « 2,5 » n'est jamais écrit. */
function halfText(x: number, nice = true): string { const [n, d] = frac(Math.round(x * 2), 2), s = d === 1 ? String(n) : `${n}/${d}`; return nice ? minus(s) : s; }
const readRat = (s: string) => { const [n, d] = s.split("/"); return Number(n) / Number(d ?? 1); };

// ───────── figure à construire ─────────

/** Nom d'un point, toujours dans le cadre : à gauche près du bord droit, en dessous près du haut. */
function Tag({ x, y, d, name, fill = INK }: { x: number; y: number; d: number; name: string; fill?: string }) {
  const left = x > W - 30;
  return <text x={left ? x - d : x + d} y={y < 26 ? y + d + 10 : y - d} textAnchor={left ? "end" : "start"} fontSize={14} fontWeight={700} fill={fill} {...HALO} style={FONT}>{name}</text>;
}

/** Flèche de vecteur, pointe comprise, arrêtée juste avant le point visé. */
function Arrow({ a, b, color = CLAY }: { a: Pt; b: Pt; color?: string }) {
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 16) return null;
  const u = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, e = { x: b.x - 9 * u.x, y: b.y - 9 * u.y }, k = { x: e.x - 11 * u.x, y: e.y - 11 * u.y };
  return <g><path d={`M${a.x} ${a.y}L${k.x} ${k.y}`} stroke={color} strokeWidth={3.5} strokeLinecap="round" /><path d={`M${e.x} ${e.y}L${k.x - 5 * u.y} ${k.y + 5 * u.x}L${k.x + 5 * u.y} ${k.y - 5 * u.x}Z`} fill={color} /></g>;
}

function ShapeBoard({ board: b, value, onChange, disabled, lang, review }: Props<"shape">) {
  const t = useT().answer.plus, tb = useT().answer.board, id = useId();
  const names = b.points.filter((p) => p.free).map((p) => p.name);
  const cur = value.split("|").map((p) => p.split(";").map(Number)).map(([x, y]) => ({ x: x!, y: y! }));
  const free = cur.length === names.length && cur.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) ? cur : b.points.filter((p) => p.free).map(({ x, y }) => ({ x, y }));
  const [active, setActive] = useState(0), g = b.grid;
  const put = (i: number, p: Pt) => onChange(free.map((q, j) => (j === i ? p : q)).map((q) => `${q.x};${q.y}`).join("|"));
  const at = (ps: readonly Pt[]) => { let k = 0; return new Map<string, Pt>(b.points.map((p) => [p.name, p.free ? ps[k++]! : { x: p.x, y: p.y }])); };
  const handles: Handle[] = free.map((p, i) => ({ ...p, name: t.pointName(names[i]!), tag: names[i]!, fill: SUN }));

  // Correction : chaque point rejoint une place juste, la figure se referme.
  const want = sol(review, "shape")?.at ?? null, showing = !!review && !review.correct && !!want;
  const [run, setRun] = useState(0), T = ease(useTween(showing ? run + 1 : 0, 1500));
  const moving = showing ? want!.map((p, i) => ({ x: free[i]!.x + (p.x - free[i]!.x) * T, y: free[i]!.y + (p.y - free[i]!.y) * T })) : null;

  const figure = (ps: readonly Pt[], sx: (x: number) => number, sy: (y: number) => number, tone: string, fill: string, dash?: string) => {
    const m = at(ps), P = (n: string) => ({ x: sx(m.get(n)!.x), y: sy(m.get(n)!.y) });
    return (
      <g>
        {b.fill.length ? <path d={`M${b.fill.map((n) => `${P(n).x} ${P(n).y}`).join("L")}Z`} fill={fill} /> : null}
        {b.sides.map(([p, q]) => <line key={`${p}${q}`} x1={P(p).x} y1={P(p).y} x2={P(q).x} y2={P(q).y} stroke={tone} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={dash} />)}
        {b.arrows.map(([p, q]) => <Arrow key={`${p}>${q}`} a={P(p)} b={P(q)} color={tone} />)}
      </g>
    );
  };
  return (
    <fieldset disabled={disabled && !review} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.shapeHelp}</legend>
      <GridStage grid={g} handles={handles} active={active} onActive={setActive} onMove={put} disabled={disabled} lang={lang} name="figure" correct={review?.correct} describedBy={`${id}-p`}
        over={review ? (sx, sy) => (
          <>
            {moving ? <g data-bonne>{figure(moving, sx, sy, LEAF, "rgb(34 135 77 / 0.16)")}{moving.map((p, i) => <g key={i}><circle cx={sx(p.x)} cy={sy(p.y)} r={8} fill={LEAF} stroke="#fff" strokeWidth={2.5} /><Tag x={sx(p.x)} y={sy(p.y)} d={11} name={names[i]!} fill={KOLA7} /></g>)}</g> : null}
            {review.correct ? free.map((p, i) => <Burst key={i} x={sx(p.x)} y={sy(p.y)} r={26} delay={i * 120} />) : null}
          </>
        ) : undefined}>
        {(sx, sy) => (
          <>
            {figure(free, sx, sy, review?.correct ? LEAF : CLAY, review?.correct ? "rgb(34 135 77 / 0.18)" : "rgb(212 98 45 / 0.14)", showing ? "3 8" : undefined)}
            {b.points.filter((p) => !p.free).map((p) => <g key={p.name}><circle cx={sx(p.x)} cy={sy(p.y)} r={5.5} fill={INK} /><Tag x={sx(p.x)} y={sy(p.y)} d={9} name={p.name} /></g>)}
          </>
        )}
      </GridStage>
      {review ? (showing ? (
        <div className="space-y-2 text-center">
          <Legend items={[{ color: CLAY, label: tb.yours, dash: true }, { color: LEAF, label: t.oneRight }]} />
          <button type="button" onClick={() => setRun((n) => n + 1)} className={toolClass()} data-revoir>{tb.replay}</button>
        </div>
      ) : null) : (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <HandleBar handles={handles} active={active} onActive={setActive} disabled={disabled} lang={lang} label={tb.pieces} />
          <Pad label={tb.move} disabled={disabled} onMove={(dx, dy) => { const h = free[active]!, p = { x: clamp(h.x + dx, g.xmin, g.xmax), y: clamp(h.y + dy, g.ymin, g.ymax) }; if (!disabled && (p.x !== h.x || p.y !== h.y)) put(active, p); }} />
        </div>
      )}
      <p id={`${id}-p`} className="sr-only" aria-live="polite">{free.map((p, i) => `${names[i]} ${pair(p, lang)}`).join(" ; ")}</p>
    </fieldset>
  );
}

// ───────── pièces qui glissent sur un axe ─────────

type Stop = { k: number; y: number; locked?: boolean };
/** Même toucher que GridStage, sur une seule dimension : k est un numéro de cran. */
function useSlide(o: { w: number; h: number; x0: number; notch: number; min: number; max: number; stops: readonly Stop[]; active: number; onActive: (i: number) => void; onSet: (i: number, k: number) => void; onAdd?: ((k: number) => number | null) | undefined; onDone?: () => void; disabled: boolean }) {
  const drag = useRef<{ i: number; x0: number; from: number; at: number; px: number; moved: boolean } | null>(null);
  const [lens, setLens] = useState(false);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (o.disabled) return;
    const { px, py, scale } = svgPoint(e, o.w, o.h), k = clamp(Math.round(o.min + (px - o.x0) / o.notch), o.min, o.max);
    let i = -1, d = Math.max(o.notch * 1.1, 26 / scale);
    o.stops.forEach((s, j) => { if (s.locked) return; const q = Math.abs(o.x0 + (s.k - o.min) * o.notch - px) + Math.abs(s.y - py) * 0.12 - (j === o.active ? 3 : 0); if (q < d) { d = q; i = j; } });
    let at = i >= 0 ? o.stops[i]!.k : k;
    if (i < 0) {
      const made = o.onAdd?.(k) ?? null;
      if (made !== null) i = made;
      else { i = o.stops[o.active]?.locked ? o.stops.findIndex((s) => !s.locked) : o.active; if (i < 0 || !o.stops[i]) return; o.onSet(i, k); }
      at = k; tick();
    }
    o.onActive(i);
    drag.current = { i, x0: e.clientX, from: at, at, px: o.notch * scale, moved: false };
    setLens(isTouch(e)); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) < DEAD) return;
    d.moved = true;
    const k = clamp(settle(d.from + travel(dx, d.px), d.at), o.min, o.max);
    if (k === d.at) return;
    d.at = k; o.onSet(d.i, k); tick();
  };
  const up = () => { if (drag.current) o.onDone?.(); drag.current = null; setLens(false); };
  return { lens, on: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } };
}

type Traced = Extract<PlusBoard, { kind: "area" }>["curve"];
const curveY = (c: Traced, x: number): number => {
  if ("coeffs" in c) return c.coeffs.reduceRight((s, k) => s * x + k, 0);
  const p = c.path, i = clamp(p.findIndex((q) => q.x >= x), 1, p.length - 1), a = p[i - 1]!, b = p[i]!;
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
};
const tracePath = (c: Traced, g: Grid, sx: (x: number) => number, sy: (y: number) => number) => ("coeffs" in c ? curvePath(c.coeffs, g, sx, sy) : `M${c.path.map((p) => `${sx(p.x)} ${sy(p.y)}`).join("L")}`);
/** Abscisses où la courbe existe : tout le cadre, ou la ligne brisée d'un bout à l'autre. */
const domain = (c: Traced, g: Grid): [number, number] => ("path" in c ? [Math.max(g.xmin, c.path[0]!.x), Math.min(g.xmax, c.path.at(-1)!.x)] : [g.xmin, g.xmax]);

// ───────── repères sur une courbe ─────────

function SpotsBoard({ board: b, value, onChange, disabled, review }: Props<"spots">) {
  const t = useT().answer.plus, tb = useT().answer.board, g = b.grid, H = planeHeight(g, W), u = (W - 2 * PAD) / (g.xmax - g.xmin);
  const ks = value ? value.split(",").map((s) => Math.round(readRat(s) * b.ticks)) : [], [sel, setSel] = useState(0), active = Math.min(sel, Math.max(0, ks.length - 1));
  const emit = (xs: number[]) => onChange(xs.map((k) => { const [n, d] = frac(k, b.ticks); return d === 1 ? String(n) : `${n}/${d}`; }).join(","));
  const [lo, hi] = domain(b.curve, g), min = lo * b.ticks, max = hi * b.ticks, notch = u / b.ticks;
  const SY = (y: number) => PAD + ((g.ymax - clamp(y, g.ymin, g.ymax)) * (H - 2 * PAD)) / (g.ymax - g.ymin), SX = (x: number) => PAD + (x - g.xmin) * u;
  const stops = ks.map((k) => ({ k, y: SY(curveY(b.curve, k / b.ticks)) }));
  const set = (i: number, k: number) => { if (!disabled && ks[i] !== k) emit(ks.map((x, j) => (j === i ? clamp(k, min, max) : x))); };
  const add = (k: number) => { if (ks.length >= 4) return null; emit([...ks, k]); return ks.length; };
  const remove = () => { emit(ks.filter((_, i) => i !== active)); setSel(0); };
  const s = useSlide({ w: W, h: H, x0: SX(lo), notch, min, max, stops, active, onActive: setSel, onSet: set, onAdd: add, disabled });
  const label = (k: number) => `x = ${halfText(k / b.ticks)}`, want = sol(review, "spots")?.at.map((x) => Math.round(x * b.ticks)) ?? null;
  const key = (i: number) => (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); set(i, ks[i]! + (e.key === "ArrowLeft" ? -1 : 1)); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); }
  };
  const draw = (live: boolean) => (
    <Plane {...g} w={W}>
      {(sx, sy) => (
        <>
          {b.level !== null ? <path d={`M${sx(g.xmin)} ${sy(b.level)}H${sx(g.xmax)}`} stroke={LEAF} strokeWidth={2.5} strokeDasharray="7 6" /> : null}
          {b.other ? <path d={tracePath(b.other, g, sx, sy)} fill="none" stroke={CLAY} strokeWidth={3.5} strokeLinecap="round" /> : null}
          <path d={tracePath(b.curve, g, sx, sy)} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          {ks.map((k, i) => {
            const x = SX(k / b.ticks), y = stops[i]!.y, on = i === active && !disabled, ok = want ? want.includes(k) : null;
            if (!live) return <circle key={i} cx={x} cy={y} r={4} fill="none" stroke="var(--color-soleil-500)" strokeWidth={1.8} />;
            return (
              <g key={i} role="slider" tabIndex={disabled ? -1 : 0} aria-label={t.spot(i + 1)} aria-valuemin={min / b.ticks} aria-valuemax={max / b.ticks} aria-valuenow={k / b.ticks} aria-valuetext={label(k)} onKeyDown={key(i)} onFocus={() => setSel(i)} className={focusRing}>
                <path d={`M${x} ${y}V${SY(0)}`} stroke={ok === false ? CLAY : INK} strokeWidth={1.8} strokeDasharray="4 4" />
                <circle className="anneau" cx={x} cy={y} r={15} fill={on ? "rgb(249 201 55 / 0.28)" : "transparent"} stroke={on ? SUN : "transparent"} strokeWidth={3} />
                <circle cx={x} cy={y} r={8} fill={ok === null ? SUN : ok ? LEAF : CLAY} stroke={ok === null ? INK : "#fff"} strokeWidth={3} />
                {ok === false ? <path d={`M${x - 3} ${y - 3}l6 6m0-6-6 6`} stroke="#fff" strokeWidth={2} strokeLinecap="round" /> : null}
              </g>
            );
          })}
        </>
      )}
    </Plane>
  );
  const cur = ks[active];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.spotsHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} {...s.on} data-jeu="reperes" className={cn(boardFrame, frameTone(review?.correct), !disabled && "cursor-crosshair")}>
        {draw(true)}
        {want ? want.filter((k) => !ks.includes(k)).map((k, i) => { const x = SX(k / b.ticks), y = SY(curveY(b.curve, k / b.ticks)); return <g key={i} className="animate-pose" data-bonne><path d={`M${x} ${y}V${SY(0)}`} stroke={LEAF} strokeWidth={2} strokeDasharray="4 4" /><circle cx={x} cy={y} r={9} fill={LEAF} stroke="#fff" strokeWidth={3} /><text x={x} y={y - 15 < 14 ? y + 26 : y - 15} textAnchor="middle" fontSize={13} fontWeight={700} fill={KOLA7} {...HALO} style={FONT}>{label(k)}</text></g>; }) : null}
        {review?.correct ? stops.map((p, i) => <Burst key={i} x={SX(p.k / b.ticks)} y={p.y} r={26} delay={i * 120} />) : null}
        {s.lens && cur !== undefined && !disabled ? <Lens x={SX(cur / b.ticks)} y={stops[active]!.y} w={W} label={label(cur)}>{draw(false)}</Lens> : null}
      </svg>
      {review ? (review.correct ? null : <Legend items={[{ color: CLAY, label: t.wrongSpot }, { color: LEAF, label: tb.right }]} />) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label={tb.pieces}>
            {ks.map((k, i) => <button key={i} type="button" role="radio" aria-checked={i === active} onClick={() => setSel(i)} className={cn(toolClass(i === active), "font-mono tabular-nums")}>{label(k)}</button>)}
          </div>
          {ks.length ? <><Notch onStep={() => set(active, cur! - 1)} label={tb.move("left")}>←</Notch><Notch onStep={() => set(active, cur! + 1)} label={tb.move("right")}>→</Notch></> : null}
          {ks.length < 4 ? <button type="button" className={toolClass()} onClick={() => { const free = [Math.round((min + max) / 2), min + b.ticks, max - b.ticks, min + 2 * b.ticks].find((k) => !ks.includes(k))!; setSel(add(free)!); }}>{t.addSpot}</button> : null}
          {ks.length ? <button type="button" className={toolClass()} onClick={remove}>{t.removeSpot}</button> : null}
        </div>
      )}
      <p aria-live="polite" className="min-h-6 text-center text-sm text-encre-3">{ks.length ? tb.placed(ks.length) : t.noSpot}</p>
    </fieldset>
  );
}

// ───────── aire à délimiter ─────────

function AreaBoard({ board: b, value, onChange, disabled, lang, review }: Props<"area">) {
  const t = useT().answer.plus, tb = useT().answer.board, id = useId(), g = b.grid, H = planeHeight(g, W), u = (W - 2 * PAD) / (g.xmax - g.xmin);
  const read = value.split(";").map((s) => Math.round(readRat(s) * b.ticks)), ks = (read.length === 2 && read.every(Number.isFinite) ? read : b.start.map((x) => x * b.ticks)) as [number, number];
  const [active, setActive] = useState(b.lock ? 1 : 0), [lo, hi] = domain(b.curve, g), min = lo * b.ticks, max = hi * b.ticks;
  const SX = (x: number) => PAD + (x - g.xmin) * u, SY = (y: number) => PAD + ((g.ymax - clamp(y, g.ymin, g.ymax)) * (H - 2 * PAD)) / (g.ymax - g.ymin), base = SY(0);
  const emit = (xs: readonly number[]) => onChange(xs.map((k) => halfText(k / b.ticks, false)).join(";"));
  /** Une borne ne traverse jamais l'autre : il reste toujours au moins un cran entre elles. */
  const set = (i: number, k: number) => { if (disabled || (b.lock && i === 0)) return; const q = i ? clamp(k, ks[0] + 1, max) : clamp(k, min, ks[1] - 1); if (q !== ks[i]) emit(i ? [ks[0], q] : [q, ks[1]]); };
  const stops: Stop[] = ks.map((k, i) => ({ k, y: base, locked: b.lock && i === 0 }));
  const s = useSlide({ w: W, h: H, x0: SX(lo), notch: u / b.ticks, min, max, stops, active, onActive: setActive, onSet: set, disabled });
  const band = (a: number, z: number) => { const n = 48, at = (i: number) => a + ((z - a) * i) / n; return `M${SX(a)} ${base}${Array.from({ length: n + 1 }, (_, i) => `L${SX(at(i))} ${SY(curveY(b.curve, at(i)))}`).join("")}L${SX(z)} ${base}Z`; };
  const want = sol(review, "area")?.at ?? null, showing = !!want && !review!.correct, names = [t.leftEnd, t.rightEnd] as const;
  const [run, setRun] = useState(0), T = ease(useTween(showing ? run + 1 : 0, 1400)), go = showing ? want!.map((x, i) => ks[i]! / b.ticks + (x - ks[i]! / b.ticks) * T) as [number, number] : null;
  const draw = (live: boolean) => (
    <Plane {...g} w={W}>
      {(sx, sy) => (
        <>
          <defs><pattern id={`${id}h`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgb(249 201 55 / 0.35)" /><line x1="0" y1="0" x2="0" y2="7" stroke="var(--color-soleil-500)" strokeWidth="2" /></pattern></defs>
          <path d={band(ks[0] / b.ticks, ks[1] / b.ticks)} fill={review ? (review.correct ? "rgb(34 135 77 / 0.25)" : "rgb(212 98 45 / 0.18)") : `url(#${id}h)`} />
          <path d={tracePath(b.curve, g, sx, sy)} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          {ks.map((k, i) => {
            const x = SX(k / b.ticks), on = i === active && !disabled, locked = b.lock && i === 0;
            return (
              <g key={i} role="slider" tabIndex={disabled || locked ? -1 : 0} aria-label={names[i]} aria-valuemin={min / b.ticks} aria-valuemax={max / b.ticks} aria-valuenow={k / b.ticks} onFocus={() => !locked && setActive(i)} className={focusRing}
                onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); set(i, k + (e.key === "ArrowLeft" ? -1 : 1)); } }}>
                <path d={`M${x} ${base}V${Math.min(SY(curveY(b.curve, k / b.ticks)), base - 26)}`} stroke={review ? (review.correct ? LEAF : CLAY) : INK} strokeWidth={3.5} strokeLinecap="round" />
                {live ? <circle className="anneau" cx={x} cy={base} r={17} fill={on ? "rgb(249 201 55 / 0.28)" : "transparent"} stroke={on ? SUN : "transparent"} strokeWidth={3} /> : null}
                <rect x={x - 9} y={base - 9} width={18} height={18} rx={locked ? 3 : 9} fill={locked ? INK : live ? SUN : "none"} stroke={INK} strokeWidth={live ? 3 : 1.5} />
                {live ? <path d={locked ? `M${x - 4} ${base}h8` : `M${x - 2.5} ${base - 3}l-3 3 3 3M${x + 2.5} ${base - 3}l3 3-3 3`} stroke={locked ? "#fff" : INK} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
              </g>
            );
          })}
        </>
      )}
    </Plane>
  );
  const nice = (k: number) => halfText(k / b.ticks);
  return (
    <fieldset disabled={disabled && !review} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{b.lock ? t.areaHelpOne : t.areaHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} {...s.on} data-jeu="aire" className={cn(boardFrame, frameTone(review?.correct), !disabled && "cursor-ew-resize")}>
        {draw(true)}
        {go ? <g data-bonne><path d={band(go[0], go[1])} fill="rgb(34 135 77 / 0.28)" stroke={LEAF} strokeWidth={3} strokeLinejoin="round" />{T === 1 ? want!.map((x, i) => <text key={i} x={SX(x)} y={base - 14} textAnchor="middle" fontSize={14} fontWeight={700} fill={KOLA7} {...HALO} style={FONT}>{halfText(x)}</text>) : null}</g> : null}
        {review?.correct ? ks.map((k, i) => <Burst key={i} x={SX(k / b.ticks)} y={base} r={26} delay={i * 120} />) : null}
        {s.lens && !disabled ? <Lens x={SX(ks[active]! / b.ticks)} y={base} w={W} label={`${lang === "en" ? "at" : "en"} ${nice(ks[active]!)}`}>{draw(false)}</Lens> : null}
      </svg>
      {review ? (showing ? (
        <div className="space-y-2 text-center"><Legend items={[{ color: CLAY, label: tb.yours }, { color: LEAF, label: tb.right }]} /><button type="button" onClick={() => setRun((n) => n + 1)} className={toolClass()} data-revoir>{tb.replay}</button></div>
      ) : null) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex gap-1.5" role="radiogroup" aria-label={tb.pieces}>
            {ks.map((k, i) => (b.lock && i === 0 ? null : <button key={i} type="button" role="radio" aria-checked={i === active} onClick={() => setActive(i)} className={cn(toolClass(i === active), "py-1 leading-tight")}><span className="block text-xs opacity-80">{names[i]}</span><span className="block font-mono font-bold tabular-nums">{nice(k)}</span></button>))}
          </div>
          <Notch onStep={() => set(active, ks[active]! - 1)} label={tb.move("left")}>←</Notch><Notch onStep={() => set(active, ks[active]! + 1)} label={tb.move("right")}>→</Notch>
        </div>
      )}
      <p aria-live="polite" className="min-h-6 text-center text-sm text-encre-3">{review ? null : t.areaFrom(nice(ks[0]), nice(ks[1]))}</p>
    </fieldset>
  );
}

// ───────── région du plan ─────────

type HalfPlane = { a: number; b: number; c: number };
/** Partie d'un polygone où s·(ax + by − c) ≥ 0. */
function cut(poly: Pt[], l: HalfPlane, s: 1 | -1): Pt[] {
  const f = (p: Pt) => s * (l.a * p.x + l.b * p.y - l.c), out: Pt[] = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]!, x = f(p), y = f(q); if (x >= 0) out.push(p); if ((x > 0 && y < 0) || (x < 0 && y > 0)) { const k = x / (x - y); out.push({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }); } });
  return out;
}
const areaOf = (ps: readonly Pt[]) => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]!; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;
/** Les morceaux que les droites découpent dans le cadre, chacun avec son signe pour chaque droite. */
export function regionsOf(g: Grid, lines: readonly HalfPlane[]): { signs: string; poly: Pt[] }[] {
  let out = [{ signs: "", poly: [{ x: g.xmin, y: g.ymin }, { x: g.xmax, y: g.ymin }, { x: g.xmax, y: g.ymax }, { x: g.xmin, y: g.ymax }] as Pt[] }];
  for (const l of lines) out = out.flatMap((r) => ([["-", -1], ["+", 1]] as const).map(([c, s]) => ({ signs: r.signs + c, poly: cut(r.poly, l, s) })).filter((r) => areaOf(r.poly) > 1e-6));
  return out;
}
const LINE_LOOK = [{ color: CLAY, dash: undefined }, { color: "var(--color-ndop-500)", dash: "10 6" }, { color: "var(--color-soleil-700)", dash: "2 7" }, { color: KOLA7, dash: "12 5 2 5" }] as const;

function RegionBoard({ board: b, value, onChange, disabled, review }: Props<"region">) {
  const t = useT().answer.plus, tb = useT().answer.board, id = useId(), g = b.grid, H = planeHeight(g, W);
  const cells = useMemo(() => regionsOf(g, b.lines), [g, b.lines]), at = cells.findIndex((c) => c.signs === value), want = sol(review, "region")?.signs ?? null;
  const pick = (i: number) => { if (disabled) return; onChange(cells[(i + cells.length) % cells.length]!.signs); tick(); };
  const key = (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key as "ArrowUp"]; if (d) { e.preventDefault(); pick(at < 0 ? 0 : at + d); } };
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.regionHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} data-jeu="region" className={cn(boardFrame, frameTone(review?.correct), "touch-manipulation")} role="radiogroup" aria-label={t.regions(cells.length)} onKeyDown={key}>
        <defs><pattern id={`${id}r`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="rgb(249 201 55 / 0.45)" /><line x1="0" y1="0" x2="0" y2="9" stroke="var(--color-soleil-500)" strokeWidth="3" /></pattern></defs>
        <Plane {...g} w={W}>
          {(sx, sy) => (
            <>
              {cells.map((c, i) => {
                const mine = i === at, right = want === c.signs, fill = review ? (right ? "rgb(34 135 77 / 0.35)" : mine ? "rgb(212 98 45 / 0.30)" : "transparent") : mine ? `url(#${id}r)` : "transparent";
                return <path key={c.signs} role="radio" aria-checked={mine} aria-label={t.region(i + 1)} tabIndex={disabled ? -1 : mine || (at < 0 && i === 0) ? 0 : -1} data-region={c.signs} d={`M${c.poly.map((p) => `${sx(p.x)} ${sy(p.y)}`).join("L")}Z`} fill={fill} stroke="transparent" pointerEvents="all"
                  className={cn("outline-none focus-visible:stroke-soleil-400 focus-visible:[stroke-width:4]", !disabled && !mine && "cursor-pointer hover:fill-ndop-100/60")} onClick={() => pick(i)} {...(right && review && !review.correct ? { "data-bonne": true } : {})} />;
              })}
              {b.lines.map((l, i) => {
                const edge = cutLine(g, l); if (!edge) return null; const [p, q] = edge, look = LINE_LOOK[i % 4]!;
                return <line key={i} x1={sx(p.x)} y1={sy(p.y)} x2={sx(q.x)} y2={sy(q.y)} stroke={look.color} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={look.dash} pointerEvents="none" />;
              })}
              {review?.correct && at >= 0 ? (() => { const ps = cells[at]!.poly, m = { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length }; return <Burst x={sx(m.x)} y={sy(m.y)} r={34} />; })() : null}
            </>
          )}
        </Plane>
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[0.950rem] font-semibold">
        {b.lines.map((l, i) => <li key={i} className="inline-flex items-center gap-1.5"><svg width="34" height="8" aria-hidden><line x1="2" x2="32" y1="4" y2="4" stroke={LINE_LOOK[i % 4]!.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={LINE_LOOK[i % 4]!.dash} /></svg>{l.text}</li>)}
      </ul>
      {review ? (review.correct ? null : <Legend items={[{ color: "var(--color-laterite-300)", label: tb.yours }, { color: LEAF, label: tb.right }]} />) : (
        <div className="flex items-center justify-center gap-2">
          <Notch onStep={() => pick(at < 0 ? 0 : at - 1)} label={t.prevRegion}>←</Notch>
          <span aria-live="polite" className="min-w-36 text-center text-sm font-semibold text-encre-2">{at < 0 ? t.noRegion : t.region(at + 1)}</span>
          <Notch onStep={() => pick(at < 0 ? 0 : at + 1)} label={t.nextRegion}>→</Notch>
        </div>
      )}
    </fieldset>
  );
}
/** Les deux points où la droite ax + by = c sort du cadre. */
function cutLine(g: Grid, l: HalfPlane): [Pt, Pt] | null {
  const ps: Pt[] = [];
  if (l.b !== 0) for (const x of [g.xmin, g.xmax]) { const y = (l.c - l.a * x) / l.b; if (y >= g.ymin && y <= g.ymax) ps.push({ x, y }); }
  if (l.a !== 0) for (const y of [g.ymin, g.ymax]) { const x = (l.c - l.b * y) / l.a; if (x >= g.xmin && x <= g.xmax) ps.push({ x, y }); }
  const p = ps[0], q = p && ps.find((r) => Math.hypot(r.x - p.x, r.y - p.y) > 1e-6);
  return p && q ? [p, q] : null;
}

// ───────── tableau de signes ─────────

const SIGN_TEXT: Record<string, string> = { "+": "+", "-": "−", "0": "0", "!": "‖", "|": "|", u: "↗", d: "↘" };
/** Ce qui peut aller dans une case, selon sa ligne et sa colonne. */
const symbolsOf = (kind: "sign" | "var", k: number) => (kind === "var" ? ["u", "d"] : k % 2 ? ["0", "!", "|"] : ["+", "-"]);

function SignsBoard({ board: b, value, onChange, disabled, review }: Props<"signs">) {
  const t = useT().answer.plus, tb = useT().answer.board, n = b.rows[0]!.cells.length;
  const rows = (() => { const r = value.split("/").map((x) => [...x]); return r.length === b.rows.length && r.every((x) => x.length === n) ? r : b.rows.map((x) => x.cells.map((c) => c ?? "?")); })();
  const open = b.rows.flatMap((r, i) => r.cells.flatMap((c, k) => (c === null ? [{ i, k }] : []))), empty = open.find(({ i, k }) => rows[i]![k] === "?");
  const [sel, setSel] = useState<{ i: number; k: number }>(open[0]!), cells = useRef(new Map<string, HTMLButtonElement>());
  const want = sol(review, "signs")?.rows ?? null, busy = b.rows[sel.i]!, choices = symbolsOf(busy.kind, sel.k);
  const put = (c: string, at = sel) => {
    if (disabled || !symbolsOf(b.rows[at.i]!.kind, at.k).includes(c)) return;
    const next = rows.map((r, i) => r.map((x, k) => (i === at.i && k === at.k ? c : x)));
    onChange(next.map((r) => r.join("")).join("/")); tick();
    // la case suivante encore vide attend déjà : on remplit la ligne sans revenir la toucher
    const from = open.findIndex((o) => o.i === at.i && o.k === at.k), after = [...open.slice(from + 1), ...open.slice(0, from)].find((o) => next[o.i]![o.k] === "?");
    if (after) { setSel(after); cells.current.get(`${after.i}.${after.k}`)?.focus({ preventScroll: true }); }
  };
  const key = (i: number, k: number) => (e: KeyboardEvent) => {
    const typed = { "+": "+", "-": "-", "0": "0", "|": "|", "!": "!", ArrowUp: "u", ArrowDown: "d" }[e.key];
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); const at = open.findIndex((o) => o.i === i && o.k === k), to = open[(at + (e.key === "ArrowLeft" ? -1 : 1) + open.length) % open.length]!; setSel(to); cells.current.get(`${to.i}.${to.k}`)?.focus(); }
    else if (typed && symbolsOf(b.rows[i]!.kind, k).includes(typed)) { e.preventDefault(); put(typed, { i, k }); }
  };
  const where = (k: number) => (k % 2 ? t.atX(b.xs[(k + 1) / 2]!) : t.betweenX(b.xs[k / 2]!, b.xs[k / 2 + 1]!));
  const glyph = (kind: "sign" | "var", c: string, tone: string) => (kind === "var" && (c === "u" || c === "d")
    ? <svg viewBox="0 0 40 40" className="mx-auto h-9 w-full max-w-10" aria-hidden><path d={c === "u" ? "M6 33 34 7m0 0H21m13 0v13" : "M6 7l28 26m0 0H21m13 0V20"} stroke={tone} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    : c === "!" ? <svg viewBox="0 0 16 40" className="mx-auto h-9" aria-hidden><path d="M5 2v36M11 2v36" stroke={tone} strokeWidth="2.500" /></svg>
    : c === "|" ? <svg viewBox="0 0 16 40" className="mx-auto h-9" aria-hidden><path d="M8 2v36" stroke={tone} strokeWidth="2" strokeDasharray="4 4" /></svg>
    : <span className="font-display text-2xl leading-none font-extrabold" style={{ color: tone }}>{SIGN_TEXT[c] ?? ""}</span>);
  const grid = { gridTemplateColumns: `minmax(4.500rem, auto) ${Array.from({ length: n }, (_, k) => (k % 2 ? "minmax(1.900rem, 2.600rem)" : "minmax(2.300rem, 1fr)")).join(" ")}` };
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.signsHelp}</legend>
      <div className={cn("mx-auto w-full max-w-md overflow-x-auto rounded-2xl border-2 bg-white", frameTone(review?.correct))} data-jeu="tableau">
        <div className="grid min-w-fit" style={grid} role="table" aria-label={t.signsTable}>
          <div role="row" className="contents">
            <div role="columnheader" className="sticky left-0 z-10 grid place-items-center border-r-2 border-b-2 border-ndop-200 bg-ndop-50 px-2 py-2 font-mono font-bold">x</div>
            {Array.from({ length: n }, (_, k) => (
              <div key={k} role="columnheader" aria-label={where(k)} className="relative border-b-2 border-ndop-200 bg-ndop-50 py-2 text-center font-mono text-[0.950rem] font-bold tabular-nums">
                {k % 2 ? b.xs[(k + 1) / 2] : k === 0 ? <span className="absolute left-1">{b.xs[0]}</span> : k === n - 1 ? <span className="absolute right-1">{b.xs.at(-1)}</span> : null}
              </div>
            ))}
          </div>
          {b.rows.map((r, i) => (
            <div key={i} role="row" className="contents">
              <div role="rowheader" className={cn("sticky left-0 z-10 grid place-items-center border-r-2 border-ndop-200 bg-white px-2 py-1 text-center font-mono text-sm font-bold whitespace-nowrap", i > 0 && "border-t", i === b.rows.length - 1 && "bg-soleil-100")}>{r.label}</div>
              {r.cells.map((given, k) => {
                const c = rows[i]![k]!, on = !disabled && sel.i === i && sel.k === k, right = want?.[i]![k] ?? null, bad = right !== null && given === null && c !== right;
                const box = cn("relative grid min-h-12 place-items-center border-ndop-100", i > 0 && "border-t", i === b.rows.length - 1 && "bg-soleil-100/40");
                if (given !== null) return <div key={k} role="cell" className={box}>{given === "." ? null : glyph(r.kind, given, "var(--color-encre-2)")}</div>;
                return (
                  <div key={k} role="cell" className={box}>
                    <button type="button" ref={(el) => { if (el) cells.current.set(`${i}.${k}`, el); else cells.current.delete(`${i}.${k}`); }} aria-label={`${r.label}, ${where(k)} : ${c === "?" ? t.emptyCell : t.symbol(c)}`} aria-pressed={on} disabled={disabled} data-case={`${i}.${k}`}
                      onClick={() => setSel({ i, k })} onKeyDown={key(i, k)}
                      className={cn("grid size-full min-h-11 place-items-center rounded-lg border-2 touch-manipulation focus-visible:outline-3 focus-visible:outline-soleil-400",
                        want ? (bad ? "border-laterite-300 bg-laterite-50" : "border-transparent bg-kola-50") : on ? "border-soleil-400 bg-soleil-100" : c === "?" ? "border-dashed border-ndop-300 bg-ndop-50" : "border-transparent hover:border-ndop-300")}>
                      {bad ? <span className="flex flex-col items-center" data-bonne><span className="opacity-60 [&_*]:!text-sm"><s className="text-sm font-bold text-laterite-700">{SIGN_TEXT[c]}</s></span><span className="-mt-0.5 animate-pose">{glyph(r.kind, right!, KOLA7)}</span></span> : c === "?" ? <span className="text-encre-3">·</span> : glyph(r.kind, c, want ? KOLA7 : INK)}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {review ? (review.correct ? null : <p className="text-center text-sm font-semibold text-encre-2">{t.signsReview}</p>) : (
        <div className="space-y-2 text-center">
          <p className="text-sm text-encre-2" aria-live="polite"><span className="font-mono font-semibold text-encre">{busy.label}</span>, {where(sel.k)}</p>
          <div className="flex justify-center gap-2" role="group" aria-label={t.chooseSymbol}>
            {choices.map((c) => <button key={c} type="button" aria-label={t.symbol(c)} data-signe={c} onClick={() => put(c)} className="grid h-13 min-w-16 place-items-center rounded-2xl border-2 border-ndop-300 bg-white px-3 shadow-[0_3px_0_0_var(--color-ndop-200)] touch-manipulation hover:border-ndop-500 active:translate-y-0.5 active:shadow-none">{glyph(busy.kind, c, INK)}</button>)}
          </div>
          <p className="text-sm text-encre-3">{empty ? t.cellsLeft(open.filter(({ i, k }) => rows[i]![k] === "?").length) : t.allSet}</p>
        </div>
      )}
    </fieldset>
  );
}

// ───────── arbre de probabilités ─────────

const TREE_H = 262, BW = 52, BH = 30;
/** Centre de chaque étiquette : P(A), P(Ā), puis les quatre branches du second niveau. */
const SLOTS: readonly Pt[] = [{ x: 52, y: 97 }, { x: 52, y: 165 }, { x: 207, y: 50 }, { x: 207, y: 90 }, { x: 207, y: 172 }, { x: 207, y: 212 }];
const NODE = { x0: 83, x1: 170, ya: 70, yb: 192, leaf: 246, ys: [32, 108, 154, 230] } as const;

function TreeBoard({ board: b, value, onChange, disabled, lang, review }: Props<"tree">) {
  const t = useT().answer.plus, tb = useT().answer.board;
  const read = value.split(","), vals = read.length === 6 ? read : b.fixed.map((x) => x ?? ""), open = b.fixed.flatMap((x, i) => (x === null ? [i] : []));
  const [sel, setSel] = useState(open.find((i) => !vals[i]) ?? open[0]!), drag = useRef<{ v: string; from: number | null; x0: number; y0: number; moved: boolean } | null>(null), [ghost, setGhost] = useState<{ v: string; x: number; y: number } | null>(null);
  const text = (v: string) => b.tiles.find((x) => x.v === v)?.text[lang] ?? v, want = sol(review, "tree")?.probs ?? null;
  const cols = 5, tray = b.tiles.map((x, i) => ({ ...x, x: 10 + BW / 2 + (i % cols) * 66, y: TREE_H + 28 + Math.floor(i / cols) * 44 })), H = review ? TREE_H : TREE_H + 12 + Math.ceil(b.tiles.length / cols) * 44;
  const names = (i: number) => (i < 2 ? b.first[i]! : `${b.first[i < 4 ? 0 : 1]}, ${b.second[i % 2]}`);
  const write = (i: number, v: string) => { const next = vals.map((x, j) => (j === i ? v : x)); onChange(next.join(",")); return next; };
  /** Poser une étiquette ; la branche vide suivante est déjà choisie. */
  const drop = (i: number, v: string) => { if (disabled || b.fixed[i] !== null) return; const next = write(i, v), from = open.indexOf(i), after = [...open.slice(from + 1), ...open.slice(0, from)].find((j) => !next[j]); setSel(after ?? i); tick(12); };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { px, py } = svgPoint(e, W, H), tile = tray.find((x) => Math.abs(x.x - px) <= BW / 2 + 6 && Math.abs(x.y - py) <= BH / 2 + 6), slot = open.find((i) => Math.abs(SLOTS[i]!.x - px) <= BW / 2 + 5 && Math.abs(SLOTS[i]!.y - py) <= BH / 2 + 4);
    if (tile) drag.current = { v: tile.v, from: null, x0: e.clientX, y0: e.clientY, moved: false };
    else if (slot !== undefined) { setSel(slot); if (!vals[slot]) return; drag.current = { v: vals[slot]!, from: slot, x0: e.clientX, y0: e.clientY, moved: false }; }
    else return;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < DEAD) return;
    d.moved = true; const { px, py } = svgPoint(e, W, H); setGhost({ v: d.v, x: px, y: py - (isTouch(e) ? 26 : 0) });
  };
  const near = (p: Pt) => { let best = -1, d = 46; for (const i of open) { const q = Math.hypot(SLOTS[i]!.x - p.x, (SLOTS[i]!.y - p.y) * 1.3); if (q < d) { d = q; best = i; } } return best; };
  const up = () => {
    const d = drag.current; drag.current = null; setGhost(null); if (!d) return;
    if (!d.moved) { if (d.from === null) drop(sel, d.v); return; }
    const i = ghost ? near(ghost) : -1;
    if (d.from !== null && i !== d.from) { // une étiquette retirée de sa branche : ailleurs, ou rendue
      const next = vals.map((x, j) => (j === d.from ? "" : j === i ? d.v : x)); onChange(next.join(",")); setSel(d.from); tick();
    } else if (i >= 0 && d.from === null) drop(i, d.v);
  };
  const key = (i: number) => (e: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key as "ArrowUp"];
    if (step) { e.preventDefault(); const k = b.tiles.findIndex((x) => x.v === vals[i]), n = b.tiles.length; write(i, b.tiles[k < 0 ? (step > 0 ? 0 : n - 1) : (k + step + n) % n]!.v); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); write(i, ""); }
  };
  const aim = ghost ? near(ghost) : -1;
  const card = (x: number, y: number, label: string, o: { fill: string; stroke: string; color: string; dash?: boolean; w?: number }) => (
    <><rect x={x - BW / 2} y={y - BH / 2} width={BW} height={BH} rx={9} fill={o.fill} stroke={o.stroke} strokeWidth={o.w ?? 2.5} strokeDasharray={o.dash ? "5 4" : undefined} /><text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={label.length > 5 ? 13 : 15.5} fontWeight={700} fill={o.color} style={FONT}>{label}</text></>
  );
  const node = (y: number, s: string) => <><rect x={NODE.x0} y={y - 15} width={NODE.x1 - NODE.x0} height={30} rx={15} fill={INK} /><text x={(NODE.x0 + NODE.x1) / 2} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={s.length > 11 ? 10.5 : 12.5} fontWeight={700} fill="#fff" style={FONT}>{s}</text></>;
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.treeHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setGhost(null); }} data-jeu="arbre" className={cn(boardFrame, frameTone(review?.correct))}>
        <g fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round">
          <path d={`M12 131L${NODE.x0} ${NODE.ya}M12 131L${NODE.x0} ${NODE.yb}`} />
          {NODE.ys.map((y, i) => <path key={i} d={`M${NODE.x1} ${i < 2 ? NODE.ya : NODE.yb}L${NODE.leaf} ${y}`} />)}
        </g>
        <circle cx={12} cy={131} r={6} fill={SUN} stroke={INK} strokeWidth={2.5} />
        {node(NODE.ya, b.first[0])}{node(NODE.yb, b.first[1])}
        {NODE.ys.map((y, i) => <text key={i} x={NODE.leaf + 6} y={y} dominantBaseline="central" fontSize={12.5} fontWeight={600} fill="var(--color-encre)" style={FONT}>{b.second[i % 2]}</text>)}
        {SLOTS.map((p, i) => {
          const fixed = b.fixed[i] !== null, v = vals[i]!, on = !disabled && sel === i, right = want?.[i] ?? null, bad = right !== null && !fixed && v !== right;
          if (fixed) return <g key={i}>{card(p.x, p.y, text(v), { fill: "var(--color-ndop-100)", stroke: "var(--color-ndop-300)", color: INK })}</g>;
          return (
            <g key={i} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-label={t.branch(names(i))} aria-valuenow={v ? readRat(v) : undefined} aria-valuetext={v ? text(v) : t.emptyCell} onKeyDown={key(i)} onFocus={() => setSel(i)} data-branche={i} className={focusRing}>
              {on || aim === i ? <rect x={p.x - BW / 2 - 5} y={p.y - BH / 2 - 5} width={BW + 10} height={BH + 10} rx={13} fill={aim === i ? "rgb(249 201 55 / 0.55)" : "rgb(249 201 55 / 0.28)"} /> : null}
              {bad ? <g data-bonne><g opacity={0.85}>{card(p.x, p.y, text(v), { fill: "#fff", stroke: CLAY, color: CLAY7 })}</g><path d={`M${p.x - 21} ${p.y + 6}L${p.x + 21} ${p.y - 6}`} stroke={CLAY} strokeWidth={2.5} strokeLinecap="round" /><g className="animate-pose">{card(p.x + (i < 2 ? 0 : -2), p.y + (i % 2 ? 26 : -26), text(right!), { fill: LEAF, stroke: "#fff", color: "#fff" })}</g></g>
                : v ? card(p.x, p.y, text(v), want ? { fill: LEAF, stroke: "#fff", color: "#fff" } : { fill: SUN, stroke: INK, color: "var(--color-encre)" })
                : card(p.x, p.y, "?", { fill: "#fff", stroke: INK, color: MUTE, dash: true, w: 2 })}
              <rect className="anneau" x={p.x - BW / 2 - 3} y={p.y - BH / 2 - 3} width={BW + 6} height={BH + 6} rx={11} fill="none" stroke="transparent" strokeWidth={3} />
              {review?.correct ? <Burst x={p.x} y={p.y} r={26} delay={i * 80} /> : null}
            </g>
          );
        })}
        {review ? null : (
          <g>
            <path d={`M10 ${TREE_H}H${W - 10}`} stroke={LINE} strokeWidth={2} />
            {tray.map((x) => <g key={x.v} role="button" tabIndex={disabled ? -1 : 0} aria-label={t.putTile(x.text[lang], names(sel))} data-etiquette={x.v} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); drop(sel, x.v); } }} className={cn("cursor-grab", focusRing)}>{card(x.x, x.y + 2, x.text[lang], { fill: "var(--color-soleil-300)", stroke: INK, color: "var(--color-encre)" })}<rect className="anneau" x={x.x - BW / 2 - 3} y={x.y - BH / 2 - 1} width={BW + 6} height={BH + 6} rx={11} fill="none" stroke="transparent" strokeWidth={3} /></g>)}
          </g>
        )}
        {ghost ? <g pointerEvents="none" opacity={0.95}>{card(ghost.x, ghost.y, text(ghost.v), { fill: SUN, stroke: INK, color: "var(--color-encre)", w: 3.5 })}</g> : null}
      </svg>
      {review ? (review.correct ? null : <Legend items={[{ color: CLAY, label: tb.yours }, { color: LEAF, label: tb.right }]} />) : <p aria-live="polite" className="min-h-6 text-center text-sm text-encre-3">{open.some((i) => !vals[i]) ? t.nextBranch(names(sel)) : t.allSet}</p>}
    </fieldset>
  );
}

// ───────── affirmation à juger ─────────

/** Les deux membres d'un essai, écrits l'un sous l'autre ; l'élève compare lui-même. */
function Try({ board: b, xs }: { board: Extract<PlusBoard, { kind: "witness" }>; xs: readonly number[] }) {
  const t = useT().answer.plus, r = tryClaim(b.claim, xs), k = b.claim.kind;
  const line = (label: string, text: string) => (text ? <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-sm text-encre-3">{label}</span><span className="font-mono font-semibold tabular-nums">{text}</span></p> : null);
  return (
    <div className="mx-auto max-w-md space-y-1 rounded-2xl bg-craie px-4 py-2.5" data-essai aria-live="polite">
      {r.out ? <p className="text-sm font-semibold text-laterite-700">{t.outside}</p> : null}
      {k === "div" ? r.left.split(" ; ").map((x, i) => <div key={i}>{line(t.divide((b.claim as { by: number[] }).by[i]!), x)}</div>) : line(k === "poly" || k === "pair" ? t.leftSide : t.value, r.left)}
      {k === "div" ? line(t.divide((b.claim as { then: number }).then), r.right) : line(k === "poly" || k === "pair" ? t.rightSide : k === "prime" ? t.factored : t.divide((b.claim as { by: number }).by), r.right)}
    </div>
  );
}

function WitnessBoard({ board: b, value, onChange, disabled, lang, review }: Props<"witness">) {
  const t = useT().answer.plus, two = arity(b.claim) === 2, chosen = value && value !== "vrai" ? value.split(";").map(Number) : null;
  const [xs, setXs] = useState<number[]>(chosen ?? b.start), [seen, setSeen] = useState<number[]>([]), want = sol(review, "witness");
  const cur = chosen ?? xs, name = b.claim.kind === "poly" ? "x" : "n";
  const say = (v: readonly number[]) => (two ? `a = ${minus(v[0]!)}${lang === "en" ? ", " : " ; "}b = ${minus(v[1]!)}` : `${name} = ${minus(v[0]!)}`);
  /** Si l'élève a déjà choisi « contre-exemple », le nombre choisi suit la pièce qu'il déplace. */
  const set = (v: number[]) => { if (disabled) return; setXs(v); if (chosen) onChange(v.join(";")); };
  const WW = 340, HL = 92, x0 = 22, notch = (WW - 44) / (b.max - b.min), sx = (k: number) => x0 + (k - b.min) * notch, y = 52, k = clamp(cur[0]!, b.min, b.max);
  const slide = useSlide({ w: WW, h: HL, x0, notch, min: b.min, max: b.max, stops: [{ k, y }], active: 0, onActive: () => undefined, onSet: (_, v) => set([v]), onDone: () => setSeen((l) => [...new Set([...l, k])].slice(-12)), disabled });
  const span = b.max - b.min, every = [1, 2, 5, 10, 20].find((s) => span / s <= 11)!, marks = Array.from({ length: Math.floor(span / every) + 1 }, (_, i) => Math.ceil(b.min / every) * every + i * every).filter((v) => v <= b.max);
  const show = want && !want.truth && !(review?.correct) ? want.sample : null, g: Grid = { xmin: b.min, xmax: b.max, ymin: b.min, ymax: b.max };
  const flagW = Math.max(40, String(k).length * 11 + 18), fx = clamp(sx(k), flagW / 2 + 3, WW - flagW / 2 - 3);
  const verdict = (on: boolean, id: string, label: ReactNode, onClick: () => void, right: boolean | null) => (
    <button type="button" role="radio" aria-checked={on} data-verdict={id} disabled={disabled} onClick={onClick}
      className={cn("min-h-14 flex-1 basis-40 rounded-2xl border-2 px-3 py-2 text-[1.050rem] leading-snug font-bold touch-manipulation",
        right ? "border-kola-500 bg-kola-50 text-kola-700" : right === false && on ? "border-laterite-500 bg-laterite-50 text-laterite-700" : on ? "border-ndop-500 bg-ndop-700 text-white shadow-[0_3px_0_0_var(--color-ndop-900)]" : "border-trait bg-white text-encre shadow-[0_3px_0_0_var(--color-trait)] enabled:hover:border-ndop-300 enabled:active:translate-y-0.5 enabled:active:shadow-none")}>{label}</button>
  );
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{two ? t.witnessHelpTwo : t.witnessHelp}</legend>
      {two ? (
        <GridStage grid={g} handles={[{ x: cur[0]!, y: cur[1]!, name: say(cur), fill: SUN }]} active={0} onActive={() => undefined} onMove={(_, p) => set([p.x, p.y])} disabled={disabled} lang={lang} name="essai" correct={review?.correct}
          over={show ? (px, py) => <g className="animate-pose" data-bonne><circle cx={px(show[0]!)} cy={py(show[1]!)} r={9} fill={LEAF} stroke="#fff" strokeWidth={3} /></g> : undefined}>
          {(px, py) => <><text x={px(b.max) - 4} y={py(0) - 8} textAnchor="end" fontSize={15} fontWeight={700} fill={INK} {...HALO} style={FONT}>a</text><text x={px(0) + 9} y={py(b.max) + 12} fontSize={15} fontWeight={700} fill={INK} {...HALO} style={FONT}>b</text></>}
        </GridStage>
      ) : (
        <svg viewBox={`0 0 ${WW} ${HL}`} {...slide.on} data-jeu="essai" className={cn(boardFrame, frameTone(review?.correct), !disabled && "cursor-ew-resize")}>
          <path d={`M${x0 - 10} ${y}H${WW - 12}`} stroke={MUTE} strokeWidth={2.5} strokeLinecap="round" />
          {notch >= 5 ? Array.from({ length: span + 1 }, (_, i) => <line key={i} x1={sx(b.min + i)} x2={sx(b.min + i)} y1={y - 4} y2={y + 4} stroke={MUTE} strokeWidth={1} opacity={0.6} />) : null}
          {marks.map((v) => <g key={v}><line x1={sx(v)} x2={sx(v)} y1={y - 8} y2={y + 8} stroke={MUTE} strokeWidth={2} /><text x={sx(v)} y={y + 27} textAnchor="middle" fontSize={12} fill={MUTE} style={FONT}>{minus(v)}</text></g>)}
          {seen.filter((v) => v !== k).map((v) => <circle key={v} cx={sx(v)} cy={y} r={4} fill="var(--color-ndop-300)" />)}
          {show ? <g className="animate-pose" data-bonne><circle cx={sx(show[0]!)} cy={y} r={9} fill={LEAF} stroke="#fff" strokeWidth={3} /></g> : null}
          <g role="slider" tabIndex={disabled ? -1 : 0} aria-label={t.tryNumber(name)} aria-valuemin={b.min} aria-valuemax={b.max} aria-valuenow={k} className={focusRing} onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key as "ArrowUp"]; if (d) { e.preventDefault(); set([clamp(k + d, b.min, b.max)]); } }}>
            <circle className="anneau" cx={sx(k)} cy={y} r={16} fill={disabled ? "transparent" : "rgb(249 201 55 / 0.28)"} stroke={disabled ? "transparent" : SUN} strokeWidth={3} /><circle cx={sx(k)} cy={y} r={9} fill={SUN} stroke={INK} strokeWidth={3} />
            <rect x={fx - flagW / 2} y={3} width={flagW} height={27} rx={9} fill={INK} /><text x={fx} y={17} textAnchor="middle" dominantBaseline="central" fontSize={17} fontWeight={700} fill="#fff" style={FONT}>{minus(k)}</text>
          </g>
        </svg>
      )}
      {review ? null : (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {cur.map((v, i) => (
            <div key={i} className="flex items-center gap-1.5" role="group" aria-label={two ? "ab"[i] : name}>
              <Notch onStep={() => set(cur.map((q, j) => (j === i ? clamp(q - 1, b.min, b.max) : q)))} label={`${two ? "ab"[i] : name} −`}>−</Notch>
              <span className="min-w-16 text-center font-mono font-bold tabular-nums">{two ? "ab"[i] : name} = {minus(v)}</span>
              <Notch onStep={() => set(cur.map((q, j) => (j === i ? clamp(q + 1, b.min, b.max) : q)))} label={`${two ? "ab"[i] : name} +`}>+</Notch>
            </div>
          ))}
        </div>
      )}
      {b.live || review ? <Try board={b} xs={show ?? cur} /> : <p className="text-center text-sm text-encre-3">{t.doTheSum}</p>}
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={t.yourVerdict}>
        {verdict(value === "vrai", "vrai", t.alwaysTrue, () => onChange("vrai"), want ? want.truth : null)}
        {verdict(!!chosen, "faux", <>{t.falseFor} <span className="font-mono whitespace-nowrap">{say(show ?? cur)}</span></>, () => onChange(cur.join(";")), want ? !want.truth : null)}
      </div>
    </fieldset>
  );
}
