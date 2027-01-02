"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Board, CLAY, INK, LINE, MUTE, Pic, SUN, T, WATER, btn, clamp, focusable, nf, frame, useDrag, wantOf, GoodArrow, LEAF, type Lang, type LabProps, type LabReview, type View } from "./parts";

type Dial = View<"gauge">["gauges"][number];
const W = 320;
/** Graduations écrites : au plus six, sur des valeurs rondes de l'appareil. */
function majors(g: Dial, most = 6): number[] {
  if (g.skin === "ph" && most === 6) return Array.from({ length: g.n + 1 }, (_, k) => k).filter((k) => Math.abs((k * g.step) / 2 - Math.round((k * g.step) / 2)) < 1e-6);
  const every = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((k) => g.n / k <= most - 1) ?? g.n, out: number[] = [];
  for (let k = 0; k <= g.n; k += every) out.push(k);
  return out;
}
/** Décimales utiles aux seules graduations écrites : 0, 5, 10 plutôt que 0,0, 5,0, 10,0. */
const roundDigits = (g: Dial, ks: number[]) => { for (let d = 0; d < g.digits; d++) if (ks.every((k) => { const v = (g.min + k * g.step) * 10 ** d; return Math.abs(v - Math.round(v)) < 1e-6; })) return d; return g.digits; };
const minors = (g: Dial) => (g.n <= 60 ? Array.from({ length: g.n + 1 }, (_, i) => i) : majors(g, 26));
const valueText = (g: Dial, k: number, lang: Lang) => `${nf(g.min + k * g.step, g.digits, lang)}${g.unit ? ` ${g.unit}` : ""}`;
/** Teintes de l'indicateur universel, de pH 0 à pH 14. */
const PH = ["#c8202f", "#dc3b2c", "#e8622c", "#f08c2e", "#f5b335", "#f5d63f", "#c9d640", "#6cb545", "#3aa36b", "#2b9b97", "#2b7fb8", "#2f5fae", "#3f479c", "#523a8c", "#5e2f7d"];

