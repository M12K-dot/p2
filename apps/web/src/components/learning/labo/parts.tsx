"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import type { LabView } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Icon } from "@/components/icons";
import { Legend } from "../board-kit";

/** Pièces communes aux plateaux de physique et de chimie : couleurs, dessins en données, boutons, glisser. */
export type Lang = "fr" | "en";
export type View<K extends LabView["kind"]> = Extract<LabView, { kind: K }>;
/** Reçu seulement après la réponse : la bonne construction, écrite comme le plateau l'écrirait. */
export type LabReview = { correct: boolean; solution: string };
export type LabProps<K extends LabView["kind"]> = { board: View<K>; value: string; onChange: (v: string) => void; disabled: boolean; lang: Lang; review?: LabReview; /** Le dessin seul, sans consigne ni bouton (la seconde image d'une correction). */ bare?: boolean };
/** La bonne construction à dessiner, ou null tant qu'il n'y a rien à corriger. */
export const wantOf = (r: LabReview | undefined) => (r && !r.correct ? r.solution : null);
type Shape = NonNullable<View<"vect">["pic"]>[number];

export const INK = "var(--color-ndop-700)", SUN = "var(--color-soleil-400)", CLAY = "var(--color-laterite-500)", LEAF = "var(--color-kola-500)", MUTE = "var(--color-encre-3)", LINE = "var(--color-trait)", WATER = "#a9d3ee";
const TONES: Record<string, string> = { ink: INK, sun: SUN, clay: CLAY, leaf: LEAF, mute: MUTE, line: LINE, soft: "var(--color-ndop-100)", red: "#d5493b", blue: "#9ccbea", white: "#fff", none: "none" };
export const tone = (t: string | undefined, or = "none") => (t ? (TONES[t] ?? or) : or);
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const minus = (x: number | string) => String(x).replace(/-/g, "−");

/** Nombre écrit comme en classe : 12,5 et 1 200 en français, 12.5 et 1,200 en anglais. */
export function nf(x: number, digits: number, lang: Lang): string {
  const s = Math.abs(x).toFixed(digits), [i = "0", f] = s.split("."), g = i.length > 4 || lang === "en" ? i.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : " ") : i;
  return `${x < 0 && Number(s) !== 0 ? "−" : ""}${g}${f ? (lang === "en" ? "." : ",") + f : ""}`;
}

/** Dessin livré par le serveur sous forme de tracés et de textes, jamais de HTML. */
export function Pic({ shapes }: { shapes: readonly Shape[] }) {
  return shapes.map((s, i) => ("d" in s
    ? <path key={i} d={s.d} fill={tone(s.fill)} stroke={tone(s.stroke)} strokeWidth={s.w ?? 2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "6 5" : undefined} />
    : <text key={i} x={s.x} y={s.y} fontSize={s.size ?? 13} textAnchor={s.at ?? "middle"} fill={tone(s.tone, INK)} {...(s.halo ? { stroke: "#fff", strokeWidth: 3.5, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})} fontWeight={600} style={{ fontFamily: "var(--font-sans)" }}>{s.text}</text>));
}

export function T({ x, y, children, size = 12, at = "middle", fill = MUTE, bold = false }: { x: number; y: number; children: ReactNode; size?: number; at?: "start" | "middle" | "end"; fill?: string; bold?: boolean }) {
  return <text x={x} y={y} fontSize={size} textAnchor={at} fill={fill} fontWeight={bold ? 700 : 500} style={{ fontFamily: "var(--font-sans)" }}>{children}</text>;
}

export const btn = "grid min-h-11 min-w-11 place-items-center rounded-xl border-2 border-trait bg-white px-2 text-lg font-bold text-encre-2 enabled:hover:border-ndop-400 enabled:active:translate-y-0.5 disabled:opacity-40";
export const chip = "inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left text-[0.95rem] font-semibold leading-snug";
/** Cadre d'un dessin : neutre pendant le jeu, vert si c'est juste, rouge sinon. */
export const frame = (r?: { correct: boolean }) => cn("mx-auto block w-full max-w-md select-none rounded-2xl border-2 bg-white", !r ? "border-ndop-200" : r.correct ? "border-kola-500" : "border-laterite-300");
/** Couronne posée sur l'élément au clavier : visible aussi à l'intérieur d'un SVG. */
export const focusable = "outline-none focus-visible:[filter:drop-shadow(0_0_3px_var(--color-soleil-500))_drop-shadow(0_0_1px_var(--color-soleil-700))]";

