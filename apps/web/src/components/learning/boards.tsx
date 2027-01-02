"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Board, BoardSolution } from "@p2/pedagogy";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import {
  Burst, CLAY, DEAD, FONT, GridStage, HandleBar, INK, LEAF, LINE, Legend, Lens, MUTE, Notch, Pad, SUN, boardFrame, clamp, ease, frac, frameTone, isTouch, minus, settle, svgPoint, tick, toolClass, travel, useTween,
  type Handle, type Lang, type Pt,
} from "./board-kit";
import { curvePath } from "./figure";

/**
 * Plateaux de manipulation : l'élève construit sa réponse en déplaçant des
 * pièces. Tout se joue au doigt (glisser ou toucher), à la souris ou au
 * clavier (flèches). Chaque plateau produit exactement la chaîne que le
 * correcteur lit ; il ne connaît la bonne réponse qu'une fois la sienne
 * corrigée, et la dessine alors par-dessus celle de l'élève.
 */
/** Le résultat, à montrer sur le plateau après la correction. */
export type BoardReview = { correct: boolean; solution: BoardSolution };
type Props<B> = { board: B; value: string; onChange: (v: string) => void; disabled: boolean; lang: Lang; review?: BoardReview };
type Curve = Extract<Board, { kind: "curve" }>;
type Interval = Extract<Board, { kind: "interval" }>;
type Angles = Extract<Board, { kind: "angles" }>;
type Bars = Extract<Board, { kind: "bars" }>;
const sol = <K extends BoardSolution["kind"]>(r: BoardReview | undefined, kind: K) => (r?.solution.kind === kind ? (r.solution as Extract<BoardSolution, { kind: K }>) : null);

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

// ───────── courbe à façonner ─────────

const fracText = ([n, d]: readonly [number, number]) => (d === 1 ? minus(n) : `${minus(n)}/${d}`);
/** Fraction simple égale à un nombre lu dans la correction (−0,5 → « −1/2 »). */
const asFrac = (x: number) => { for (let d = 1; d <= 144; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-6) return fracText(frac(Math.round(x * d), d)); return minus(Math.round(x * 100) / 100); };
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