/** Appareil vertical : thermomètre, verre gradué, dynamomètre à ressort. */
type Face = { g: Dial; k: number; lang: Lang; /** Le bon cran, dessiné en vert une fois la réponse corrigée. */ want: number | null };
function Tall({ g, k, lang, want }: Face) {
  const top = 16, bot = 166, y = (i: number) => bot - (i / g.n) * (bot - top), x = 150, spring = g.skin === "ressort", glass = g.skin === "verre", w = glass ? 64 : 16;
  const md = roundDigits(g, majors(g));
  // un ressort s'allonge vers le bas : la graduation se lit de haut en bas
  const yy = spring ? (i: number) => top + 28 + (i / g.n) * (bot - top - 28) : y;
  return (
    <g>
      {minors(g).map((i) => <path key={i} d={`M${x + (spring ? 26 : w / 2 + 3)} ${yy(i)}h6`} stroke={MUTE} strokeWidth={1} />)}
      {majors(g).map((i) => <g key={`m${i}`}><path d={`M${x + (spring ? 26 : w / 2 + 3)} ${yy(i)}h12`} stroke={INK} strokeWidth={2} /><T x={x + (spring ? 26 : w / 2 + 3) + 17} y={yy(i) + 4} at="start">{nf(g.min + i * g.step, md, lang)}</T></g>)}
      {spring ? (
        <>
          <path d={`M${x - 34} ${top - 8}h68M${x} ${top - 8}v10`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${x} ${top + 2}${Array.from({ length: 12 }, (_, i) => `L${x + (i % 2 ? -11 : 11)} ${(top + 2 + ((i + 0.5) / 12) * (yy(k) - top - 8)).toFixed(1)}`).join("")}L${x} ${yy(k) - 4}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <path d={`M${x - 14} ${yy(k)}h38`} stroke={CLAY} strokeWidth={3} /><circle cx={x} cy={yy(k) + 6} r={6} fill="none" stroke={INK} strokeWidth={3} />
        </>
      ) : glass ? (
        <>
          <path d={`M${x - w / 2 + 2} ${y(k)}h${w - 4}V${bot + 4}q0 6 -6 6h${-(w - 16)}q-6 0 -6 -6z`} fill={WATER} />
          <path d={`M${x - w / 2 + 2} ${y(k)}q${w / 2 - 2} 7 ${w - 4} 0`} fill="none" stroke="#3b82b5" strokeWidth={2} />
          <path d={`M${x - w / 2 - 4} ${top - 8}h4V${bot + 6}q0 8 8 8h${w - 16}q8 0 8 -8V${top - 8}h4`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect x={x - w / 2} y={top - 8} width={w} height={bot - top + 12} rx={w / 2} fill="#fff" stroke={INK} strokeWidth={3} />
          <circle cx={x} cy={bot + 10} r={13} fill="#d5493b" stroke={INK} strokeWidth={3} /><rect x={x - 4} y={y(k)} width={8} height={bot + 6 - y(k)} rx={4} fill="#d5493b" />
        </>
      )}
      {want === null ? null : <g data-bonne><path d={`M${x - (spring ? 34 : w / 2 + 6)} ${yy(want)}H${x + (spring ? 26 : w / 2 + 3)}`} stroke="#fff" strokeWidth={8} strokeLinecap="round" /><path d={`M${x - (spring ? 34 : w / 2 + 6)} ${yy(want)}H${x + (spring ? 26 : w / 2 + 3)}`} stroke={LEAF} strokeWidth={4} strokeLinecap="round" /><path d={`M${x - (spring ? 36 : w / 2 + 8)} ${yy(want)}l-13 -8v16z`} fill={LEAF} /><text x={x - (spring ? 54 : w / 2 + 26)} y={yy(want) + 5} textAnchor="end" fontSize={15} fontWeight={700} fill={LEAF} style={{ fontFamily: "var(--font-sans)" }}>{valueText(g, want, lang)}</text></g>}
    </g>
  );
}
/** Appareil à aiguille : demi-cadran, ou manomètre aux trois quarts. */
function Needle({ g, k, lang, want }: Face) {
  const round = g.skin === "pression", cx = W / 2, cy = round ? 100 : 142, R = round ? 78 : 112, a0 = round ? 225 : 170, span = round ? 270 : 160;
  const p = (i: number, r: number) => { const a = ((a0 - (i / g.n) * span) * Math.PI) / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)] as const; };
  const seg = (i: number, r1: number, r2: number) => { const [x1, y1] = p(i, r1), [x2, y2] = p(i, r2); return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const [nx, ny] = p(k, R - 14), md = roundDigits(g, majors(g));
  return (
    <g>
      {round ? <circle cx={cx} cy={cy} r={R + 14} fill="var(--color-ndop-50)" stroke={INK} strokeWidth={4} /> : <path d={`M${cx - R - 16} ${cy + 22}V${cy - 20}Q${cx - R - 10} ${cy - R - 14} ${cx} ${cy - R - 14}Q${cx + R + 10} ${cy - R - 14} ${cx + R + 16} ${cy - 20}V${cy + 22}z`} fill="var(--color-ndop-50)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
      <path d={minors(g).map((i) => seg(i, R - 6, R)).join("")} stroke={MUTE} strokeWidth={1.2} /><path d={majors(g).map((i) => seg(i, R - 10, R)).join("")} stroke={INK} strokeWidth={2.5} />
      {majors(g).map((i) => { const [x, y] = p(i, R - 23); return <T key={i} x={x} y={y + 4} size={11.5}>{nf(g.min + i * g.step, md, lang)}</T>; })}
      <path d={`M${cx} ${cy}L${nx.toFixed(1)} ${ny.toFixed(1)}`} stroke={CLAY} strokeWidth={4} strokeLinecap="round" strokeDasharray={want === null ? undefined : "3 8"} />{want === null ? null : <GoodArrow d={(() => { const [x, y] = p(want, R - 14); return `M${cx} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}`; })()} />}<circle cx={cx} cy={cy} r={8} fill={INK} />
      <T x={round ? cx : cx + 16} y={round ? cy + 46 : cy + 15} at={round ? "middle" : "start"} bold fill={INK} size={13}>{g.unit}</T>
    </g>
  );
}
/** Règle à curseur, bande de pH ou compteur à chiffres. */
function Flat({ g, k, lang, want }: Face) {
  const md = roundDigits(g, majors(g)), x0 = 34, x1 = W - 34, x = (i: number) => x0 + (i / g.n) * (x1 - x0), y = 62, ph = g.skin === "ph";
  if (g.skin === "compteur") {
    return <g><rect x={50} y={16} width={W - 100} height={62} rx={12} fill={INK} /><text x={W / 2} y={60} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fff" style={{ fontFamily: "var(--font-mono, monospace)", letterSpacing: "0.06em" }}>{valueText(g, k, lang)}</text>{want === null ? null : <g data-bonne><path d={`M70 47H${W - 70}`} stroke={CLAY} strokeWidth={4} /><rect x={50} y={90} width={W - 100} height={62} rx={12} fill={LEAF} /><text x={W / 2} y={134} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fff" style={{ fontFamily: "var(--font-mono, monospace)", letterSpacing: "0.06em" }}>{valueText(g, want, lang)}</text></g>}</g>;
  }
  return (
    <g>
      {ph ? PH.map((c, i) => <rect key={c} x={x0 + (i / 15) * (x1 - x0)} y={y - 30} width={(x1 - x0) / 15 + 0.5} height={26} fill={c} />) : <rect x={x0 - 10} y={y - 14} width={x1 - x0 + 20} height={46} rx={8} fill="var(--color-soleil-100)" stroke={INK} strokeWidth={2.5} />}
      <path d={minors(g).map((i) => `M${x(i).toFixed(1)} ${ph ? y : y - 14}v7`).join("")} stroke={MUTE} strokeWidth={1.1} /><path d={majors(g).map((i) => `M${x(i).toFixed(1)} ${ph ? y : y - 14}v12`).join("")} stroke={INK} strokeWidth={2.2} />
      {majors(g).map((i) => <T key={i} x={x(i)} y={y + (ph ? 26 : 16)}>{nf(g.min + i * g.step, md, lang)}</T>)}
      <path d={`M${x(k)} ${ph ? y - 34 : y - 16}l-9 -14h18z`} fill={CLAY} stroke={INK} strokeWidth={2} strokeLinejoin="round" /><path d={`M${x(k)} ${ph ? y - 34 : y - 16}v${ph ? 34 : 14}`} stroke={CLAY} strokeWidth={2.5} />
      {want === null ? null : <g data-bonne><path d={`M${x(want)} ${ph ? y - 32 : y - 16}v${ph ? 36 : 48}`} stroke="#fff" strokeWidth={8} /><path d={`M${x(want)} ${ph ? y - 32 : y - 16}v${ph ? 36 : 48}`} stroke={LEAF} strokeWidth={4} /><path d={`M${x(want)} ${ph ? y + 2 : y + 24}l-9 15h18z`} fill={LEAF} stroke="#fff" strokeWidth={2} strokeLinejoin="round" /></g>}
    </g>
  );
}

export function DialFace({ g, k, lang, onSet, disabled, review, good }: { g: Dial; k: number; lang: Lang; onSet: (k: number) => void; disabled: boolean; review?: LabReview | undefined; /** Le bon cran, connu après la réponse. */ good?: number }) {
  const want = review && !review.correct && good !== undefined && good !== k ? good : null;
  const t = useT().answer.labo, id = useId(), tall = ["thermo", "verre", "ressort"].includes(g.skin), needle = g.skin === "aiguille" || g.skin === "pression", H = tall ? 194 : g.skin === "pression" ? 200 : needle ? 172 : want !== null && g.skin === "compteur" ? 160 : 104;
  const set = (x: number) => { const v = clamp(Math.round(x), 0, g.n); if (v !== k) onSet(v); };
  // tirer directement sur l'appareil règle la valeur
  const drag = useDrag<true>(W, H, disabled, (p) => (g.skin === "compteur" ? null : needle ? (Math.hypot(p.x - W / 2, p.y - (g.skin === "pression" ? 100 : 142)) > 14 ? true : null) : true), (_, p) => {
    if (tall) return set(g.skin === "ressort" ? ((p.y - 44) / 122) * g.n : ((166 - p.y) / 150) * g.n);
    if (needle) { const round = g.skin === "pression", a = (Math.atan2((round ? 100 : 142) - p.y, p.x - W / 2) * 180) / Math.PI, a0 = round ? 225 : 170, span = round ? 270 : 160, d = (((a0 - a) % 360) + 360) % 360; return set((d > (span + 360) / 2 ? 0 : Math.min(d, span) / span) * g.n); }
    set(((p.x - 34) / (W - 68)) * g.n);
  });
  const big = g.n > 40 ? 10 : g.n > 24 ? 5 : 0, text = valueText(g, k, lang);
  return (
    <div data-appareil={review ? (want === null ? "juste" : "faux") : undefined} style={review ? { boxShadow: `inset 0 0 0 2px var(--color-${want === null ? "kola-500" : "laterite-300"})` } : undefined} className="space-y-2 rounded-2xl bg-craie p-2.5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-soleil-400" role="group" aria-labelledby={id}>
      <p id={id} className="text-sm font-semibold text-encre-2">{g.label}</p>
      <svg viewBox={`0 0 ${W} ${H}`} {...drag} aria-hidden className={cn("mx-auto block w-full max-w-sm select-none", disabled ? "" : "cursor-pointer touch-none")}>
        {tall ? <Tall g={g} k={k} lang={lang} want={want} /> : needle ? <Needle g={g} k={k} lang={lang} want={want} /> : <Flat g={g} k={k} lang={lang} want={want} />}
      </svg>
      {review ? <p className="text-center font-display text-lg font-bold">{want === null ? <span className="text-kola-700">{text}</span> : <><s className="mr-2 text-base text-laterite-600 decoration-2">{text}</s><span className="text-kola-700">{valueText(g, want, lang)}</span></>}</p> : <div className="flex items-center justify-center gap-1.5">
        {big ? <button type="button" className={btn} disabled={disabled || k === 0} onClick={() => set(k - big)} aria-label={t.less(g.label, big)}>−−</button> : null}
        <button type="button" className={btn} disabled={disabled || k === 0} onClick={() => set(k - 1)} aria-label={t.less(g.label, 1)}>−</button>
        <input type="range" min={0} max={g.n} value={k} disabled={disabled} onChange={(e) => set(Number(e.target.value))} aria-label={g.label} aria-valuetext={text} className="sr-only" data-cran />
        <output className="min-w-24 text-center font-display text-lg font-bold text-encre" aria-live="polite">{text}</output>
        <button type="button" className={btn} disabled={disabled || k === g.n} onClick={() => set(k + 1)} aria-label={t.more(g.label, 1)}>+</button>
        {big ? <button type="button" className={btn} disabled={disabled || k === g.n} onClick={() => set(k + big)} aria-label={t.more(g.label, big)}>++</button> : null}
      </div>}
    </div>
  );
}

export function GaugeBoard({ board: b, value, onChange, disabled, lang, review }: LabProps<"gauge">) {
  const good = review?.solution.split(";").map(Number);
  const t = useT().answer.labo, ks = b.gauges.map((g, i) => { const k = Number(value.split(";")[i]); return Number.isInteger(k) ? clamp(k, 0, g.n) : g.start; });
  return (
    <Board help={t.gaugeHelp} disabled={disabled} name="appareils" review={review}>
      {b.pic ? <svg viewBox={`0 0 ${b.w} ${b.h}`} className={frame()} aria-hidden><Pic shapes={b.pic} /></svg> : null}
      <div className={cn("grid gap-3", b.gauges.length > 1 && "sm:grid-cols-2")}>
        {b.gauges.map((g, i) => <DialFace key={i} g={g} k={ks[i]!} lang={lang} disabled={disabled} review={review} {...(good ? { good: good[i]! } : {})} onSet={(k) => onChange(ks.map((x, j) => (j === i ? k : x)).join(";"))} />)}
      </div>
    </Board>
  );
}

// ───────── expérience ─────────

const mix = (v: readonly number[], i: number) => { const lo = Math.min(...v), hi = Math.max(...v); return hi === lo ? 0 : (v[i]! - lo) / (hi - lo); };
/** Le montage réagit : `f` est le réglage, `m` la première mesure, tous deux de 0 à 1. */
function Bench({ b, i, f, m, lang }: { b: View<"lab">; i: number; f: number; m: number; lang: Lang }) {
  switch (b.skin) {
    case "burette": {
      const after = !!b.flip && i >= b.flip.at, y = 14 + f * 74;
      return (
        <g>
          <path d="M70 196V10M44 196h92M70 40h60" stroke={MUTE} strokeWidth={5} strokeLinecap="round" />
          <rect x={141} y={y} width={18} height={92 - y} fill={WATER} /><path d="M140 8v84l8 10v8h4v-8l8 -10V8" fill="none" stroke={INK} strokeWidth={2.5} /><path d="M138 100h24" stroke={CLAY} strokeWidth={5} strokeLinecap="round" />
          <path d={Array.from({ length: 9 }, (_, k) => `M153 ${14 + k * 9}h6`).join("")} stroke={MUTE} />
          {i > 0 ? <circle cx={150} cy={122} r={3} fill="#5aa9d6" /> : null}
          <path d="M124 172l-14 -0c-4 0 -6 12 0 18h80c6 -6 4 -18 0 -18l-24 0z" fill="none" /><path d={`M121 ${166 - f * 8}L112 188q-2 6 5 6h66q7 0 5 -6L179 ${166 - f * 8}z`} fill={after ? b.flip!.after : (b.flip?.before ?? WATER)} />
          <path d="M138 130v18L111 188q-3 7 5 7h68q8 0 5 -7L162 148v-18M134 130h32" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    }
    case "ressort": {
      const y = 60 + m * 84;
      return <g><path d="M96 10h108" stroke={INK} strokeWidth={6} strokeLinecap="round" /><path d={`M150 10${Array.from({ length: 14 }, (_, k) => `L${150 + (k % 2 ? -15 : 15)} ${(16 + ((k + 0.5) / 14) * (y - 26)).toFixed(1)}`).join("")}L150 ${y}`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" /><path d={`M128 ${y}h44l6 ${20 + f * 12}h-56z`} fill={CLAY} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" /><path d="M222 12V188" stroke={MUTE} strokeWidth={2} /><path d={Array.from({ length: 18 }, (_, k) => `M222 ${12 + k * 10.3}h${k % 5 ? 6 : 12}`).join("")} stroke={MUTE} strokeWidth={1.5} /><path d={`M172 ${y}h48`} stroke={SUN} strokeWidth={2.5} strokeDasharray="5 4" /></g>;
    }
    case "piston": {
      const x = 86 + f * 130, n = 12;
      return <g><rect x={62} y={62} width={x - 62} height={76} fill="var(--color-ndop-100)" />{Array.from({ length: n }, (_, k) => <circle key={k} cx={70 + ((k * 0.618) % 1) * (x - 82)} cy={72 + ((k * 0.377) % 1) * 56} r={3.5} fill={CLAY} />)}<path d="M250 58H60V142H250" fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" /><rect x={x - 6} y={63} width={12} height={74} fill={MUTE} stroke={INK} strokeWidth={2} /><path d={`M${x + 6} 100H${Math.min(306, x + 78)}m0 -16v32`} stroke={INK} strokeWidth={6} strokeLinecap="round" /></g>;
    }
    case "pendule": {
      const L = 40 + f * 110, a = 0.38;
      return <g><path d="M90 14h120" stroke={INK} strokeWidth={6} strokeLinecap="round" /><path d={`M150 14V${18 + L}`} stroke={LINE} strokeWidth={2} strokeDasharray="5 5" /><path d={`M150 14L${150 + L * Math.sin(a)} ${14 + L * Math.cos(a)}`} stroke={INK} strokeWidth={2.5} /><circle cx={150 + L * Math.sin(a)} cy={14 + L * Math.cos(a)} r={12} fill={CLAY} stroke={INK} strokeWidth={2.5} /><path d={`M${150 - L * Math.sin(a)} ${14 + L * Math.cos(a)}A${L} ${L} 0 0 0 ${150 + L * Math.sin(a)} ${14 + L * Math.cos(a)}`} fill="none" stroke={SUN} strokeWidth={2.5} strokeDasharray="4 5" /></g>;
    }
    case "circuit":
      return <g><path d="M60 50H130M190 50H260V150H190M130 150H60V50" fill="none" stroke={INK} strokeWidth={3} /><circle cx={160} cy={50} r={24} fill={`color-mix(in oklab, var(--color-soleil-400) ${Math.round(m * 100)}%, white)`} stroke={INK} strokeWidth={3} /><path d="M143 33l34 34M177 33l-34 34" stroke={INK} strokeWidth={2.5} />{m > 0.05 ? <path d="M160 14v-8M190 24l6 -6M130 24l-6 -6" stroke={SUN} strokeWidth={4} strokeLinecap="round" opacity={0.3 + m * 0.7} /> : null}<rect x={130} y={132} width={60} height={36} rx={6} fill="#fff" stroke={INK} strokeWidth={3} /><T x={160} y={156} bold fill={INK} size={15}>{`${nf(b.control.values[i]!, b.control.digits, lang)}`}</T></g>;
    case "eau": {
      const y = 116 - m * 34;
      return <g><path d={`M92 ${y}H208V178q0 8 -8 8H100q-8 0 -8 -8z`} fill={WATER} /><rect x={132} y={y - 36 + f * 44} width={36} height={36} rx={4} fill={SUN} stroke={INK} strokeWidth={2.5} /><path d={`M150 6V${y - 36 + f * 44}`} stroke={MUTE} strokeWidth={2} /><path d="M86 56h6V178q0 10 10 10h96q10 0 10 -10V56h6" fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" /><path d={Array.from({ length: 11 }, (_, k) => `M196 ${174 - k * 11}h12`).join("")} stroke={INK} strokeWidth={1.6} /></g>;
    }
    case "resonance": {
      const A = 8 + m * 62;
      return <g><path d="M30 100H290" stroke={LINE} strokeWidth={2} /><path d={`M30 100Q95 ${100 - A} 160 100T290 100`} fill="none" stroke={CLAY} strokeWidth={4} strokeLinecap="round" /><path d={`M30 100Q95 ${100 + A} 160 100T290 100`} fill="none" stroke={CLAY} strokeWidth={2} strokeDasharray="5 5" opacity={0.6} /><path d="M30 78v44M290 78v44" stroke={INK} strokeWidth={6} strokeLinecap="round" /></g>;
    }
    case "chauffe": {
      const y = 126 - m * 82;
      return <g><path d="M96 90H188V176q0 8 -8 8H104q-8 0 -8 -8z" fill={WATER} /><path d="M90 66h6V176q0 10 10 10h72q10 0 10 -10V66h6" fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" /><path d="M112 168q8 -10 16 0t16 0t16 0t12 0" fill="none" stroke={f > 0 ? "#d5493b" : MUTE} strokeWidth={5} strokeLinecap="round" /><rect x={222} y={26} width={16} height={134} rx={8} fill="#fff" stroke={INK} strokeWidth={3} /><circle cx={230} cy={166} r={13} fill="#d5493b" stroke={INK} strokeWidth={3} /><rect x={226} y={y} width={8} height={162 - y} rx={4} fill="#d5493b" /><path d={Array.from({ length: 11 }, (_, k) => `M242 ${150 - k * 11}h8`).join("")} stroke={MUTE} strokeWidth={1.5} /></g>;
    }
    case "photo": {
      const hue = 0 + f * 270;
      return <g><rect x={62} y={52} width={190} height={96} rx={44} fill="var(--color-ndop-50)" stroke={INK} strokeWidth={3} /><path d="M92 74v52" stroke={INK} strokeWidth={8} strokeLinecap="round" /><path d="M222 74v52" stroke={MUTE} strokeWidth={5} strokeLinecap="round" /><path d="M20 28q10 -10 18 0t18 6t18 8l16 22" fill="none" stroke={`hsl(${hue} 80% 45%)`} strokeWidth={4} strokeLinecap="round" />{Array.from({ length: Math.round(m * 6) }, (_, k) => <circle key={k} cx={112 + k * 18} cy={84 + (k % 3) * 16} r={5} fill="#2e62b8" />)}</g>;
    }
    case "plan": {
      const L = 16 + f * 70;
      return <g><path d="M20 150H300" stroke={INK} strokeWidth={4} strokeLinecap="round" /><rect x={90} y={104} width={64} height={40} rx={6} fill={SUN} stroke={INK} strokeWidth={3} /><circle cx={106} cy={146} r={6} fill="#fff" stroke={INK} strokeWidth={3} /><circle cx={138} cy={146} r={6} fill="#fff" stroke={INK} strokeWidth={3} />{f > 0 ? <path d={`M154 124h${L}m-10 -7l10 7l-10 7`} fill="none" stroke={CLAY} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /> : null}{m > 0 ? <path d={`M${84 - m * 40} 112h${m * 34}M${84 - m * 48} 126h${m * 42}`} stroke={MUTE} strokeWidth={2.5} strokeLinecap="round" /> : null}</g>;
    }
    case "echo": {
      const x = 130 + f * 130;
      return <g><path d="M20 160H300" stroke={INK} strokeWidth={3} /><circle cx={50} cy={104} r={10} fill={SUN} stroke={INK} strokeWidth={2.5} /><path d="M50 114v28l-10 18M50 142l10 18M50 124h20" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" /><path d={`M${x} 160V50q6 -14 20 -8t24 6V160z`} fill={MUTE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" /><path d="M80 116q6 -10 0 -20M92 122q10 -16 0 -32" fill="none" stroke={CLAY} strokeWidth={3} strokeLinecap="round" /><path d={`M100 92H${x - 8}m-8 -6l8 6l-8 6M${x - 8} 122H100m8 -6l-8 6l8 6`} fill="none" stroke={CLAY} strokeWidth={2} strokeDasharray="6 5" /></g>;
    }
    default: {
      const v = b.reads[0]!.values, c = b.control.values, lo = Math.min(0, ...v), hi = Math.max(...v), x = (k: number) => 40 + mix(c, k) * 250, y = (u: number) => 170 - ((u - lo) / (hi - lo || 1)) * 146;
      return <g><path d="M40 14V170H302" fill="none" stroke={INK} strokeWidth={2.5} /><path d={v.map((u, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(u).toFixed(1)}`).join("")} fill="none" stroke={CLAY} strokeWidth={3} /><path d={`M${x(i)} 170V${y(v[i]!)}H40`} fill="none" stroke={MUTE} strokeWidth={2} strokeDasharray="5 4" /><circle cx={x(i)} cy={y(v[i]!)} r={6} fill={SUN} stroke={INK} strokeWidth={2.5} /></g>;
    }
  }
}

/** Une expérience à mener : on règle, on observe, on note ses mesures, puis on conclut avec l'appareil du bas. */
export function LabBoard({ board: b, value, onChange, disabled, lang, review }: LabProps<"lab">) {
  // après une erreur, le montage se place au bon endroit : la couleur qui bascule, ou le réglage qu'il fallait trouver
  const t = useT().answer.labo, last = b.control.values.length - 1, [i0, setI] = useState(0), same = b.control.unit === b.answer.unit && b.control.unit !== "", goal = review && !review.correct ? b.answer.min + Number(review.solution) * b.answer.step : null, i = goal === null ? i0 : b.flip ? b.flip.at : same ? b.control.values.reduce((best, x, j) => (Math.abs(x - goal) < Math.abs(b.control.values[best]! - goal) ? j : best), 0) : i0, [notes, setNotes] = useState<number[]>([]);
  const k = /^\d+$/.test(value) ? clamp(Number(value), 0, b.answer.n) : b.answer.start, set = (x: number) => setI(clamp(x, 0, last));
  const say = (c: { values: number[]; digits: number; unit: string }, j: number) => `${nf(c.values[j]!, c.digits, lang)}${c.unit ? ` ${c.unit}` : ""}`;
  return (
    <Board help={t.labHelp} disabled={disabled} name="experience" review={review}>
      <div className="space-y-2.5 rounded-2xl border-2 border-ndop-200 bg-white p-3">
        <svg viewBox={`0 0 ${W} 200`} className="mx-auto block w-full max-w-sm" aria-hidden><Bench b={b} i={i} f={i / last} m={b.reads[0] ? mix(b.reads[0].values, i) : i / last} lang={lang} /></svg>
        {review ? <p className="text-center text-sm font-semibold text-encre-2">{b.control.label} : <span className="font-display text-base font-bold text-encre">{say(b.control, i)}</span></p> : <div className="flex items-center gap-2">
          <button type="button" className={btn} disabled={disabled || i === 0} onClick={() => set(i - 1)} aria-label={t.less(b.control.label, 1)}>−</button>
          <label className="min-w-0 flex-1 text-center text-sm font-semibold text-encre-2">
            <span>{b.control.label} : <span className="font-display text-base font-bold text-encre">{say(b.control, i)}</span></span>
            <input type="range" min={0} max={last} value={i} disabled={disabled} onChange={(e) => set(Number(e.target.value))} aria-valuetext={say(b.control, i)} className={cn("mt-1 block h-8 w-full accent-laterite-500", focusable)} data-reglage />
          </label>
          <button type="button" className={btn} disabled={disabled || i === last} onClick={() => set(i + 1)} aria-label={t.more(b.control.label, 1)}>+</button>
        </div>}
        {b.flip ? <p aria-live="polite" className="flex items-center justify-center gap-2 text-sm text-encre-2"><span aria-hidden className="size-5 rounded-full border-2 border-encre-3" style={{ background: i >= b.flip.at ? b.flip.after : b.flip.before }} />{i >= b.flip.at ? t.flipped : t.notFlipped}</p> : null}
        {b.reads.length ? (
          <div className="flex flex-wrap items-center justify-center gap-2" aria-live="polite">
            {b.reads.map((r) => <p key={r.label} className="rounded-xl bg-ndop-800 px-3 py-1.5 text-sm text-white">{r.label} <b className="ml-1 font-mono text-base">{say(r, i)}</b></p>)}
            {review ? null : <button type="button" disabled={disabled || notes.includes(i) || notes.length >= 6} onClick={() => setNotes([...notes, i].sort((x, y) => x - y))} className="min-h-11 rounded-xl border-2 border-ndop-300 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800 disabled:opacity-40">{t.note}</button>}
          </div>
        ) : null}
        {notes.length ? (
          <div className="overflow-x-auto"><table className="mx-auto text-sm">
            <tbody>{[b.control, ...b.reads].map((r) => <tr key={r.label}><th scope="row" className="py-1 pr-3 text-left font-semibold text-encre-2">{r.label}{r.unit ? ` (${r.unit})` : ""}</th>{notes.map((j) => <td key={j} className="border-l border-trait px-2.5 py-1 text-right font-mono">{nf(r.values[j]!, r.digits, lang)}</td>)}</tr>)}</tbody>
          </table></div>
        ) : null}
      </div>
      <p className="text-sm font-semibold text-encre-2">{t.conclude}</p>
      <DialFace g={b.answer} k={k} lang={lang} disabled={disabled} review={review} {...(review ? { good: Number(review.solution) } : {})} onSet={(x) => onChange(String(x))} />
    </Board>
  );
}
