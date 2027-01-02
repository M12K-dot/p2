"use client";

import { useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { MathText } from "../math-text";
import { Icon } from "@/components/icons";
import { Board, Pic, Twins, chip as chipCls, wantOf, type LabProps } from "./parts";

const read = (v: string) => new Map(v.split(";").filter(Boolean).map((p) => { const [k = "", c = ""] = p.split("="); return [k, c.split(",").filter(Boolean)] as const; }));
const write = (m: Map<string, string[]>) => [...m].filter(([, c]) => c.length).map(([k, c]) => `${k}=${c.join(",")}`).join(";");

/** Étiquettes à glisser dans des zones ou sur un dessin. Toucher l'étiquette, puis la zone, marche aussi. */
export function PlaceBoard({ review, ...p }: LabProps<"place">) {
  // sur un dessin, une zone n'a la place que d'un mot : le bon schéma se montre à côté ; dans des paniers, tout se corrige sur place
  const want = wantOf(review), inZones = p.board.spots.every((s) => s.w <= 1 && s.h <= 1);
  return want === null || inZones ? <Placing {...p} {...(review ? { review } : {})} /> : <Twins name="etiquettes" mine={<Placing {...p} bare />} right={<Placing {...p} value={want} bare />} />;
}
function Placing({ board: b, value, onChange, disabled, review, bare }: LabProps<"place">) {
  const wanted = wantOf(review), want = wanted === null ? null : read(wanted), tb = useT().answer.board;
  const t = useT().answer.labo, placed = read(value), used = new Set([...placed.values()].flat());
  const [held, setHeld] = useState<string | null>(null), [ghost, setGhost] = useState<{ id: string; x: number; y: number; over: string | null } | null>(null);
  const drag = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const chipOf = (id: string) => b.chips.find((c) => c.id === id)!, spotOf = (id: string) => b.spots.find((s) => s.id === id)!;
  const zones = b.spots.every((s) => s.w <= 1 && s.h <= 1);
  const put = (id: string, spot: string | null) => {
    const next = new Map([...placed].map(([k, c]) => [k, b.reuse ? [...c] : c.filter((x) => x !== id)]));
    if (spot) next.set(spot, spotOf(spot).many ? [...(next.get(spot) ?? []).filter((x) => x !== id), id] : [id]);
    onChange(write(next)); setHeld(null);
  };
  const clear = (spot: string, id: string) => { const next = new Map(placed); next.set(spot, (placed.get(spot) ?? []).filter((x) => x !== id)); onChange(write(next)); };
  const zoneAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? null;
  const grip = (id: string) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => { if (disabled) return; drag.current = { id, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current; if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
      d.moved = true; setGhost({ id: d.id, x: e.clientX, y: e.clientY, over: zoneAt(e.clientX, e.clientY) });
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => { const d = drag.current; if (d?.moved) { const z = zoneAt(e.clientX, e.clientY); if (z === "0") put(d.id, null); else if (z) put(d.id, z); } setGhost(null); },
    onPointerCancel: () => { drag.current = null; setGhost(null); },
  });
  /** Le clic qui suit un glisser ne compte pas comme un toucher. */
  const tap = (f: () => void) => () => { const d = drag.current; drag.current = null; if (!d?.moved) f(); };
  const face = (id: string, small = false) => { const c = chipOf(id); return <>{c.color ? <span aria-hidden className={cn("shrink-0 rounded-md border border-encre-3", small ? "size-4" : "size-6")} style={{ background: c.color }} /> : null}<span className="min-w-0 break-words"><MathText>{c.label}</MathText></span></>; };
  const lit = (spot: string) => !disabled && (ghost ? ghost.over === spot : held !== null);
  const tray = b.chips.filter((c) => b.reuse || !used.has(c.id));

  return (
    <Board help={b.text ? t.trousHelp : t.placeHelp} disabled={disabled} name="etiquettes" review={review} bare={bare}>
      {b.text !== undefined ? (
        <div className="space-y-2 rounded-2xl border-2 border-ndop-200 bg-white px-3 py-3 text-[1.02rem] leading-[2.9rem] text-encre sm:px-4">
          {b.text.split("\n").map((row, k) => <p key={k}>{row.split(/(\{\d\})/).map((part, j) => {
            const id = /^\{(\d)\}$/.exec(part)?.[1], n = id ? b.spots.findIndex((s) => s.id === id) + 1 : 0;
            if (!id) return <MathText key={j}>{part}</MathText>;
            const got = placed.get(id)?.[0], good = want?.get(id)?.[0], wrong = good !== undefined && good !== got, name = t.hole(n);
            return (
              <span key={j} className="whitespace-nowrap">
                <button type="button" data-zone={id} disabled={disabled} onClick={() => (held ? put(held, id) : got ? clear(id, got) : undefined)}
                  aria-label={held ? t.putIn(chipOf(held).label, name) : got ? `${name}, ${chipOf(got).label}` : name}
                  className={cn("mx-0.5 inline-flex min-h-10 max-w-full items-center justify-center whitespace-normal rounded-xl border-2 px-2.5 align-middle text-[0.98rem] font-bold leading-tight", got ? "" : "min-w-20", lit(id) ? "border-soleil-500 bg-soleil-100" : !got ? "border-dashed border-ndop-400 bg-ndop-50 text-ndop-700" : wrong ? "border-laterite-500 text-laterite-700 line-through decoration-2" : review ? "border-kola-500 bg-kola-50 text-kola-700" : "border-ndop-500 bg-ndop-50 text-ndop-800")}>
                  {got ? <MathText>{chipOf(got).label}</MathText> : <span aria-hidden className="text-sm">{n}</span>}
                </button>
                {wrong && good ? <span data-bonne className="mx-0.5 inline-flex min-h-10 items-center rounded-xl border-2 border-kola-500 bg-kola-500 px-2.5 align-middle text-[0.98rem] font-bold leading-tight text-white"><span className="sr-only">{tb.right} </span><MathText>{chipOf(good).label}</MathText></span> : null}
              </span>
            );
          })}</p>)}
        </div>
      ) : zones ? (
        <div className={cn("grid gap-2", b.spots.length > 1 && (b.spots[0]!.many ? "sm:grid-cols-2" : ""))}>
          {b.spots.map((s) => {
            const inside = placed.get(s.id) ?? [], should = want?.get(s.id) ?? [], missing = want ? should.filter((id) => !inside.includes(id)) : [], ok = (id: string) => (review ? review.correct || should.includes(id) : null);
            return (
              <div key={s.id} data-zone={s.id} className={cn("rounded-2xl border-2 border-dashed p-2 transition-colors", lit(s.id) ? "border-soleil-500 bg-soleil-100" : "border-ndop-300 bg-ndop-50", !s.many && "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-2")}>
                <button type="button" disabled={disabled || held === null} onClick={() => held && put(held, s.id)} className="block w-full rounded-lg px-1 py-1 text-left font-bold text-ndop-800 disabled:cursor-default" aria-label={held ? t.putIn(chipOf(held).label, s.label) : s.label}>
                  <MathText>{s.label}</MathText>
                </button>
                <ul className={cn("flex min-h-11 flex-wrap items-center gap-1.5", !s.many && "justify-end")} onClick={() => { if (held && !disabled) put(held, s.id); }}>
                  {inside.map((id) => (
                    <li key={id}><button type="button" {...grip(id)} onClick={(e) => { e.stopPropagation(); tap(() => (held && held !== id ? put(held, s.id) : clear(s.id, id)))(); }} aria-label={t.takeBack(chipOf(id).label)} className={cn(chipCls, "touch-none bg-white", ok(id) === null ? "border-ndop-500 shadow-sm" : ok(id) ? "border-kola-500" : "border-laterite-500 text-laterite-700 line-through decoration-2")}>{face(id)}{ok(id) ? <Icon name="juste" size={14} /> : null}</button></li>
                  ))}
                  {missing.map((id) => <li key={`b${id}`} data-bonne className={cn(chipCls, "border-kola-500 bg-kola-500 text-white")}><span className="sr-only">{tb.right} </span>{face(id)}</li>)}
                  {!inside.length && !missing.length ? <li aria-hidden className="px-1 text-sm text-encre-3">{t.empty}</li> : null}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="relative mx-auto w-full max-w-md" style={{ containerType: "inline-size" }}>
          <svg viewBox={`0 0 ${b.w} ${b.h}`} className={cn(svgPlain)} aria-hidden><Pic shapes={b.pic} /></svg>
          {b.spots.map((s, i) => {
            const id = placed.get(s.id)?.[0], c = id ? chipOf(id) : null;
            return (
              <button key={s.id} type="button" data-zone={s.id} disabled={disabled} onClick={() => (held ? put(held, s.id) : id ? clear(s.id, id) : undefined)}
                aria-label={held ? t.putIn(chipOf(held).label, s.label || t.spot(i + 1)) : `${s.label || t.spot(i + 1)}${c ? `, ${c.label}` : ""}`}
                style={{ left: `${(s.x / b.w) * 100}%`, top: `${(s.y / b.h) * 100}%`, width: `${(s.w / b.w) * 100}%`, height: `${(s.h / b.h) * 100}%`, ...(c?.color ? { background: c.color } : {}), ...(c && !c.color ? fit(c.label, s, b.w) : {}) }}
                className={cn("absolute grid place-items-center overflow-hidden rounded-lg border-2 text-center text-[0.72rem] font-bold leading-tight sm:text-xs", lit(s.id) ? "border-soleil-500 bg-soleil-100" : c && review ? "border-kola-500 bg-white" : c ? "border-ndop-500 bg-white" : "border-dashed border-ndop-400 bg-white/85 text-ndop-700")}>
                {c ? (c.color ? <span className="sr-only">{c.label}</span> : <MathText>{c.label}</MathText>) : s.label || i + 1}
              </button>
            );
          })}
        </div>
      )}
      {review || bare ? null : <div data-zone="0" className={cn("min-h-14 rounded-2xl p-1.5", ghost?.over === "0" && "bg-craie-2")}>
        {tray.length ? (
          <ul className="flex flex-wrap gap-2">
            {tray.map((c) => (
              <li key={c.id}><button type="button" {...grip(c.id)} onClick={tap(() => setHeld(held === c.id ? null : c.id))} aria-pressed={held === c.id} data-etiquette={c.id}
                className={cn(chipCls, "touch-none cursor-grab bg-white active:cursor-grabbing", held === c.id ? "border-soleil-500 bg-soleil-100" : "border-trait enabled:hover:border-ndop-400", ghost?.id === c.id && "opacity-40")}>{face(c.id)}</button></li>
            ))}
          </ul>
        ) : disabled ? null : <p className="px-1 py-2 text-sm text-encre-3">{t.allPlaced}</p>}
      </div>}
      {ghost ? <div aria-hidden className={cn(chipCls, "pointer-events-none fixed z-50 max-w-60 -translate-x-1/2 -translate-y-full border-soleil-500 bg-white shadow-lg")} style={{ left: ghost.x, top: ghost.y - 6 }}>{face(ghost.id)}</div> : null}
    </Board>
  );
}
/** Le mot posé tient dans sa case : sur une ligne, ou deux si la case est haute, sans jamais dépasser. */
function fit(label: string, s: { w: number; h: number }, w: number) {
  const lines = s.h >= 34 && label.length > 24 ? 2 : 1, chars = Math.max(4, lines === 2 ? Math.max(Math.ceil(label.length / 2) + 4, ...label.split(" ").map((x) => x.length)) : label.length);
  return { fontSize: `min(0.8rem, ${((((s.w - 9) / w) * 100) / (chars * 0.56)).toFixed(2)}cqw)`, ...(lines === 1 && !label.includes("$") ? { whiteSpace: "nowrap" as const } : {}) };
}
const svgPlain = "block w-full select-none rounded-2xl border-2 border-ndop-200 bg-white";
