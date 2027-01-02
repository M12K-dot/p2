"use client";

import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { ARROWS, Board, CLAY, INK, LINE, MUTE, Pic, SUN, Stepper, T, arrowPath, btn, clamp, focusable, minus, nf, tone, useDrag, wantOf, frame, GoodArrow, LEAF, Twins, type LabProps } from "./parts";

const SQ = 20;
const ints = (v: string, sep: string) => v.split(sep).map(Number);
/** Flèches du clavier → déplacement d'un cran. */
const onArrow = (f: (dx: number, dy: number) => void) => (e: KeyboardEvent) => { const a = ARROWS[e.key]; if (a) { e.preventDefault(); f(a[0], a[1]); } };
const Grid = ({ cols, rows, sq = SQ }: { cols: number; rows: number; sq?: number }) => <path d={`${Array.from({ length: cols + 1 }, (_, i) => `M${i * sq} 0V${rows * sq}`).join("")}${Array.from({ length: rows + 1 }, (_, i) => `M0 ${i * sq}H${cols * sq}`).join("")}`} stroke={LINE} strokeWidth={1} />;
const Pad = ({ onMove, disabled }: { onMove: (dx: number, dy: number) => void; disabled: boolean }) => {
  const t = useT().answer.board;
  return <div className="flex flex-wrap justify-center gap-1.5">{([["left", "←", -1, 0], ["down", "↓", 0, -1], ["up", "↑", 0, 1], ["right", "→", 1, 0]] as const).map(([n, s, x, y]) => <button key={n} type="button" className={btn} disabled={disabled} aria-label={t.move(n)} onClick={() => onMove(x, y)}>{s}</button>)}</div>;
};

/** Nom écrit en vert sur la bonne construction. */
const Tag = ({ x, y, children }: { x: number; y: number; children: string }) => <text x={x} y={y} fontSize={13} fontWeight={700} textAnchor="middle" fill={LEAF} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={{ fontFamily: "var(--font-sans)" }}>{children}</text>;

// ───────── vecteurs ─────────

export function VectBoard({ board: b, value, onChange, disabled, review }: LabProps<"vect">) {
  const want = wantOf(review)?.split(";").map((p) => ints(p, ","));
  /** Flèche fausse : la bonne se dessine en vert, la sienne passe en pointillé. */
  const fix = (j: number) => { const w = want?.[j], [x, y] = of(j); return w && (w[0] !== x || w[1] !== y) ? ([w[0]!, w[1]!] as const) : null; };
  const t = useT().answer.labo, W = b.cols * SQ, H = b.rows * SQ, free = b.arrows.map((a, i) => ({ a, i })).filter((x) => !x.a.fixed), v = value.split(";").map((p) => ints(p, ",")), of = (j: number) => [v[j]?.[0] || 0, v[j]?.[1] || 0] as const;
  const [sel, setSel] = useState(0);
  const set = (j: number, dx: number, dy: number) => {
    const a = free[j]!.a, x = clamp(Math.round(dx), Math.ceil(-a.x), Math.floor(b.cols - a.x)), y = clamp(Math.round(dy), Math.ceil(-a.y), Math.floor(b.rows - a.y)), next = free.map((_, i) => (i === j ? `${x},${y}` : of(i).join(","))).join(";");
    if (next !== value) onChange(next);
  };
  const tip = (j: number) => { const a = free[j]!.a, [dx, dy] = of(j); return { x: (a.x + dx) * SQ, y: H - (a.y + dy) * SQ }; };
  const drag = useDrag<number>(W, H, disabled, (p) => {
    // la pointe la plus proche ; à égalité (deux flèches encore nulles au même point), celle qui est choisie
    const d = free.map((_, j) => Math.hypot(tip(j).x - p.x, tip(j).y - p.y) - (j === sel ? 0.5 : 0)), j = d.indexOf(Math.min(...d)), k = d[j]! < 26 ? j : sel;
    setSel(k); return k;
  }, (j, p) => set(j, p.x / SQ - free[j]!.a.x, (H - p.y) / SQ - free[j]!.a.y));
  return (
    <Board help={t.vectHelp} disabled={disabled} name="fleches" review={review}>
      {free.length > 1 && !review ? (
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.pickArrow}>
          {free.map(({ a, i }, j) => <button key={i} type="button" role="radio" aria-checked={sel === j} onClick={() => setSel(j)} className={cn("min-h-11 rounded-xl border-2 px-3 text-sm font-semibold", sel === j ? "border-ndop-500 bg-ndop-50 text-ndop-800" : "border-trait bg-white text-encre-2")}><span aria-hidden className="mr-2 inline-block h-1 w-5 rounded align-middle" style={{ background: tone(a.tone) }} />{a.label}</button>)}
        </div>
      ) : null}
      <svg viewBox={`0 0 ${W} ${H}`} {...drag} className={cn(frame(review), "touch-none", !disabled && "cursor-crosshair")}>
        <Grid cols={b.cols} rows={b.rows} /><Pic shapes={b.pic} />
        {b.arrows.map((a, i) => {
          const j = free.findIndex((x) => x.i === i), [dx, dy] = a.fixed ? [a.dx, a.dy] : of(j), x1 = a.x * SQ, y1 = H - a.y * SQ, x2 = x1 + dx * SQ, y2 = y1 - dy * SQ, bad = !a.fixed && !!fix(j), c = !a.fixed && review ? (bad ? CLAY : LEAF) : a.tone === "blue" ? "#2e7fb0" : tone(a.tone, CLAY), far = Math.hypot(dx, dy) || 1, zero = !dx && !dy;
          const lx = clamp((x1 + x2) / 2 + (zero ? 0 : (dy / far) * (13 + a.label.length * 3.4)), 26, W - 26), ly = clamp((y1 + y2) / 2 + (zero ? 20 : (dx / far) * 13 + 4), 12, H - 5);
          return (
            <g key={i} {...(a.fixed ? {} : { role: "slider", tabIndex: disabled ? -1 : 0, "aria-label": a.label, "aria-valuenow": dx, "aria-valuetext": t.vector(minus(dx), minus(dy)), onKeyDown: onArrow((x, y) => { setSel(j); set(j, dx + x, dy + y); }), onFocus: () => setSel(j), className: focusable })}>
              <circle cx={x1} cy={y1} r={4.5} fill={c} />
              <path d={arrowPath(x1, y1, x2, y2, 11)} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={bad ? "3 8" : undefined} />
              {!a.fixed && !disabled ? <circle cx={x2} cy={y2} r={11} fill={j === sel ? SUN : "#fff"} fillOpacity={0.55} stroke={c} strokeWidth={2.5} /> : null}
              <text x={lx} y={ly} fontSize={12.5} fontWeight={700} textAnchor="middle" fill={c} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={{ fontFamily: "var(--font-sans)" }}>{a.label}</text>
            </g>
          );
        })}
        {free.map(({ a }, j) => {
          const w = fix(j); if (!w) return null;
          const x1 = a.x * SQ, y1 = H - a.y * SQ, x2 = x1 + w[0] * SQ, y2 = y1 - w[1] * SQ, far = Math.hypot(w[0], w[1]);
          // un vecteur nul se montre par un anneau à l'origine
          if (!far) return <g key={`b${j}`} data-bonne><circle cx={x1} cy={y1} r={13} fill="none" stroke="#fff" strokeWidth={8} /><circle cx={x1} cy={y1} r={13} fill="none" stroke={LEAF} strokeWidth={4} /><Tag x={clamp(x1, 30, W - 30)} y={clamp(y1 + 32, 12, H - 5)}>{`${a.label} = 0`}</Tag></g>;
          // étiquette de l'autre côté de la flèche : elle ne couvre pas celle de l'élève
          const lx = clamp((x1 + x2) / 2 - (w[1] / far) * (13 + a.label.length * 3.4), 26, W - 26), ly = clamp((y1 + y2) / 2 - (w[0] / far) * 13 + 4, 12, H - 5);
          return <g key={`b${j}`}><GoodArrow d={arrowPath(x1, y1, x2, y2, 12)} /><circle cx={x1} cy={y1} r={4.5} fill={LEAF} /><Tag x={lx} y={ly}>{a.label}</Tag></g>;
        })}
      </svg>
      {b.scale ? <p className="text-center text-sm text-encre-3">{b.scale}</p> : null}
      {review ? null : <Pad disabled={disabled} onMove={(x, y) => set(sel, of(sel)[0] + x, of(sel)[1] + y)} />}
    </Board>
  );
}