/** Une courbe vue par ce que l'élève règle : [hauteur en 0, pente], ou [sommet x, sommet y, ouverture]. */
const featuresOf = (c: number[]) => (c.length > 2 && Math.abs(c[2]!) > 1e-9 ? [-c[1]! / (2 * c[2]!), c[0]! - (c[1]! * c[1]!) / (4 * c[2]!), c[2]!] : [c[0]!, c[1] ?? 0]);
const coeffsOf = (f: number[]) => (f.length === 3 ? [f[2]! * f[0]! * f[0]! + f[1]!, -2 * f[2]! * f[0]!, f[2]!] : [f[0]!, f[1]!]);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function CurveBoard({ board: b, value, onChange, disabled, lang, review }: Props<Curve>) {
  const t = useT().answer.board, id = useId(), g = b.grid;
  const hs = parseHandles(value, b.start);
  const [active, setActive] = useState(b.lockFirst ? 1 : 0);
  const put = (i: number, p: Pt) => { const next = [...hs] as [Pt, Pt]; next[i] = p; onChange(next.map((q) => `${q.x};${q.y}`).join("|")); };

  const parabola = b.family === "parabola", label = curveLabel(b.family, hs);
  const problem = hs[0].x === hs[1].x ? t.vertical : parabola && hs[0].y === hs[1].y ? t.flat : null;
  const coeffs = (() => {
    const [p, q] = hs;
    if (p.x === q.x) return null;
    if (!parabola) { const m = (q.y - p.y) / (q.x - p.x); return [p.y - m * p.x, m]; }
    if (q.y === p.y) return null;
    const a = (q.y - p.y) / (q.x - p.x) ** 2; return [a * p.x * p.x + p.y, -2 * a * p.x, a];
  })();
  const handles: Handle[] = hs.map((h, i) => ({ ...h, name: parabola ? [t.vertex, t.point][i]! : b.lockFirst ? t.handle(1) : t.handle(i + 1), locked: b.lockFirst && i === 0, r: parabola && i === 0 ? 10 : 8, fill: i === 0 ? SUN : "#fff" }));

  // Correction : la courbe de l'élève glisse vers la bonne, un réglage après l'autre.
  const want = sol(review, "curve")?.coeffs ?? null, goal = want ? (parabola ? want : want.slice(0, 2)) : null;
  const from = coeffs ? featuresOf(coeffs) : null, to = goal ? featuresOf(goal) : null;
  const [run, setRun] = useState(0);
  const showing = !!review && !review.correct && !!from && !!to && from.length === to.length;
  const first = to ? (parabola ? 2 : 1) : 0; // réglages de la première étape : sommet, ou ordonnée à l'origine
  const move1 = showing && from!.slice(0, first).some((x, i) => Math.abs(x - to![i]!) > 1e-6), move2 = showing && Math.abs(from!.at(-1)! - to!.at(-1)!) > 1e-6;
  const T = useTween(showing ? run + 1 : 0, (move1 ? 1300 : 0) + (move2 ? 1300 : 0) + 1);
  const cut = move1 && move2 ? 0.5 : move1 ? 1 : 0, t1 = ease(cut ? Math.min(1, T / cut) : 1), t2 = ease(cut < 1 ? Math.max(0, (T - cut) / (1 - cut)) : 0);
  // une tangente pivote autour de son point de contact : on garde ce point, seule la pente change
  const between = showing ? (b.lockFirst ? (() => { const m = mix(from![1]!, to![1]!, t2), A = hs[0]; return [A.y - m * A.x, m]; })() : coeffsOf([...from!.slice(0, first).map((x, i) => mix(x, to![i]!, t1)), mix(from!.at(-1)!, to!.at(-1)!, t2)])) : null;
  const caption = !showing || !to ? null : parabola
    ? [move1 ? t.fixVertex(`(${asFrac(to[0]!)}${lang === "en" ? ", " : " ; "}${asFrac(to[1]!)})`) : null, move2 ? t.fixWidth(asFrac(to[2]!)) : null]
    : [move1 && !b.lockFirst ? t.fixIntercept(asFrac(to[0]!)) : null, move2 ? t.fixSlope(asFrac(to[1]!)) : null];
  const hit = (p: Pt) => { const y = coeffs ? coeffs.reduceRight((s, c) => s * p.x + c, 0) : NaN; return Math.abs(y - p.y) < 1e-6; };

  return (
    <fieldset disabled={disabled && !review} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.curveHelp}{parabola ? ` ${t.vertexHelp}` : ""}</legend>
      <GridStage grid={g} handles={handles} active={active} onActive={setActive} onMove={put} disabled={disabled} lang={lang} name="courbe" correct={review?.correct} describedBy={`${id}-eq`} lockedName={t.locked}
        over={review ? (sx, sy) => (
          <>
            {between ? <path d={curvePath(between, g, sx, sy)} fill="none" stroke={LEAF} strokeWidth={4.5} strokeLinecap="round" data-bonne /> : null}
            {between && T === 1 && parabola && to ? <circle cx={sx(to[0]!)} cy={sy(to[1]!)} r={6} fill={LEAF} stroke="#fff" strokeWidth={2.5} /> : null}
            {review.correct ? hs.map((h, i) => <Burst key={i} x={sx(h.x)} y={sy(h.y)} r={26} delay={i * 120} />) : null}
          </>
        ) : undefined}>
        {(sx, sy) => (
          <>
            {b.backdrop.map((poly, i) => <path key={i} d={curvePath(poly, g, sx, sy)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.85} />)}
            {coeffs ? <path d={curvePath(coeffs, g, sx, sy)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={review?.correct ? 4.5 : 3.5} strokeLinecap="round" strokeLinejoin="round" {...(showing ? { strokeDasharray: "2 8", opacity: 0.9 } : {})} /> : null}
            {b.targets.map((p, i) => { const on = hit(p), c = on ? LEAF : review ? CLAY : INK; return <g key={`t${i}`} aria-label={t.target}><circle cx={sx(p.x)} cy={sy(p.y)} r={11} fill={on ? "rgb(34 135 77 / 0.18)" : "none"} stroke={c} strokeWidth={3} strokeDasharray={on ? undefined : "4 3"} /><circle cx={sx(p.x)} cy={sy(p.y)} r={3} fill={c} /></g>; })}
            {b.marks.map((m) => <g key={m.label}><circle cx={sx(m.x)} cy={sy(m.y)} r={5} fill={INK} /><text x={sx(m.x) + 9} y={sy(m.y) - 9} fontSize={14} fontWeight={700} fill={INK} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={FONT}>{m.label}</text></g>)}
          </>
        )}
      </GridStage>
      {review ? (
        <div className="space-y-2 text-center">
          {showing ? (
            <>
              <Legend items={[{ color: CLAY, label: t.yours, dash: true }, { color: LEAF, label: t.right }]} />
              <ol className="mx-auto w-fit space-y-0.5 text-left text-[0.950rem]">{caption!.map((c, i) => (c ? <li key={i} className={cn("transition-opacity duration-300", i === 1 && move1 && T < cut && "opacity-30")}>{c}</li> : null))}</ol>
            </>
          ) : null}
          {showing ? <button type="button" onClick={() => setRun((n) => n + 1)} className={toolClass()} data-revoir>{t.replay}</button> : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <HandleBar handles={handles} active={active} onActive={setActive} disabled={disabled} lang={lang} label={t.pieces} />
          <Pad label={t.move} disabled={disabled} onMove={(dx, dy) => { const h = hs[active]!; const p = { x: clamp(h.x + dx, g.xmin, g.xmax), y: clamp(h.y + dy, g.ymin, g.ymax) }; if (!disabled && !handles[active]!.locked && (p.x !== h.x || p.y !== h.y)) put(active, p); }} />
        </div>
      )}
      <p id={`${id}-eq`} aria-live="polite" className={cn("min-h-6 text-center text-sm", problem ? "text-laterite-700" : "text-encre-3")}>
        {problem ?? (b.readout && label && !review ? <>{t.equation} <span className="font-mono font-semibold text-encre">{label}</span></> : null)}
      </p>
    </fieldset>
  );
}

// ───────── droite graduée ─────────

type Seg = { lo: number | null; hi: number | null; loC: boolean; hiC: boolean };
type End = "lo" | "hi";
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

function IntervalBoard({ board: b, value, onChange, disabled, lang, review }: Props<Interval>) {
  const t = useT().answer.board;
  const { min, max, ticks } = b.axis, WW = 340, H = review && !review.correct ? 186 : 138, left = 30, right = WW - 30, y0 = 76;
  const N = (max - min) * ticks, notch = (right - left) / N, kMin = min * ticks, kMax = max * ticks, sx = (k: number) => left + (k - kMin) * notch;
  const parsed = parseSegs(value, ticks), segs = parsed === "empty" ? [] : parsed;
  const [sel, setSel] = useState<{ seg: number; end: End }>({ seg: 0, end: "lo" });
  const drag = useRef<{ seg: number; end: End; x0: number; from: number; at: number; px: number; moved: boolean; toggle: boolean } | null>(null);
  const emit = (next: Seg[] | "empty") => onChange(serial(next, ticks));
  const update = (seg: number, end: End, f: (s: Seg) => Seg, base = segs) => {
    const next = base.map((s, i) => (i === seg ? f({ ...s }) : s)), s = next[seg]!;
    if (s.lo !== null && s.hi !== null && s.lo > s.hi) { if (end === "lo") s.lo = s.hi; else s.hi = s.lo; }
    emit(next);
  };
  /** Cran k d'une borne ; un cran de trop au bout de la droite l'envoie à l'infini, de son côté seulement. */
  const place = (seg: number, end: End, k: number) => update(seg, end, (s) => { s[end] = k < kMin ? (end === "lo" ? null : kMin) : k > kMax ? (end === "hi" ? null : kMax) : k; if (s[end] === null) { if (end === "lo") s.loC = false; else s.hiC = false; } return s; });
  const toggle = (seg: number, end: End) => update(seg, end, (s) => { if (s[end] !== null) { if (end === "lo") s.loC = !s.loC; else s.hiC = !s.hiC; } return s; });
  const fresh = (c: number): Seg => (segs.length ? { lo: clamp(c, kMin, kMax), hi: null, loC: true, hiC: false } : { lo: clamp(c - 2 * ticks, kMin, kMax), hi: clamp(c + 2 * ticks, kMin, kMax), loC: true, hiC: true });
  const add = () => { emit([...segs, fresh(Math.round(((min + max) / 2) * ticks) + (segs.length ? 2 * ticks : 0))]); setSel({ seg: segs.length, end: "lo" }); };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled || parsed === "empty") return;
    const { px, py, scale } = svgPoint(e, WW, H), k = clamp(Math.round(kMin + (px - left) / notch), kMin, kMax);
    if (!segs.length) { emit([fresh(k)]); setSel({ seg: 0, end: "lo" }); return; }
    let best: { seg: number; end: End; d: number } | null = null;
    segs.forEach((s, i) => (["lo", "hi"] as const).forEach((end) => {
      const at = s[end], x = at === null ? (end === "lo" ? left - 18 : right + 18) : sx(at);
      // deux bornes au même endroit : on prend celle qui peut s'ouvrir du côté touché
      const d = Math.abs(x - px) + Math.abs(py - y0) * 0.15 - (sel.seg === i && sel.end === end ? 2 : 0) + (end === "lo" ? Math.max(0, px - x) : Math.max(0, x - px)) * 0.02;
      if (!best || d < best.d) best = { seg: i, end, d };
    }));
    const near = best as { seg: number; end: End; d: number } | null;
    const grab = near && near.d < Math.max(24, 26 / scale) ? near : null, cur = grab ?? { ...sel, seg: Math.min(sel.seg, segs.length - 1) };
    const was = segs[cur.seg]![cur.end], from = grab ? was ?? (cur.end === "lo" ? kMin - 1 : kMax + 1) : k;
    if (!grab) { place(cur.seg, cur.end, k); tick(); } // toucher la droite y amène la borne choisie
    setSel({ seg: cur.seg, end: cur.end });
    drag.current = { seg: cur.seg, end: cur.end, x0: e.clientX, from, at: from, px: notch * scale, moved: false, toggle: !!grab };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) < DEAD) return;
    d.moved = true;
    const k = clamp(settle(d.from + travel(dx, d.px), d.at), kMin - 1, kMax + 1);
    if (k === d.at) return;
    d.at = k; place(d.seg, d.end, k); tick();
  };
  const up = () => { const d = drag.current; drag.current = null; if (d && !d.moved && d.toggle) toggle(d.seg, d.end); };
  const cur = segs[sel.seg];
  const nudge = (dir: number) => { if (!cur) return; const k = cur[sel.end]; place(sel.seg, sel.end, k === null ? (sel.end === "lo" ? kMin : kMax) : k + dir); };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); nudge(e.key === "ArrowLeft" ? -1 : 1); }
    else if ((e.key === " " || e.key === "Enter") && cur) { e.preventDefault(); toggle(sel.seg, sel.end); }
  };
  const en = lang === "en";
  /** Crochet (ou parenthèse en anglais) dessiné à la borne. */
  const bracket = (x: number, y: number, end: End, closed: boolean, c: string) => {
    const dir = (end === "lo") === closed ? 1 : -1;
    if (en && !closed) return <path d={`M${x + 7 * (end === "lo" ? 1 : -1)} ${y - 15}q${-12 * (end === "lo" ? 1 : -1)} 15 0 30`} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />;
    return <path d={`M${x + 8 * dir} ${y - 15}H${x}V${y + 15}H${x + 8 * dir}`} fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />;
  };
  const labels: number[] = []; for (let k = min; k <= max; k += max - min > 14 ? 2 : 1) labels.push(k);
  const ruler = (y: number) => (
    <>
      <path d={`M${left - 26} ${y}H${right + 26}m-7 -5 7 5 -7 5M${left - 26} ${y}m7 -5 -7 5 7 5`} stroke={MUTE} strokeWidth={2} fill="none" />
      {Array.from({ length: N + 1 }, (_, i) => { const k = kMin + i, major = k % ticks === 0; return <line key={i} x1={sx(k)} x2={sx(k)} y1={y - (major ? 9 : 5)} y2={y + (major ? 9 : 5)} stroke={major ? MUTE : "var(--color-encre-3)"} strokeWidth={major ? 1.8 : 0.9} opacity={major ? 1 : 0.55} />; })}
      {labels.map((k) => <text key={k} x={sx(k * ticks)} y={y + 30} textAnchor="middle" fontSize={11.5} fill={MUTE} style={FONT}>{minus(k)}</text>)}
    </>
  );
  const pieces = (xs: Seg[], y: number, tone: (seg: number, end: End) => string, fill: (i: number) => string) => xs.map((s, i) => {
    const a = s.lo === null ? left - 20 : sx(s.lo), z = s.hi === null ? right + 20 : sx(s.hi);
    return (
      <g key={i}>
        <rect x={a} y={y - 6} width={Math.max(0, z - a)} height={12} rx={3} fill={fill(i)} opacity={0.6} />
        {s.lo === null ? <circle cx={a} cy={y} r={6} fill={tone(i, "lo")} /> : bracket(a, y, "lo", s.loC, tone(i, "lo"))}
        {s.hi === null ? <circle cx={z} cy={y} r={6} fill={tone(i, "hi")} /> : bracket(z, y, "hi", s.hiC, tone(i, "hi"))}
      </g>
    );
  });
  const mine = () => pieces(segs, y0, (i, end) => (sel.seg === i && sel.end === end && !disabled ? "var(--color-soleil-500)" : INK), (i) => (review ? (review.correct ? LEAF : CLAY) : i ? LEAF : CLAY));
  const selX = cur ? (cur[sel.end] === null ? (sel.end === "lo" ? left - 20 : right + 20) : sx(cur[sel.end]!)) : 0;
  const flag = cur ? (cur[sel.end] === null ? (sel.end === "lo" ? "−∞" : en ? "∞" : "+∞") : minus(ratText(cur[sel.end]!, ticks))) : "", fw = Math.max(34, flag.length * 9.5 + 16), fx = clamp(selX, fw / 2 + 4, WW - fw / 2 - 4);
  const want = sol(review, "interval"), wantSegs = want ? parseSegs(want.value, ticks) : null, y1 = y0 + 62;
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.intervalHelp}</legend>
      <svg viewBox={`0 0 ${WW} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} onKeyDown={key}
        tabIndex={disabled || !segs.length ? -1 : 0} role="group" aria-label={`${t.piece(sel.seg + 1)}, ${sel.end === "lo" ? t.lower : t.upper}`} data-jeu="droite"
        className={cn(boardFrame, frameTone(review?.correct), "outline-none focus-visible:border-soleil-400")}>
        <text x={left - 18} y={y0 - 24} fontSize={13} fill={MUTE} textAnchor="middle">−∞</text><text x={right + 18} y={y0 - 24} fontSize={13} fill={MUTE} textAnchor="middle">{en ? "∞" : "+∞"}</text>
        {ruler(y0)}{mine()}
        {cur && !disabled ? (
          <g pointerEvents="none">
            <path d={`M${selX} ${y0 - 18}L${clamp(selX, fx - fw / 2 + 8, fx + fw / 2 - 8)} ${y0 - 36}`} stroke={INK} strokeWidth={2} />
            <rect x={fx - fw / 2} y={y0 - 62} width={fw} height={27} rx={9} fill={INK} /><text x={fx} y={y0 - 48} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={700} fill="#fff" style={FONT}>{flag}</text>
          </g>
        ) : null}
        {wantSegs && !review!.correct ? (
          wantSegs === "empty" ? <text x={WW / 2} y={y1 + 12} textAnchor="middle" fontSize={16} fontWeight={700} fill={LEAF} style={FONT}>∅</text>
            : <g className="animate-pose" data-bonne><path d={`M${left - 26} ${y1}H${right + 26}`} stroke={LINE} strokeWidth={2} />{pieces(wantSegs, y1, () => "var(--color-kola-700)", () => LEAF)}{wantSegs.flatMap((s) => [s.lo, s.hi]).filter((k): k is number => k !== null).map((k, i) => <g key={i}><path d={`M${sx(k)} ${y0 + 34}V${y1 - 16}`} stroke={LEAF} strokeWidth={1.5} strokeDasharray="3 3" /><text x={sx(k)} y={y1 + 31} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--color-kola-700)" style={FONT}>{minus(ratText(k, ticks))}</text></g>)}</g>
        ) : null}
        {review?.correct ? segs.flatMap((s) => [s.lo, s.hi]).filter((k): k is number => k !== null).map((k, i) => <Burst key={i} x={sx(k)} y={y0} r={28} delay={i * 120} />) : null}
      </svg>
      {review ? (review.correct ? null : <Legend items={[{ color: CLAY, label: t.yours }, { color: LEAF, label: t.right }]} />) : (
        <>
          {segs.length && cur ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="flex gap-1" role="radiogroup" aria-label={t.pieces}>
                {segs.flatMap((_, i) => (["lo", "hi"] as const).map((end) => (
                  <button key={`${i}${end}`} type="button" role="radio" aria-checked={sel.seg === i && sel.end === end} onClick={() => setSel({ seg: i, end })} className={cn(toolClass(sel.seg === i && sel.end === end), "px-2.5 text-xs")}>
                    {segs.length > 1 ? `${i + 1} · ` : ""}{end === "lo" ? t.lower : t.upper}
                  </button>
                )))}
              </div>
              <Notch onStep={() => nudge(-1)} label={t.move("left")}>←</Notch>
              <Notch onStep={() => nudge(1)} label={t.move("right")}>→</Notch>
              {cur[sel.end] !== null ? <button type="button" onClick={() => toggle(sel.seg, sel.end)} className={toolClass()}>{(sel.end === "lo" ? cur.loC : cur.hiC) ? t.exclude : t.include}</button> : null}
              <button type="button" onClick={() => place(sel.seg, sel.end, cur[sel.end] === null ? (sel.end === "lo" ? kMin : kMax) : sel.end === "lo" ? kMin - 1 : kMax + 1)} className={toolClass()}>{cur[sel.end] === null ? t.fromInfinity : t.toInfinity}</button>
            </div>
          ) : null}
          <div className="flex flex-wrap justify-center gap-2">
            {segs.length < 2 && parsed !== "empty" ? <button type="button" onClick={add} className="h-11 rounded-xl border-2 border-ndop-300 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800">{t.addPiece}</button> : null}
            {segs.length ? <button type="button" onClick={() => { emit(segs.filter((_, i) => i !== sel.seg)); setSel({ seg: 0, end: "lo" }); }} className={toolClass()}>{t.removePiece}</button> : null}
            <button type="button" aria-pressed={parsed === "empty"} onClick={() => emit(parsed === "empty" ? [] : "empty")} className={toolClass(parsed === "empty")}>{t.emptySet}</button>
          </div>
        </>
      )}
      <p aria-live="polite" className="min-h-6 text-center text-sm text-encre-3">
        {parsed === "empty" || segs.length ? <>{t.yourSet} <span className="font-mono font-semibold text-encre">{showSet(parsed, ticks, lang)}</span></> : t.nothingYet}
      </p>
    </fieldset>
  );
}

// ───────── cercle trigonométrique ─────────

function AnglesBoard({ board: b, value, onChange, disabled, review }: Props<Angles>) {
  const t = useT().answer.board;
  const S = 320, C = S / 2, R = 122, n = 360 / b.step;
  const chosen = value ? value.split(",").map(Number) : [];
  const [cursor, setCursor] = useState(chosen[0] ?? 0);
  const drag = useRef<number | null>(null);
  const [lens, setLens] = useState(false);
  const pos = (deg: number, r = R) => ({ x: C + r * Math.cos((deg * Math.PI) / 180), y: C - r * Math.sin((deg * Math.PI) / 180) });
  const wrap = (d: number) => ((d % 360) + 360) % 360;
  const angle = (e: PointerEvent<SVGSVGElement>) => { const { px, py } = svgPoint(e, S, S); return { a: (Math.atan2(C - py, px - C) * 180) / Math.PI, far: Math.hypot(px - C, py - C) }; };
  const emit = (xs: number[]) => onChange([...new Set(xs)].sort((x, y) => x - y).join(","));
  const toggle = (deg: number) => emit(chosen.includes(deg) ? chosen.filter((x) => x !== deg) : [...chosen, deg]);
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { a, far } = angle(e);
    if (far < R * 0.4) return; // le centre ne désigne aucun angle
    const d = wrap(Math.round(a / b.step) * b.step);
    setCursor(d); drag.current = d; setLens(isTouch(e)); tick();
    if (!b.many) emit([d]);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const { a, far } = angle(e); if (far < R * 0.3) return;
    // l'écart au cran tenu, en crans, avec la même retenue que sur les autres plateaux
    const off = (((a - drag.current) % 360) + 540) % 360 - 180, k = settle(off / b.step, 0);
    if (!k) return;
    const d = wrap(drag.current + k * b.step); drag.current = d; setCursor(d); tick(); if (!b.many) emit([d]);
  };
  // plusieurs points : on vise en glissant, le point se pose (ou s'enlève) quand le doigt se lève
  const up = () => { const d = drag.current; drag.current = null; setLens(false); if (d !== null && b.many) toggle(d); };
  const turn = (k: number) => { const d = wrap(cursor + k * b.step); setCursor(d); if (!b.many) emit([d]); };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); turn(1); }
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); turn(-1); }
    else if ((e.key === " " || e.key === "Enter") && b.many) { e.preventDefault(); toggle(cursor); }
  };
  const show = b.many ? (disabled ? undefined : cursor) : chosen[0], P = show === undefined ? null : pos(show);
  const marks = [Math.SQRT1_2, Math.sqrt(3) / 2, 0.5];
  const want = sol(review, "angles")?.at ?? null, missed = want && !review!.correct ? want.filter((d) => !chosen.includes(d)) : [];
  const scene = (live: boolean) => (
    <>
      <circle cx={C} cy={C} r={C - 4} fill="var(--color-ndop-50)" />
      <path d={`M${C - R - 22} ${C}H${C + R + 22}M${C} ${C + R + 22}V${C - R - 22}`} stroke={MUTE} strokeWidth={1.6} />
      {marks.flatMap((m) => [m, -m]).map((m) => <g key={m}><line x1={C + R * m} x2={C + R * m} y1={C - 4} y2={C + 4} stroke={MUTE} /><line y1={C - R * m} y2={C - R * m} x1={C - 4} x2={C + 4} stroke={MUTE} /></g>)}
      <text x={C + R + 12} y={C - 9} fontSize={12} fill={MUTE}>1</text><text x={C + 7} y={C - R - 11} fontSize={12} fill={MUTE}>1</text>
      <circle cx={C} cy={C} r={R} fill="none" stroke={INK} strokeWidth={3} />
      {Array.from({ length: n }, (_, i) => { const d = i * b.step, big = d % 90 === 0, mid = d % 45 === 0 || d % 30 === 0, p = pos(d, R - (big ? 9 : mid ? 7 : 5)), q = pos(d, R + (big ? 9 : mid ? 7 : 5)); return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={INK} strokeWidth={big ? 3 : 2} strokeLinecap="round" />; })}
      {P ? <path d={`M${P.x} ${P.y}V${C}M${P.x} ${P.y}H${C}`} stroke={CLAY} strokeWidth={2} strokeDasharray="5 4" /> : null}
      {P && !b.many ? <path d={`M${C} ${C}L${P.x} ${P.y}`} stroke={CLAY} strokeWidth={2.5} /> : null}
      {b.many && !disabled ? <circle cx={pos(cursor).x} cy={pos(cursor).y} r={live ? 14 : 7} fill={live ? "rgb(249 201 55 / 0.28)" : "none"} stroke={live ? SUN : "var(--color-soleil-500)"} strokeWidth={live ? 3 : 2} /> : null}
      {chosen.map((d) => { const p = pos(d), ok = want ? want.includes(d) : null; return <circle key={d} cx={p.x} cy={p.y} r={live ? 9.5 : 6} fill={!live ? "none" : ok === null ? SUN : ok ? LEAF : CLAY} stroke={INK} strokeWidth={live ? 3 : 2} />; })}
      <circle cx={C} cy={C} r={3} fill={INK} />
    </>
  );
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{b.many ? t.anglesHelpMany : t.anglesHelpOne}</legend>
      <svg viewBox={`0 0 ${S} ${S}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setLens(false); }} onKeyDown={key}
        tabIndex={disabled ? -1 : 0} role="group" aria-label={b.many ? t.placed(chosen.length) : t.anglesHelpOne} data-jeu="cercle"
        className="mx-auto block w-full max-w-sm touch-none select-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ndop-500">
        {scene(true)}
        {missed.map((d) => { const p = pos(d), v = pos(d, R - 27); return <g key={d} className="animate-pose" data-bonne><circle cx={p.x} cy={p.y} r={12} fill="#fff" stroke={LEAF} strokeWidth={4.5} strokeDasharray="6 4" /><circle cx={p.x} cy={p.y} r={3.5} fill={LEAF} /><text x={v.x} y={v.y} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700} fill="var(--color-kola-700)" stroke="var(--color-ndop-50)" strokeWidth={5} paintOrder="stroke" style={FONT}>{d}°</text></g>; })}
        {review?.correct ? chosen.map((d, i) => <Burst key={d} {...pos(d)} r={25} delay={i * 120} />) : null}
        {lens && P ? <Lens x={P.x} y={P.y} w={S} size={96} left={P.x > C} top={P.y < C ? S - 104 : 6}>{scene(false)}</Lens> : null}
      </svg>
      {review ? (review.correct || !missed.length ? null : <Legend items={[{ color: CLAY, label: t.yours }, { color: LEAF, label: t.right }]} />) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Notch onStep={() => turn(-1)} label={t.rotate("minus")}><Icon name="retourner" size={20} className="mx-auto -scale-x-100" /></Notch>
          {b.many ? <button type="button" onClick={() => toggle(cursor)} className="h-11 rounded-xl border-2 border-ndop-300 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800">{t.toggle}</button> : null}
          <Notch onStep={() => turn(1)} label={t.rotate("plus")}><Icon name="retourner" size={20} className="mx-auto" /></Notch>
          {b.many && chosen.length ? <button type="button" onClick={() => onChange("")} className={toolClass()}>{t.clear}</button> : null}
        </div>
      )}
      {b.many ? <p aria-live="polite" className="text-center text-sm text-encre-3">{t.placed(chosen.length)}</p> : null}
    </fieldset>
  );
}

