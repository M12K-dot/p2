"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Icon } from "@/components/icons";
import { MathText } from "./math-text";
import { Plane, planeHeight } from "./figure";
import { keepSeen, memoryStart, takeBack, touchCard, type MemoryState } from "@/lib/memory-board";

/**
 * Réponses qui se jouent : relier des cartes, trier dans des paniers, ranger,
 * placer un point. Tout se fait en touchant (ou au clavier) ; pas de
 * glisser-déposer, difficile sur un petit téléphone. Chaque composant produit
 * exactement la réponse que le correcteur attend.
 */
type Choice = { id: string; label: string };
type Part = { id: string; label: string; choices: Choice[] };

/** Couleurs des liens : fond, bord. Le numéro répète l'information pour les daltoniens. */
const LINK = ["bg-ndop-100 border-ndop-500", "bg-soleil-100 border-soleil-500", "bg-laterite-100 border-laterite-500", "bg-kola-100 border-kola-500", "bg-craie-2 border-encre-3", "bg-piment-50 border-piment-500"];
const card = "relative flex min-h-13 w-full items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-[0.98rem] font-semibold leading-snug transition-[transform,background-color,border-color] duration-150 disabled:cursor-default enabled:active:scale-[0.98]";

function Tag({ n }: { n: number }) {
  return <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-encre font-display text-xs font-bold text-white">{n}</span>;
}

/** Résultat par carte, une fois corrigé : juste, faux, ou rien tant qu'on joue. */
export type Marks = Record<string, boolean> | undefined;
type CardsProps = { parts: Part[]; values: Record<string, string>; onChange: (v: Record<string, string>) => void; disabled: boolean; marks?: Marks };

function Verdict({ ok }: { ok: boolean }) {
  const t = useT().correction;
  return <span role="img" aria-label={ok ? t.markRight : t.markWrong} className={cn("ml-auto grid size-6 shrink-0 place-items-center rounded-full text-white", ok ? "bg-kola-500" : "bg-laterite-500")}><Icon name={ok ? "juste" : "faux"} size={13} /></span>;
}

/**
 * Cartes mémo : les questions sont visibles, les réponses face cachée. L'élève
 * cherche d'abord de tête, puis retourne une carte et décide si c'est la bonne.
 * Rien n'est corrigé avant l'envoi du plateau entier.
 *
 * Une seule face est dessinée à la fois (pas de retournement 3D) ; la décision
 * se prend juste au-dessus des cartes, là où l'œil se trouve.
 */