// ───────── graphique point par point ─────────

const smooth = (p: readonly (readonly [number, number])[]) => p.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const q = (k: number) => p[clamp(k, 0, p.length - 1)]!, a = q(i - 2), z = q(i - 1), e = q(i + 1);
  return `C${(z[0] + (x - a[0]) / 6).toFixed(1)} ${(z[1] + (y - a[1]) / 6).toFixed(1)} ${(x - (e[0] - z[0]) / 6).toFixed(1)} ${(y - (e[1] - z[1]) / 6).toFixed(1)} ${x} ${y}`;
}).join("");

/** Place des abscisses sur l'axe : à l'échelle quand ce sont des nombres assez écartés pour se lire, sinon à intervalles égaux. */
export function spots(labels: readonly string[], width: number): number[] {
  const parts = labels.map((x) => /^([−-]?\d+(?:[.,]\d+)?)(.*)$/.exec(x)), v = parts.map((m) => Number(m?.[1]!.replace("−", "-").replace(",", "."))), last = labels.length - 1;
  const even = labels.map((_, i) => (i / last) * width), real = v.map((x) => ((x - v[0]!) / (v[last]! - v[0]!)) * width);
  return parts.every((m) => m && m[2] === parts[0]![2]) && real.every((x, i) => i === 0 || x - real[i - 1]! >= 24) ? real : even;
}
export function PlotBoard({ board: b, value, onChange, disabled, lang, review }: LabProps<"plot">) {
  const t = useT().answer.labo, W = 340, H = 270, L = 48, R = W - 14, top = 26, bot = H - 44, n = b.xs.length, at = spots(b.xs, R - L - 24), xs = (i: number) => L + 14 + at[i]!, y = (k: number) => bot - (k / b.n) * (bot - top);
  const ks = b.fixed.map((f, i) => f ?? clamp(ints(value, ",")[i] || 0, 0, b.n)), first = b.fixed.findIndex((f) => f === null), [sel, setSel] = useState(first);
  const set = (i: number, k: number) => { if (b.fixed[i] !== null) return; const v = ks.map((x, j) => (j === i ? clamp(Math.round(k), 0, b.n) : x)).join(","); if (v !== value) onChange(v); };
  const want = wantOf(review)?.split(",").map(Number), line = (ps: readonly (readonly [number, number])[]) => (b.join === "smooth" ? smooth(ps) : ps.map(([x, z], i) => `${i ? "L" : "M"}${x} ${z}`).join(""));
  const drag = useDrag<number>(W, H, disabled, (p) => { const i = at.reduce((best, x, k) => (Math.abs(x + L + 14 - p.x) < Math.abs(at[best]! + L + 14 - p.x) ? k : best), 0); if (b.fixed[i] !== null || Math.abs(xs(i) - p.x) > 26) return null; setSel(i); return i; }, (i, p) => set(i, ((bot - p.y) / (bot - top)) * b.n));
  const every = [1, 2, 5, 10, 20].find((k) => b.n / k <= 7) ?? b.n, k0 = Array.from({ length: every }, (_, k) => k).find((k) => { const v = (b.ymin + k * b.step) / (every * b.step); return Math.abs(v - Math.round(v)) < 1e-6; }) ?? 0, ticks = Array.from({ length: b.n + 1 }, (_, k) => k).filter((k) => k % every === k0), say = (k: number) => nf(b.ymin + k * b.step, b.digits, lang), whole = ticks.every((k) => Math.abs(b.ymin + k * b.step - Math.round(b.ymin + k * b.step)) < 1e-6), pts = ks.map((k, i) => [xs(i), y(k)] as const);
  return (
    <Board help={t.plotHelp} disabled={disabled} name="graphique" review={review}>
      <svg viewBox={`0 0 ${W} ${H}`} {...drag} className={cn(frame(review), "touch-none")}>
        <path d={Array.from({ length: b.n + 1 }, (_, k) => (b.n <= 30 || k % every === k0 ? `M${L} ${y(k).toFixed(1)}H${R}` : "")).join("")} stroke={LINE} strokeWidth={0.8} />
        {ticks.map((k) => <g key={k}><path d={`M${L - 5} ${y(k)}H${R}`} stroke={LINE} strokeWidth={1.6} /><T x={L - 8} y={y(k) + 4} at="end" size={11}>{nf(b.ymin + k * b.step, whole ? 0 : b.digits, lang)}</T></g>)}
        {b.xs.map((x, i) => <g key={i}><path d={`M${xs(i)} ${bot}V${top}`} stroke={LINE} strokeWidth={sel === i ? 2.4 : 1} /><T x={xs(i)} y={bot + 17} size={11.5}>{minus(x)}</T></g>)}
        <path d={`M${L} ${top - 8}V${bot}H${R + 6}`} fill="none" stroke={INK} strokeWidth={2.2} /><T x={8} y={14} at="start" bold fill={INK}>{b.yTitle}</T><T x={R} y={H - 8} at="end" bold fill={INK}>{b.xTitle}</T>
        <path d={line(pts)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={3} strokeLinejoin="round" strokeDasharray={want ? "3 7" : undefined} strokeLinecap="round" />
        {want ? <path data-bonne d={line(want.map((k, i) => [xs(i), y(k)] as const))} fill="none" stroke={LEAF} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {pts.map(([x, z], i) => (b.fixed[i] !== null ? <circle key={i} cx={x} cy={z} r={6} fill={INK} /> : (
          <g key={i} role="slider" tabIndex={disabled ? -1 : 0} aria-label={`${b.xTitle} ${b.xs[i]}`} aria-valuemin={0} aria-valuemax={b.n} aria-valuenow={ks[i]} aria-valuetext={`${b.yTitle} ${say(ks[i]!)}`} onFocus={() => setSel(i)} onKeyDown={onArrow((dx, dy) => { if (dy) set(i, ks[i]! + dy); })} className={focusable}>
            <circle cx={x} cy={z} r={want ? 6 : sel === i && !disabled ? 11 : 9} fill={want ? "#fff" : SUN} stroke={review ? (review.correct || want?.[i] === ks[i] ? LEAF : CLAY) : INK} strokeWidth={3} />
          </g>
        )))}
        {want?.map((k, i) => (b.fixed[i] === null && k !== ks[i] ? <g key={`b${i}`}><circle cx={xs(i)} cy={y(k)} r={8} fill={LEAF} stroke="#fff" strokeWidth={2.5} /><text x={xs(i)} y={k > ks[i]! ? y(k) - 13 : y(k) + 23} fontSize={12} fontWeight={700} textAnchor="middle" fill={LEAF} stroke="#fff" strokeWidth={4} paintOrder="stroke" style={{ fontFamily: "var(--font-sans)" }}>{say(k)}</text></g> : null))}
      </svg>
      {review ? null : <div className="flex justify-center"><Stepper label={`${b.xTitle} : ${b.xs[sel]}`} text={say(ks[sel]!)} value={ks[sel]} min={ks[sel] === 0} max={ks[sel] === b.n} disabled={disabled} onStep={(d) => set(sel, ks[sel]! + d)}><span className="block text-xs font-medium text-encre-3">{minus(b.xs[sel]!)} →</span>{say(ks[sel]!)}</Stepper></div>}
    </Board>
  );
}

// ───────── rayon, aiguille ou barre à orienter ─────────

export function AngleBoard({ board: b, value, onChange, disabled, review }: LabProps<"angle">) {
  const t = useT().answer.labo, deg = value === "" ? b.start : Number(value), rad = (deg * Math.PI) / 180, set = (d: number) => { const v = ((Math.round(d / b.step) * b.step) % 360 + 360) % 360; if (String(v) !== value) onChange(String(v)); };
  const drag = useDrag<true>(b.w, b.h, disabled, (p) => (Math.hypot(p.x - b.cx, p.y - b.cy) > 6 ? true : null), (_, p) => set((Math.atan2(b.cy - p.y, p.x - b.cx) * 180) / Math.PI));
  const x = b.cx + b.r * Math.cos(rad), y = b.cy - b.r * Math.sin(rad), px = b.r * 0.32 * Math.sin(rad), py = b.r * 0.32 * Math.cos(rad), say = (d: number) => (b.ref === undefined ? `${d}°` : t.fromNormal(Math.min((((d - b.ref) % 360) + 360) % 360, (((b.ref - d) % 360) + 360) % 360))), text = say(deg);
  const w = wantOf(review), good = w === null ? null : Number(w), wr = ((good ?? 0) * Math.PI) / 180, wx = b.cx + b.r * Math.cos(wr), wy = b.cy - b.r * Math.sin(wr), dash = w === null ? undefined : "3 9";
  return (
    <Board help={b.arm === "compass" ? t.compassHelp : t.angleHelp} disabled={disabled} name="angle" review={review} mine={text} right={good === null ? "" : say(good)}>
      <svg viewBox={`0 0 ${b.w} ${b.h}`} {...drag} className={cn(frame(review), "touch-none", !disabled && "cursor-grab")} role="slider" tabIndex={disabled ? -1 : 0} aria-label={b.name || t.angleHelp} aria-valuemin={0} aria-valuemax={359} aria-valuenow={deg} aria-valuetext={text} onKeyDown={onArrow((dx, dy) => set(deg + (dy || -dx) * b.step))}>
        <Pic shapes={b.pic} />
        {b.arm === "compass" ? (
          <g><circle cx={b.cx} cy={b.cy} r={b.r + 6} fill="#fff" stroke={INK} strokeWidth={2.5} /><path d={`M${b.cx + px} ${b.cy + py}L${x} ${y}L${b.cx - px} ${b.cy - py}z`} fill="#d5493b" /><path d={`M${b.cx + px} ${b.cy + py}L${2 * b.cx - x} ${2 * b.cy - y}L${b.cx - px} ${b.cy - py}z`} fill="#9ccbea" stroke={INK} strokeWidth={1} /><circle cx={b.cx} cy={b.cy} r={3} fill={INK} /></g>
        ) : b.arm === "bar" ? <path d={`M${2 * b.cx - x} ${2 * b.cy - y}L${x} ${y}`} stroke={review?.correct ? LEAF : CLAY} strokeWidth={8} strokeLinecap="round" strokeDasharray={w === null ? undefined : "2 13"} /> : <path d={arrowPath(b.cx, b.cy, x, y, 11)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />}
        {good === null ? null : b.arm === "bar" ? <g data-bonne strokeLinecap="round"><path d={`M${2 * b.cx - wx} ${2 * b.cy - wy}L${wx} ${wy}`} stroke="#fff" strokeWidth={12} /><path d={`M${2 * b.cx - wx} ${2 * b.cy - wy}L${wx} ${wy}`} stroke={LEAF} strokeWidth={8} /></g> : <GoodArrow d={arrowPath(b.arm === "compass" ? 2 * b.cx - wx : b.cx, b.arm === "compass" ? 2 * b.cy - wy : b.cy, wx, wy, 12)} />}
        {!disabled && b.arm !== "compass" ? <circle cx={x} cy={y} r={11} fill={SUN} fillOpacity={0.6} stroke={INK} strokeWidth={2} /> : null}
      </svg>
      {review ? null : <div className="flex items-center justify-center gap-2">
        <button type="button" className={btn} disabled={disabled} aria-label={t.clockwise} onClick={() => set(deg - b.step)}>↻</button>
        <output aria-live="polite" className="min-w-28 text-center text-sm font-semibold text-encre-2">{b.name ? `${b.name} : ` : ""}{text}</output>
        <button type="button" className={btn} disabled={disabled} aria-label={t.anticlockwise} onClick={() => set(deg + b.step)}>↺</button>
      </div>}
    </Board>
  );
}

// ───────── onde à façonner ─────────

export function WaveBoard({ board: b, value, onChange, disabled, review }: LabProps<"wave">) {
  const want = wantOf(review)?.split(";").map(Number);
  const t = useT().answer.labo, sq = Math.floor(336 / b.cols), W = b.cols * sq, H = b.mode === "loops" ? 150 : b.rows * 2 * sq, mid = H / 2;
  const v = ints(value, ";"), A = clamp(v[0] || 0, 0, b.rows), P = clamp(v[1] || 0, 2, b.cols * 2), S = clamp(v[2] || 0, 0, b.cols);
  const curve = (a: number, p: number, s: number) => Array.from({ length: 161 }, (_, i) => { const x = (i / 160) * b.cols; return `${i ? "L" : "M"}${(x * sq).toFixed(1)} ${(mid - a * sq * Math.sin((2 * Math.PI * (x - s)) / p)).toFixed(1)}`; }).join("");
  const put = (a: number, p: number, s: number) => { const x = [clamp(a, 0, b.rows), clamp(p, 2, b.cols * 2), ...(b.shift ? [((s % (b.cols + 1)) + b.cols + 1) % (b.cols + 1)] : [])].join(";"); if (x !== value) onChange(x); };
  // la poignée est au premier sommet entièrement visible
  const crest = (() => { let x = S + P / 4; while (x - P >= 0) x -= P; return x > b.cols ? S - (3 * P) / 4 : x; })();
  const drag = useDrag<true>(W, H, disabled || b.mode === "loops", (p) => (Math.hypot(p.x - crest * sq, p.y - (mid - A * sq)) < 34 ? true : null), (_, p) => put(Math.round((mid - p.y) / sq), P, S));
  if (b.mode === "loops") {
    const n = clamp(v[0] || 1, 1, 9), x0 = 24, len = W - 48, shape = (s: 1 | -1, n: number) => Array.from({ length: 121 }, (_, i) => { const u = i / 120, y = b.ends === "ff" ? Math.sin(n * Math.PI * u) : b.ends === "fo" ? Math.sin(((2 * n - 1) * Math.PI * u) / 2) : Math.cos(n * Math.PI * u); return `${i ? "L" : "M"}${(x0 + u * len).toFixed(1)} ${(mid - s * 42 * y).toFixed(1)}`; }).join("");
    return (
      <Board help={t.loopsHelp} disabled={disabled} name="onde" review={review} mine={String(n)} right={String(want?.[0] ?? "")}>
        <svg viewBox={`0 0 ${W} ${H}`} className={frame(review)} aria-hidden>
          <path d={`M${x0} ${mid}h${len}`} stroke={LINE} strokeWidth={2} strokeDasharray="5 5" /><path d={shape(1, n)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={want ? 2.5 : 4} strokeDasharray={want ? "3 7" : undefined} strokeLinecap="round" />{want ? null : <path d={shape(-1, n)} fill="none" stroke={CLAY} strokeWidth={2} strokeDasharray="6 5" />}
          {want ? <g data-bonne fill="none" stroke={LEAF} strokeLinecap="round"><path d={shape(1, want[0]!)} strokeWidth={4.5} /><path d={shape(-1, want[0]!)} strokeWidth={2.5} strokeDasharray="6 5" /></g> : null}
          {b.ends !== "oo" ? <path d={`M${x0} ${mid - 50}v100`} stroke={INK} strokeWidth={7} strokeLinecap="round" /> : null}{b.ends === "ff" ? <path d={`M${x0 + len} ${mid - 50}v100`} stroke={INK} strokeWidth={7} strokeLinecap="round" /> : null}
          {b.ends !== "ff" ? <path d={`M${x0} ${mid - 52}h${len}M${x0} ${mid + 52}h${len}`} stroke={INK} strokeWidth={4} strokeLinecap="round" /> : null}
        </svg>
        {review ? null : <div className="flex justify-center"><Stepper label={t.mode} text={String(n)} value={n} min={n <= 1} max={n >= 9} disabled={disabled} onStep={(d) => onChange(String(n + d))}><span className="block text-xs font-medium text-encre-3">{t.mode}</span>{n}</Stepper></div>}
      </Board>
    );
  }
  return (
    <Board help={t.waveHelp} disabled={disabled} name="onde" review={review}>
      <svg viewBox={`0 0 ${W} ${H}`} {...drag} className={cn(frame(review), "touch-none")} aria-hidden>
        <Grid cols={b.cols} rows={b.rows * 2} sq={sq} /><path d={`M0 ${mid}H${W}`} stroke={MUTE} strokeWidth={2} />
        {b.ref ? <path d={curve(b.ref.amp, b.ref.per, b.ref.shift)} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="7 5" /> : null}
        <path d={curve(A, P, S)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={want ? "3 8" : undefined} />
        {want ? <path data-bonne d={curve(want[0]!, want[1]!, want[2] ?? 0)} fill="none" stroke={LEAF} strokeWidth={4.5} strokeLinejoin="round" /> : null}
        {!disabled ? <circle cx={crest * sq} cy={mid - A * sq} r={10} fill={SUN} stroke={INK} strokeWidth={3} /> : null}
      </svg>
      {b.xUnit || b.yUnit ? <p className="text-center text-sm text-encre-3">{[b.xUnit && `↔ ${b.xUnit}`, b.yUnit && `↕ ${b.yUnit}`].filter(Boolean).join(" · ")}</p> : null}
      {review ? (want ? <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 font-semibold">{([[t.amplitude, A, want[0]], [t.period, P, want[1]], ...(b.shift ? [[t.shift, S, want[2]] as const] : [])] as const).map(([l, x, w]) => <li key={l}>{l} : {x === w ? null : <s className="mr-1.5 text-laterite-600">{x}</s>}<span className="text-kola-700">{w}</span></li>)}</ul> : null) : <div className="flex flex-wrap justify-center gap-2">
        {([[t.amplitude, A, 0, b.rows, (d: number) => put(A + d, P, S)], [t.period, P, 2, b.cols * 2, (d: number) => put(A, P + d, S)], ...(b.shift ? [[t.shift, S, -1, b.cols + 1, (d: number) => put(A, P, S + d)] as const] : [])] as const).map(([l, x, lo, hi, go]) => (
          <Stepper key={l} label={l} text={String(x)} value={x} min={x <= lo} max={x >= hi} disabled={disabled} onStep={go}><span className="block text-xs font-medium text-encre-3">{l}</span>{x}</Stepper>
        ))}
      </div>}
    </Board>
  );
}

// ───────── banc d'optique ─────────

export function OpticBoard({ board: b, value, onChange, disabled, review }: LabProps<"optic">) {
  // à la correction, les rayons se dessinent : c'est eux qui montrent où se forme l'image
  const want = wantOf(review)?.split(";").map(Number) as [number, number] | undefined, showRays = b.rays || !!review;
  const t = useT().answer.labo, n = b.xmax - b.xmin, sq = 340 / (n + 1), W = 340, H = (b.hmax * 2 + 1) * sq, X = (x: number) => (x - b.xmin + 0.5) * sq, Y = (y: number) => H / 2 - y * sq, [x, h] = value ? ints(value, ";") as [number, number] : [0, 0], set0 = value !== "";
  const set = (a: number, c: number) => { const v = `${clamp(Math.round(a), b.xmin, b.xmax)};${clamp(Math.round(c), -b.hmax, b.hmax)}`; if (v !== value) onChange(v); };
  const drag = useDrag<true>(W, H, disabled, () => true, (_, p) => set(p.x / sq - 0.5 + b.xmin, (H / 2 - p.y) / sq));
  const mirror = b.lens === "plane" || b.lens === "concave" || b.lens === "convex", o = b.obj, far = 40;
  /** Rayon parallèle à l'axe, puis dévié vers le foyer ; rayon par le centre (ou le sommet du miroir). */
  const rays = (() => {
    if (!showRays) return "";
    const line = (x1: number, y1: number, m: number, to: number) => `M${X(x1)} ${Y(y1)}L${X(to)} ${Y(y1 + m * (to - x1))}`;
    if (!mirror) { const m = (b.lens === "conv" ? -1 : 1) * (o.h / b.f); return `M${X(o.x)} ${Y(o.h)}H${X(0)}${line(0, o.h, m, far)}${line(o.x, o.h, o.h / o.x, far)}`; }
    if (b.lens === "plane") return `M${X(o.x)} ${Y(o.h)}H${X(0)}M${X(o.x)} ${Y(o.h)}L${X(0)} ${Y(0)}${line(0, 0, -o.h / o.x, -far)}`;
    const s = b.lens === "concave" ? 1 : -1; return `M${X(o.x)} ${Y(o.h)}H${X(0)}${line(0, o.h, (s * o.h) / b.f, -far)}M${X(o.x)} ${Y(o.h)}L${X(0)} ${Y(0)}${line(0, 0, -o.h / o.x, -far)}`;
  })();
  /** Prolongements en pointillé, du côté où la lumière ne va pas : c'est là que se forme une image virtuelle. */
  const ghosts = (() => {
    if (!showRays) return "";
    const line = (x1: number, y1: number, m: number, to: number) => `M${X(x1)} ${Y(y1)}L${X(to)} ${Y(y1 + m * (to - x1))}`;
    if (!mirror) { const m = (b.lens === "conv" ? -1 : 1) * (o.h / b.f); return `${line(0, o.h, m, -far)}${line(o.x, o.h, o.h / o.x, -far)}`; }
    if (b.lens === "plane") return `${line(0, o.h, 0, far)}${line(0, 0, -o.h / o.x, far)}`;
    const s = b.lens === "concave" ? 1 : -1; return `${line(0, o.h, (s * o.h) / b.f, far)}${line(0, 0, -o.h / o.x, far)}`;
  })();
  return (
    <Board help={t.opticHelp} disabled={disabled} name="optique" review={review}>
      <svg viewBox={`0 0 ${W} ${H}`} {...drag} className={cn(frame(review), "touch-none", !disabled && "cursor-crosshair")}>
        <path d={`${Array.from({ length: n + 1 }, (_, i) => `M${(i + 0.5) * sq} 0V${H}`).join("")}${Array.from({ length: b.hmax * 2 + 1 }, (_, i) => `M0 ${(i + 0.5) * sq}H${W}`).join("")}`} stroke={LINE} strokeWidth={0.9} />
        <path d={`M0 ${Y(0)}H${W}`} stroke={MUTE} strokeWidth={1.8} />
        <path d={ghosts} stroke={SUN} strokeWidth={1.8} strokeDasharray="5 5" fill="none" /><path d={rays} stroke="var(--color-soleil-500)" strokeWidth={2.4} fill="none" />
        {b.lens === "conv" ? <path d={arrowPath(X(0), Y(0), X(0), 5) + arrowPath(X(0), Y(0), X(0), H - 5)} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" /> : b.lens === "div" ? <path d={`M${X(0)} 12V${H - 12}M${X(0) - 8} 5l8 8l8 -8M${X(0) - 8} ${H - 5}l8 -8l8 8`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          : <><path d={b.lens === "plane" ? `M${X(0)} 6V${H - 6}` : `M${X(0) + (b.lens === "concave" ? -14 : 14)} 6Q${X(0) + (b.lens === "concave" ? 14 : -14)} ${H / 2} ${X(0) + (b.lens === "concave" ? -14 : 14)} ${H - 6}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" /><path d={Array.from({ length: Math.floor(H / 12) }, (_, i) => `M${X(0) + 5} ${8 + i * 12}l7 6`).join("")} stroke={MUTE} strokeWidth={1.6} /></>}
        {b.f ? [-1, 1].filter((s) => !mirror || s === (b.lens === "concave" ? -1 : 1)).map((s) => <g key={s}><path d={`M${X(s * b.f)} ${Y(0) - 5}v10`} stroke={INK} strokeWidth={3} /><T x={X(s * b.f)} y={Y(0) + 18} bold fill={INK}>{mirror ? "F" : s < 0 === (b.lens === "conv") ? "F" : "F′"}</T></g>) : null}
        <path d={arrowPath(X(o.x), Y(0), X(o.x), Y(o.h))} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" /><T x={X(o.x)} y={Y(0) + 16} size={11}>{t.object}</T>
        {set0 ? <g role="slider" tabIndex={disabled ? -1 : 0} aria-label={t.image} aria-valuenow={x} aria-valuetext={t.imageAt(minus(x), minus(h))} onKeyDown={onArrow((dx, dy) => set(x + dx, h + dy))} className={focusable}><path d={arrowPath(X(x), Y(0), X(x), Y(h))} stroke={review?.correct ? LEAF : CLAY} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={want ? "3 8" : undefined} />{review ? null : <circle cx={X(x)} cy={Y(h)} r={9} fill={SUN} fillOpacity={0.6} stroke={CLAY} strokeWidth={2.5} />}</g> : null}
        {want ? <><GoodArrow d={arrowPath(X(want[0]), Y(0), X(want[0]), Y(want[1]), 11)} /><Tag x={clamp(X(want[0]), 24, W - 24)} y={want[1] > 0 ? Y(0) + 16 : Y(0) - 7}>{t.image}</Tag></> : null}
      </svg>
      <p className="text-center text-sm text-encre-3" aria-live="polite">{want ? <span className="font-semibold text-kola-700">{t.imageAt(minus(want[0]), minus(want[1]))}</span> : set0 ? t.imageAt(minus(x), minus(h)) : t.opticStart}{b.scale ? ` · ${b.scale}` : ""}</p>
      {review ? null : <Pad disabled={disabled} onMove={(dx, dy) => set(x + dx, h + dy)} />}
    </Board>
  );
}

// ───────── levier ─────────

export function LeverBoard({ review, ...p }: LabProps<"lever">) {
  const want = wantOf(review);
  return want === null ? <Lever {...p} {...(review ? { review } : {})} /> : <Twins name="levier" mine={<Lever {...p} bare />} right={<Lever {...p} value={want} bare />} />;
}
function Lever({ board: b, value, onChange, disabled, lang, review, bare }: LabProps<"lever">) {
  const t = useT().answer.labo, W = 340, H = 210, cx = W / 2, unit = (W / 2 - 22) / b.arm, got = new Map(value.split(",").filter(Boolean).map((p) => { const [k = "", v = "0"] = p.split("="); return [k, Number(v)] as const; }));
  const bw = Math.min(34, unit - 2), [held, setHeld] = useState<string | null>(b.chips[0]?.id ?? null);
  const put = (id: string, pos: number | null) => { const m = new Map(got); if (pos) m.set(id, pos); else m.delete(id); onChange([...m].map(([k, v]) => `${k}=${v}`).join(",")); setHeld(b.chips.find((c) => c.id !== id && !m.has(c.id))?.id ?? id); };
  const torque = b.given.reduce((s, g) => s + g.pos * g.w, 0) + b.chips.reduce((s, c) => s + (got.get(c.id) ?? 0) * c.w, 0), tilt = b.readout || bare || review ? clamp(torque * 1.2, -9, 9) : 0, y0 = 56;
  const stacks = new Map<number, number>(), all = [...b.given.map((g) => ({ ...g, id: null as string | null })), ...b.chips.filter((c) => got.has(c.id)).map((c) => ({ pos: got.get(c.id)!, w: c.w, id: c.id as string | null }))].map((m) => { const d = stacks.get(m.pos) ?? 0; stacks.set(m.pos, d + 1); return { ...m, d }; });
  const notches = Array.from({ length: b.arm * 2 + 1 }, (_, i) => i - b.arm).filter(Boolean);
  return (
    <Board help={t.leverHelp} disabled={disabled} name="levier" review={review} bare={bare}>
      <svg viewBox={`0 0 ${W} ${H}`} className={frame(review)}>
        <path d={`M${cx} ${y0}L${cx - 30} ${H - 12}H${cx + 30}z`} fill="var(--color-ndop-100)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${cx}px ${y0}px`, transition: "transform 0.35s" }}>
          <rect x={cx - b.arm * unit - 10} y={y0 - 6} width={2 * (b.arm * unit + 10)} height={12} rx={6} fill={SUN} stroke={INK} strokeWidth={3} />
          {notches.map((p) => (
            <g key={p} role="button" tabIndex={disabled || !held ? -1 : 0} aria-label={t.notch(Math.abs(p), p < 0)} data-cran={p} className={cn(focusable, !disabled && "cursor-pointer")} onClick={() => { if (!disabled && held) put(held, p); }} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && held) { e.preventDefault(); put(held, p); } }}>
              <rect x={cx + p * unit - unit / 2} y={y0 - 34} width={unit} height={H - y0 - 10} fill="transparent" /><circle cx={cx + p * unit} cy={y0} r={3.6} fill={INK} /><T x={cx + p * unit} y={y0 - 14} size={11}>{Math.abs(p)}</T>
            </g>
          ))}
          <circle cx={cx} cy={y0} r={6} fill={INK} />
          {all.map((m, i) => { const x = cx + m.pos * unit, y = y0 + 22 + m.d * 34; return <g key={i} className={m.id && !disabled ? "cursor-pointer" : undefined} onClick={() => { if (m.id && !disabled) put(m.id, null); }}><path d={`M${x} ${m.d ? y - 6 : y0 + 6}V${y}`} stroke={INK} strokeWidth={2} /><rect x={x - bw / 2} y={y} width={bw} height={28} rx={5} fill={m.id ? CLAY : MUTE} stroke={INK} strokeWidth={2} /><T x={x} y={y + 18} size={bw < 30 ? 10.5 : 11.5} bold fill="#fff">{nf(m.w, Number.isInteger(m.w) ? 0 : 1, lang)}</T></g>; })}
        </g>
      </svg>
      {review || bare ? null : <div className="flex flex-wrap justify-center gap-2">
        {b.chips.map((c) => <button key={c.id} type="button" aria-pressed={held === c.id} disabled={disabled} onClick={() => setHeld(c.id)} className={cn("min-h-11 rounded-xl border-2 px-3 font-bold", held === c.id ? "border-soleil-500 bg-soleil-100" : "border-trait bg-white", got.has(c.id) && "opacity-70")}>{nf(c.w, Number.isInteger(c.w) ? 0 : 1, lang)} {b.unit}{got.has(c.id) ? <span className="ml-1.5 text-sm font-medium text-encre-3">{t.notch(Math.abs(got.get(c.id)!), got.get(c.id)! < 0)}</span> : null}</button>)}
      </div>}
      <p aria-live="polite" className="text-center text-sm text-encre-3">{b.notch ? `${b.notch}. ` : ""}{b.readout || bare || review ? (Math.abs(torque) < 1e-9 ? t.level : torque > 0 ? t.tipsRight : t.tipsLeft) : ""}</p>
    </Board>
  );
}

// ───────── niveaux d'énergie ─────────

export function LevelsBoard({ board: b, value, onChange, disabled, review }: LabProps<"levels">) {
  const want = wantOf(review)?.split(">").map(Number) as [number, number] | undefined, say = (i: number, j: number) => `${b.levels[i]!.label} → ${b.levels[j]!.label}`;
  const t = useT().answer.labo, W = 340, H = 260, [a, z] = value.split(">"), [from, setFrom] = useState<number | null>(null);
  // écarte les niveaux trop serrés pour qu'on puisse les toucher, sans changer leur ordre
  const ys = b.levels.map((l) => H - 34 - l.y * (H - 74)); for (let i = 1; i < ys.length; i++) ys[i] = Math.min(ys[i]!, ys[i - 1]! - 30);
  const tap = (i: number) => { if (disabled) return; if (from === null || from === i) { setFrom(i); onChange(""); } else { onChange(`${from}>${i}`); setFrom(null); } };
  return (
    <Board help={t.levelsHelp} disabled={disabled} name="niveaux" review={review}>
      <svg viewBox={`0 0 ${W} ${H}`} className={frame(review)}>
        <path d={arrowPath(18, H - 16, 18, 16)} stroke={MUTE} strokeWidth={2} fill="none" /><T x={28} y={18} at="start">{`E${b.unit ? ` (${b.unit})` : ""}`}</T>
        {b.levels.map((l, i) => (
          <g key={i} role="button" tabIndex={disabled ? -1 : 0} aria-pressed={from === i || a === String(i)} aria-label={l.label} data-niveau={i} className={cn(focusable, !disabled && "cursor-pointer")} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); } }}>
            <rect x={36} y={ys[i]! - 15} width={W - 44} height={30} fill="transparent" /><path d={`M42 ${ys[i]}H190`} stroke={from === i ? SUN : INK} strokeWidth={from === i ? 6 : 3.5} strokeLinecap="round" /><T x={200} y={ys[i]! + 4} at="start" size={12.5} fill={INK}>{l.label}</T>
          </g>
        ))}
        {from !== null ? <circle cx={116} cy={ys[from]} r={8} fill="#2e62b8" stroke="#fff" strokeWidth={2} /> : null}
        {a && z ? <><path d={arrowPath(116, ys[Number(a)]!, 116, ys[Number(z)]! + (Number(a) < Number(z) ? 9 : -9), 11)} fill="none" stroke={review?.correct ? LEAF : CLAY} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={want ? "3 8" : undefined} /><circle cx={116} cy={ys[Number(z)]} r={7} fill="#2e62b8" stroke="#fff" strokeWidth={2} /></> : null}
        {want ? <><GoodArrow d={arrowPath(158, ys[want[0]]!, 158, ys[want[1]]! + (want[0] < want[1] ? 9 : -9), 12)} /><circle cx={158} cy={ys[want[1]]} r={7} fill={LEAF} stroke="#fff" strokeWidth={2} /></> : null}
      </svg>
      <p aria-live="polite" className="text-center text-sm text-encre-3">{want ? <span className="font-semibold text-kola-700">{say(...want)}</span> : a && z ? say(Number(a), Number(z)) : from === null ? t.levelStart : t.levelEnd}</p>
    </Board>
  );
}