// ───────── barres ─────────

function BarsBoard({ board: b, value, onChange, disabled, review }: Props<Bars>) {
  const t = useT().answer.board, id = useId();
  const vals = (() => { const xs = value.split(",").map(Number); return xs.length === b.fixed.length && xs.every(Number.isFinite) ? xs : b.fixed.map((v) => v ?? clamp(0, b.min, b.max)); })();
  const n = vals.length, WW = 340, H = 250, left = 38, right = WW - 10, top = 24, bottom = H - 34;
  const sy = (v: number) => bottom - ((v - b.min) / (b.max - b.min)) * (bottom - top), slot = (right - left) / n, bw = Math.min(38, slot * 0.66), notch = ((bottom - top) * b.step) / (b.max - b.min);
  const cx = (i: number) => left + slot * (i + 0.5);
  const drag = useRef<{ i: number; y0: number; from: number; at: number; px: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const kOf = (v: number) => Math.round((v - b.min) / b.step), last = kOf(b.max);
  const set = (i: number, v: number) => {
    if (disabled || b.fixed[i] !== null) return;
    const s = clamp(b.min + Math.round((v - b.min) / b.step) * b.step, b.min, b.max);
    if (s !== vals[i]) onChange(vals.map((x, j) => (j === i ? s : x)).join(","));
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const { px, py, scale } = svgPoint(e, WW, H), i = Math.floor((px - left) / slot);
    if (i < 0 || i >= n || b.fixed[i] !== null) return;
    // près du haut de la barre : on la tire sans qu'elle saute ; ailleurs dans la colonne : elle vient au doigt
    const at = Math.abs(py - sy(vals[i]!)) < 26 ? kOf(vals[i]!) : clamp(Math.round((bottom - py) / notch), 0, last);
    if (at !== kOf(vals[i]!)) { set(i, b.min + at * b.step); tick(); }
    drag.current = { i, y0: e.clientY, from: at, at, px: notch * scale, moved: false }; setHeld(i); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return;
    const dy = d.y0 - e.clientY;
    if (!d.moved && Math.abs(dy) < DEAD) return;
    d.moved = true;
    const k = clamp(settle(d.from + travel(dy, d.px), d.at), 0, last);
    if (k === d.at) return;
    d.at = k; set(d.i, b.min + k * b.step); tick();
  };
  const up = () => { drag.current = null; setHeld(null); };
  const span = b.max - b.min, gridStep = [1, 2, 5, 10, 20, 25, 50].map((k) => k * b.step).find((k) => span / k <= 8) ?? span;
  const lines: number[] = []; for (let v = Math.ceil(b.min / gridStep) * gridStep; v <= b.max; v += gridStep) lines.push(v);
  const want = sol(review, "bars")?.values ?? null, wrong = want ? vals.map((v, i) => b.fixed[i] === null && v !== want[i]) : [];
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.barsHelp}</legend>
      <svg viewBox={`0 0 ${WW} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-jeu="barres" className={cn(boardFrame, frameTone(review?.correct))}>
        <defs><pattern id={`${id}d`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--color-ndop-100)" /><line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ndop-300)" strokeWidth="2.500" /></pattern></defs>
        {lines.map((v) => <g key={v}><line x1={left} x2={right} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? MUTE : LINE} strokeWidth={v === 0 ? 1.6 : 1} /><text x={left - 6} y={sy(v) + 4} textAnchor="end" fontSize={11} fill={MUTE} style={FONT}>{minus(v)}</text></g>)}
        {held !== null ? <line x1={left} x2={right} y1={sy(vals[held]!)} y2={sy(vals[held]!)} stroke={INK} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.6} /> : null}
        {vals.map((v, i) => {
          const fixed = b.fixed[i] !== null, base = sy(clamp(0, b.min, b.max)), y = sy(v), bad = !!wrong[i], big = held === i;
          const fill = fixed ? `url(#${id}d)` : want ? (bad ? "var(--color-laterite-300)" : LEAF) : v < 0 ? LEAF : CLAY;
          const vy = big ? Math.max(16, y - 40) : bad ? base - 7 : v < 0 ? Math.max(y, base) + 16 : Math.max(12, Math.min(y, base) - 11);
          return (
            <g key={i} role="slider" tabIndex={disabled || fixed ? -1 : 0} aria-label={`${t.bar(b.labels[i]!)}${fixed ? `, ${t.given}` : ""}`} aria-valuemin={b.min} aria-valuemax={b.max} aria-valuenow={v} aria-readonly={fixed || undefined}
              onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); set(i, v + (e.key === "ArrowUp" ? b.step : -b.step)); } }} className="outline-none [&:focus-visible>rect:first-child]:stroke-soleil-400">
              <rect x={cx(i) - bw / 2} y={Math.min(y, base)} width={bw} height={Math.max(2, Math.abs(base - y))} rx={4} fill={fill} stroke={fixed ? "var(--color-ndop-300)" : INK} strokeWidth={2} />
              {!fixed && !want ? <rect x={cx(i) - bw / 2 - 3} y={y - 6} width={bw + 6} height={12} rx={6} fill={SUN} stroke={INK} strokeWidth={2} /> : null}
              {big ? <rect x={cx(i) - 25} y={vy - 14} width={50} height={28} rx={9} fill={INK} /> : null}
              <text x={cx(i)} y={vy + (big ? 1 : 0)} dominantBaseline={big ? "central" : undefined} textAnchor="middle" fontSize={big ? 17 : 13} fontWeight={700} fill={big ? "#fff" : bad ? "var(--color-laterite-700)" : INK} stroke={big ? undefined : "#fff"} strokeWidth={big ? 0 : 3} paintOrder="stroke" style={FONT}>{minus(v)}</text>
              <text x={cx(i)} y={H - 12} textAnchor="middle" fontSize={12} fill={MUTE} style={FONT}>{b.labels[i]}</text>
              {bad ? <g className="animate-pose" data-bonne><path d={`M${cx(i) - bw / 2 - 4} ${sy(want![i]!)}h${bw + 8}`} stroke={LEAF} strokeWidth={5} strokeLinecap="round" /><text x={cx(i)} y={sy(want![i]!) - 9} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--color-kola-700)" stroke="#fff" strokeWidth={4} paintOrder="stroke" style={FONT}>{minus(want![i]!)}</text></g> : null}
              {review?.correct && !fixed ? <Burst x={cx(i)} y={y} r={24} delay={i * 80} /> : null}
            </g>
          );
        })}
      </svg>
      {review ? (review.correct ? null : <Legend items={[{ color: "var(--color-laterite-300)", label: t.yours }, { color: LEAF, label: t.right }]} />) : (
        <div className="flex flex-wrap justify-center gap-1.5">
          {vals.map((v, i) => (b.fixed[i] !== null ? null : (
            <div key={i} className="flex items-center gap-1 rounded-xl bg-craie px-1.5 py-1" role="group" aria-label={t.bar(b.labels[i]!)}>
              <Notch onStep={() => set(i, v - b.step)} label={`${t.bar(b.labels[i]!)} −`} className="size-10">−</Notch>
              <span className="min-w-9 text-center text-xs font-semibold text-encre-2">{b.labels[i]}</span>
              <Notch onStep={() => set(i, v + b.step)} label={`${t.bar(b.labels[i]!)} +`} className="size-10">+</Notch>
            </div>
          )))}
        </div>
      )}
    </fieldset>
  );
}