export function Board({ help, disabled, name, review, bare, mine, right, children }: { help: string; disabled: boolean; name: string; review?: LabReview | undefined; bare?: boolean | undefined; /** Valeurs lues, écrites dans la légende. */ mine?: string; right?: string; children: ReactNode }) {
  const t = useT().answer.board;
  if (bare) return <div className="space-y-2">{children}</div>;
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3" data-jeu={name}>
      {review ? <legend className="sr-only">{review.correct ? t.right : `${t.yours}, ${t.right}`}</legend> : <legend className="mb-2 text-sm text-encre-2">{help}</legend>}
      {children}
      {review && !review.correct ? <Legend items={[{ color: CLAY, label: mine ? `${t.yours} : ${mine}` : t.yours, dash: true }, { color: LEAF, label: right ? `${t.right} : ${right}` : t.right }]} /> : null}
    </fieldset>
  );
}

/** Quand la bonne construction ne tient pas sur celle de l'élève (circuit, molécule), les deux dessins l'un sous l'autre. */
export function Twins({ name, mine, right }: { name: string; mine: ReactNode; right: ReactNode }) {
  const t = useT().answer.board;
  return (
    <div data-jeu={name} className="grid min-w-0 gap-3 sm:grid-cols-2">
      <section className="min-w-0 space-y-2 rounded-2xl border-3 border-laterite-300 bg-laterite-50 p-2"><p className="flex items-center gap-2 px-1 font-bold text-laterite-700"><Icon name="faux" size={15} />{t.yours}</p>{mine}</section>
      <section data-bonne className="min-w-0 space-y-2 rounded-2xl border-3 border-kola-500 bg-kola-50 p-2"><p className="flex items-center gap-2 px-1 font-bold text-kola-700"><Icon name="juste" size={17} />{t.right}</p>{right}</section>
    </div>
  );
}
/** Un nombre faux barré, suivi du bon. */
export function Fixed({ mine, right }: { mine: string; right: string }) {
  return <span className="inline-flex items-baseline gap-1.5 text-lg font-bold">{mine === right ? null : <s className="text-base text-laterite-600 decoration-2">{mine}</s>}<span className="text-kola-700" {...(mine === right ? {} : { "data-bonne": true })}>{right}</span></span>;
}

/** Compteur à deux boutons ; le nombre est annoncé quand il change. */
export function Stepper({ label, value, text, onStep, min = false, max = false, disabled, wide = false, children }: { label: string; value?: number; text: string; onStep: (d: 1 | -1) => void; min?: boolean; max?: boolean; disabled: boolean; wide?: boolean; children?: ReactNode }) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex items-center gap-1.5 rounded-2xl bg-craie p-1.5", wide && "w-full justify-between")}>
      <button type="button" className={btn} aria-label={`${label} −`} disabled={disabled || min} onClick={() => onStep(-1)} data-moins>−</button>
      <output aria-live="polite" data-value={value} className="min-w-10 text-center text-[0.98rem] font-bold text-encre">{children ?? text}</output>
      <button type="button" className={btn} aria-label={`${label} +`} disabled={disabled || max} onClick={() => onStep(1)} data-plus>+</button>
    </div>
  );
}

/** Position du doigt dans le repère du dessin (le SVG est mis à l'échelle par la page). */
export function at(e: PointerEvent<SVGSVGElement>, w: number, h: number) {
  const r = e.currentTarget.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
}
/** Glisser dans un SVG : `grab` dit ce qui est pris (null : rien), `drag` reçoit chaque nouvelle position. */
export function useDrag<K>(w: number, h: number, disabled: boolean, grab: (p: { x: number; y: number }) => K | null, drag: (k: K, p: { x: number; y: number }) => void) {
  const held = useRef<{ k: K } | null>(null);
  return {
    onPointerDown(e: PointerEvent<SVGSVGElement>) {
      if (disabled) return;
      const p = at(e, w, h), k = grab(p);
      if (k === null) return;
      held.current = { k }; e.currentTarget.setPointerCapture(e.pointerId); drag(k, p);
    },
    onPointerMove(e: PointerEvent<SVGSVGElement>) { if (held.current) drag(held.current.k, at(e, w, h)); },
    onPointerUp() { held.current = null; },
    onPointerCancel() { held.current = null; },
  };
}
export const ARROWS: Record<string, readonly [dx: number, dy: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
/** La bonne flèche, cernée de blanc pour se lire par-dessus tout le reste. */
export const GoodArrow = ({ d }: { d: string }) => <g data-bonne fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#fff" strokeWidth={8.5} /><path d={d} stroke={LEAF} strokeWidth={4.5} /></g>;
/** Flèche avec sa pointe, d'un point à l'autre. */
export function arrowPath(x1: number, y1: number, x2: number, y2: number, head = 9): string {
  if (Math.hypot(x2 - x1, y2 - y1) < 1) return "";
  const a = Math.atan2(y2 - y1, x2 - x1), p = (t: number) => `${(x2 - head * Math.cos(a + t)).toFixed(1)} ${(y2 - head * Math.sin(a + t)).toFixed(1)}`;
  return `M${x1} ${y1}L${x2} ${y2}M${p(0.45)}L${x2} ${y2}L${p(-0.45)}`;
}