export function MemoryAnswer({ parts, values, onChange, disabled, marks }: CardsProps) {
  const t = useT().answer;
  const ids = parts.map((p) => p.id);
  const [state, setState] = useState(() => memoryStart(ids, values));
  const rights = parts[0]?.choices ?? [];
  const labelOf = (id: string | undefined) => rights.find((r) => r.id === id)?.label ?? "";
  const cue = parts.find((p) => p.id === state.picked);
  const apply = (r: { values: Record<string, string>; state: MemoryState }) => { onChange(r.values); setState(r.state); };
  const small = "inline-flex min-h-11 items-center gap-2 rounded-2xl px-4 py-2 text-left font-semibold";
  return (
    <fieldset disabled={disabled} className="space-y-4">
      <legend className="mb-2 text-sm text-encre-2">{t.memoryHelp}</legend>
      <ul className="grid gap-2 sm:grid-cols-2">
        {parts.map((p, i) => {
          const linked = !!values[p.id];
          return (
            <li key={p.id}>
              <button type="button" aria-pressed={state.picked === p.id} onClick={() => setState({ picked: p.id, seen: state.seen })} data-jeu="gauche"
                aria-label={`${p.label}${linked ? `, ${t.linkedTo(labelOf(values[p.id]))}` : ""}`}
                className={cn(card, linked ? LINK[i % LINK.length] : "border-trait bg-white enabled:hover:border-ndop-300", state.picked === p.id && !disabled && "outline-3 outline-offset-2 outline-soleil-400")}>
                <Tag n={i + 1} /><span className="min-w-0 break-words"><MathText>{p.label}</MathText></span>{marks && p.id in marks ? <Verdict ok={marks[p.id]!} /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {disabled ? null : (
        <div className="flex min-h-14 flex-wrap items-center gap-2" aria-live="polite">
          {state.seen && cue ? (
            <>
              <button type="button" onClick={() => apply(keepSeen(ids, values, state))} data-jeu="garder" className={cn(small, "bg-kola-500 text-white hover:bg-kola-600")}><Icon name="juste" size={17} /><span className="min-w-0 break-words">{t.keepCard} <MathText>{cue.label}</MathText></span></button>
              <button type="button" onClick={() => setState({ ...state, seen: null })} className={cn(small, "border-2 border-trait bg-white hover:border-ndop-400")}><Icon name="retourner" size={17} />{t.turnBack}</button>
            </>
          ) : cue && values[cue.id] ? (
            <>
              <p className="min-w-0 text-sm text-encre-3">{t.placedFor} <b className="text-encre"><MathText>{cue.label}</MathText></b></p>
              <button type="button" onClick={() => apply(takeBack(values, state))} data-jeu="retirer" className={cn(small, "border-2 border-trait bg-white hover:border-ndop-400")}><Icon name="retourner" size={17} />{t.removeCard}</button>
            </>
          ) : <p className="text-sm text-encre-3">{cue ? <>{t.thinkFirst} <b className="text-encre"><MathText>{cue.label}</MathText></b></> : t.allPlaced}</p>}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {rights.map((r, i) => {
          const o = parts.findIndex((p) => values[p.id] === r.id), up = o >= 0 || state.seen === r.id || disabled;
          return (
            <li key={r.id} className="grid">
              <button key={up ? "face" : "dos"} type="button" onClick={() => setState(touchCard(ids, values, state, r.id))} data-jeu="droite" data-face={up ? "visible" : "cachee"}
                aria-label={up ? `${r.label}${o >= 0 ? `, ${t.linkedTo(parts[o]!.label)}` : ""}` : t.hiddenCard(i + 1)}
                className={cn("grid min-h-24 w-full animate-carte place-items-center rounded-2xl border-3 px-2 py-2", up ? (o >= 0 ? LINK[o % LINK.length] : "border-soleil-500 bg-white") : "motif-ndop border-ndop-300")}>
                {up ? (
                  <span className="flex max-w-full items-center justify-center gap-1.5 text-center text-[0.930rem] leading-tight font-semibold">
                    {o >= 0 ? <Tag n={o + 1} /> : null}<span className="min-w-0 break-words hyphens-auto"><MathText>{r.label}</MathText></span>
                  </span>
                ) : <span aria-hidden className="grid size-10 rotate-45 place-items-center rounded-lg bg-soleil-400 font-display text-lg font-extrabold text-encre"><span className="-rotate-45">{i + 1}</span></span>}
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

export function PairsAnswer({ parts, values, onChange, disabled, marks }: CardsProps) {
  const t = useT().answer;
  const [picked, setPicked] = useState<string | null>(parts[0]?.id ?? null);
  const rights = parts[0]?.choices ?? [];
  const ownerOf = (r: string) => parts.findIndex((p) => values[p.id] === r);
  const link = (r: string) => {
    if (!picked) return;
    const next = { ...values };
    for (const p of parts) if (next[p.id] === r) next[p.id] = "";
    next[picked] = r;
    onChange(next);
    const free = parts.find((p) => p.id !== picked && !next[p.id]);
    setPicked(free?.id ?? null);
  };
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm text-encre-2">{t.pairsHelp}</legend>
      <div className="grid grid-cols-2 gap-3">
        <ul className="space-y-2">
          {parts.map((p, i) => {
            const linked = !!values[p.id];
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={picked === p.id} onClick={() => setPicked(p.id)} data-jeu="gauche"
                  aria-label={`${p.label}${linked ? `, ${t.linkedTo(rights.find((r) => r.id === values[p.id])?.label ?? "")}` : ""}`}
                  className={cn(card, linked ? LINK[i % LINK.length] : "border-trait bg-white enabled:hover:border-ndop-300", picked === p.id && !disabled && "outline-3 outline-offset-2 outline-soleil-400")}>
                  <Tag n={i + 1} /><span className="min-w-0"><MathText>{p.label}</MathText></span>{marks && p.id in marks ? <Verdict ok={marks[p.id]!} /> : null}
                </button>
              </li>
            );
          })}
        </ul>
        <ul className="space-y-2">
          {rights.map((r) => {
            const o = ownerOf(r.id);
            return (
              <li key={r.id}>
                <button type="button" onClick={() => link(r.id)} data-jeu="droite" aria-label={`${r.label}${o >= 0 ? `, ${t.linkedTo(parts[o]!.label)}` : ""}`}
                  className={cn(card, o >= 0 ? LINK[o % LINK.length] : "border-dashed border-ndop-300 bg-white enabled:hover:bg-ndop-50")}>
                  {o >= 0 ? <Tag n={o + 1} /> : null}<span className="min-w-0"><MathText>{r.label}</MathText></span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </fieldset>
  );
}

export function SortAnswer({ parts, values, onChange, disabled, marks }: CardsProps) {
  const t = useT().answer;
  const bins = parts[0]?.choices ?? [];
  const waiting = parts.filter((p) => !values[p.id]);
  const [picked, setPicked] = useState<string | null>(null);
  const hand = picked && parts.some((p) => p.id === picked) ? picked : waiting[0]?.id ?? null;
  const drop = (bin: string) => { if (!hand) return; onChange({ ...values, [hand]: bin }); setPicked(null); };
  const chip = (p: Part, inBin: boolean) => (
    <button key={p.id} type="button" aria-pressed={hand === p.id} onClick={() => { if (inBin) onChange({ ...values, [p.id]: "" }); setPicked(p.id); }}
      aria-label={inBin ? t.takeBack(p.label) : p.label}
      className={cn("inline-flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-[0.98rem] font-semibold transition-transform enabled:active:scale-95", marks && p.id in marks ? (marks[p.id] ? "border-kola-500 bg-kola-50" : "border-laterite-500 bg-laterite-50") : "bg-white", marks ? "" : hand === p.id && !disabled ? "border-soleil-500 outline-3 outline-soleil-400/60" : "border-ndop-200 enabled:hover:border-ndop-400")}>
      <span className="min-w-0"><MathText>{p.label}</MathText></span>{marks && p.id in marks ? <Verdict ok={marks[p.id]!} /> : null}
    </button>
  );
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.sortHelp}</legend>
      <div className="flex min-h-13 flex-wrap gap-2" aria-label={t.cardsLeft(waiting.length)}>{waiting.length ? waiting.map((p) => chip(p, false)) : <p className="self-center text-sm text-encre-3">{t.allPlaced}</p>}</div>
      <div className={cn("grid gap-3", bins.length > 2 ? "sm:grid-cols-3" : "grid-cols-2")}>
        {bins.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-2xl border-2 border-ndop-300 bg-craie">
            <button type="button" onClick={() => drop(b.id)} data-jeu="panier" disabled={disabled || !hand} className="flex w-full items-center justify-between gap-2 bg-ndop-700 px-3 py-2.5 text-left font-semibold text-white enabled:hover:bg-ndop-600">
              <span><MathText>{b.label}</MathText></span>
              <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h14l-1.6 8H4.6ZM6 9l3-6M14 9l-3-6" /></svg>
            </button>
            <div className="flex min-h-16 flex-wrap content-start gap-2 p-2.5">{parts.filter((p) => values[p.id] === b.id).map((p) => chip(p, true))}</div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function OrderAnswer({ choices, value, onChange, disabled }: { choices: Choice[]; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const t = useT().answer;
  const placed = value ? value.split(",") : [], left = choices.filter((c) => !placed.includes(c.id));
  const label = (id: string) => choices.find((c) => c.id === id)?.label ?? id;
  // Des étapes rédigées se lisent l'une sous l'autre ; des nombres, sur une ligne.
  if (choices.some((c) => c.label.length > 18)) return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.stepsHelp}</legend>
      <ol className="space-y-2">
        {choices.map((_, i) => {
          const id = placed[i];
          return (
            <li key={i}>
              {id ? (
                <button type="button" onClick={() => onChange(placed.filter((x) => x !== id).join(","))} aria-label={t.takeBack(label(id))}
                  className="flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 border-ndop-500 bg-ndop-50 px-3 py-2 text-left leading-snug font-semibold enabled:hover:border-laterite-500">
                  <Tag n={i + 1} /><span className="min-w-0"><MathText>{label(id)}</MathText></span>
                </button>
              ) : <span className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-dashed border-trait px-3 text-sm text-encre-3"><span className="grid size-6 place-items-center rounded-full bg-craie-2 font-display text-xs font-bold">{i + 1}</span>{i === placed.length ? t.nextStep : ""}</span>}
            </li>
          );
        })}
      </ol>
      <div className="grid gap-2" aria-label={t.cardsLeft(left.length)}>
        {left.length ? left.map((c) => (
          <button key={c.id} type="button" data-jeu="etape" onClick={() => onChange([...placed, c.id].join(","))}
            className="min-h-12 rounded-2xl border-2 border-soleil-500 bg-soleil-100 px-4 py-2 text-left leading-snug font-semibold transition-transform enabled:hover:bg-soleil-300 enabled:active:scale-[0.980]"><MathText>{c.label}</MathText></button>
        )) : <p className="text-sm text-encre-3">{t.allPlaced}</p>}
      </div>
    </fieldset>
  );
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.orderHelp}</legend>
      <ol className="flex flex-wrap items-stretch gap-2">
        {choices.map((_, i) => {
          const id = placed[i];
          return (
            <li key={i} className="min-w-18 flex-1">
              {id ? (
                <button type="button" onClick={() => onChange(placed.filter((x) => x !== id).join(","))} aria-label={t.takeBack(label(id))}
                  className="flex h-full min-h-14 w-full flex-col items-center justify-center rounded-2xl border-2 border-ndop-500 bg-ndop-50 px-2 py-1.5 font-semibold enabled:hover:border-laterite-500">
                  <span className="text-[0.7rem] font-bold text-ndop-600">{i + 1}</span><MathText>{label(id)}</MathText>
                </button>
              ) : <span className="grid h-full min-h-14 place-items-center rounded-2xl border-2 border-dashed border-trait font-display font-bold text-encre-3">{i + 1}</span>}
            </li>
          );
        })}
      </ol>
      <div className="flex min-h-12 flex-wrap gap-2" aria-label={t.cardsLeft(left.length)}>
        {left.length ? left.map((c) => (
          <button key={c.id} type="button" data-jeu="etape" onClick={() => onChange([...placed, c.id].join(","))}
            className="min-h-12 rounded-2xl border-2 border-soleil-500 bg-soleil-100 px-4 font-semibold transition-transform enabled:hover:bg-soleil-300 enabled:active:scale-95"><MathText>{c.label}</MathText></button>
        )) : <p className="self-center text-sm text-encre-3">{t.allPlaced}</p>}
      </div>
    </fieldset>
  );
}

type Grid = { xmin: number; xmax: number; ymin: number; ymax: number };
const minus = (n: number) => String(n).replace("-", "−");

export function PointAnswer({ grid, value, onChange, disabled }: { grid: Grid; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const t = useT().answer, id = useId();
  const m = /^(-?\d+);(-?\d+)$/.exec(value), p = m ? { x: Number(m[1]), y: Number(m[2]) } : null;
  const W = 340, H = planeHeight(grid, W), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const set = (x: number, y: number) => onChange(`${clamp(x, grid.xmin, grid.xmax)};${clamp(y, grid.ymin, grid.ymax)}`);
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H;
    set(Math.round(grid.xmin + ((px - 14) / (W - 28)) * (grid.xmax - grid.xmin)), Math.round(grid.ymax - ((py - 14) / (H - 28)) * (grid.ymax - grid.ymin)));
  };
  const step = (axis: "x" | "y", d: number) => { const q = p ?? { x: 0, y: 0 }; set(q.x + (axis === "x" ? d : 0), q.y + (axis === "y" ? d : 0)); };
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.pointHelp}</legend>
      <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={pick} aria-hidden data-jeu="grille" className={cn("mx-auto block w-full max-w-md touch-manipulation rounded-2xl border-2 border-ndop-200 bg-white", !disabled && "cursor-crosshair")}>
        <Plane {...grid} w={W}>
          {(sx, sy) => p ? (
            <>
              <path d={`M${sx(p.x)} ${sy(0)}V${sy(p.y)}H${sx(0)}`} fill="none" stroke="var(--color-laterite-500)" strokeWidth={2} strokeDasharray="5 4" />
              <circle cx={sx(p.x)} cy={sy(p.y)} r={8} fill="var(--color-soleil-400)" stroke="var(--color-ndop-700)" strokeWidth={3} />
            </>
          ) : null}
        </Plane>
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {(["x", "y"] as const).map((axis) => (
          <div key={axis} className="flex items-center gap-2" role="group" aria-labelledby={`${id}-${axis}`}>
            <span id={`${id}-${axis}`} className="font-display text-lg font-bold text-ndop-700">{axis} =</span>
            <button type="button" onClick={() => step(axis, -1)} aria-label={t.less(axis)} className="grid size-10 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold enabled:hover:border-ndop-400">−</button>
            <output className="min-w-8 text-center font-mono text-lg font-semibold" aria-live="polite">{p ? minus(p[axis]) : "?"}</output>
            <button type="button" onClick={() => step(axis, 1)} aria-label={t.more(axis)} className="grid size-10 place-items-center rounded-xl border-2 border-trait bg-white text-lg font-bold enabled:hover:border-ndop-400">+</button>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