// ───────── cases à colorier ─────────

export function CellsBoard({ board: b, value, onChange, disabled, review }: LabProps<"cells">) {
  const want = wantOf(review), tb = useT().answer.board;
  const t = useT().answer.labo, cells = value.length === b.cols * b.rows ? value : "0".repeat(b.cols * b.rows);
  return (
    <Board help={t.cellsHelp} disabled={disabled} name="cases" review={review}>
      {b.pic.length ? <svg viewBox={`0 0 ${b.w} ${b.h}`} className={frame()} aria-hidden><Pic shapes={b.pic} /></svg> : null}
      <div className="mx-auto grid w-fit gap-0 border-2 border-ndop-700 bg-white" style={{ gridTemplateColumns: `repeat(${b.cols}, 2.75rem)` }}>
        {[...cells].map((c, i) => <button key={i} type="button" disabled={disabled} aria-pressed={c === "1"} {...(want && want[i] !== c ? { "data-bonne": true } : {})} aria-label={`${t.cell(Math.floor(i / b.cols) + 1, (i % b.cols) + 1)}${want?.[i] === "1" ? `, ${tb.right}` : ""}`} onClick={() => onChange(cells.slice(0, i) + (c === "1" ? "0" : "1") + cells.slice(i + 1))} className={cn("grid size-11 place-items-center border border-trait text-xl font-bold", want ? (want[i] === "1" ? "bg-kola-500 text-white" : c === "1" ? "bg-laterite-100 text-laterite-600" : "bg-white") : review ? (c === "1" ? "bg-kola-500" : "bg-white") : c === "1" ? "bg-soleil-400" : "bg-white enabled:hover:bg-ndop-50")}>{want && want[i] !== c ? (c === "1" ? "✕" : "+") : null}</button>)}
      </div>
    </Board>
  );
}
