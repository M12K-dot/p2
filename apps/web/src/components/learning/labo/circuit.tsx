"use client";

import { useState } from "react";
import { GATES, solveCircuit, type CompKind, type Gate, type Placed } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Board, CLAY, INK, LINE, MUTE, SUN, T, focusable, frame, Twins, wantOf, type LabProps } from "./parts";

// ───────── montage ─────────

/** Symboles normalisés, dessinés de gauche à droite sur 50 de long. `on` : éclat d'une lampe, de 0 à 1. */
function Symbol({ kind, on = 0, turn = 0 }: { kind: CompKind; on?: number; /** Angle du montage : la lettre d'un appareil reste droite. */ turn?: number }) {
  const s = { stroke: INK, strokeWidth: 3, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const, letter = (c: string, fill = "#fff") => <><path d="M-25 0H-13M13 0H25" {...s} /><circle r={13} {...s} fill={fill} /><g transform={`rotate(${-turn})`}><T x={0} y={5} bold fill={INK} size={14}>{c}</T></g></>;
  switch (kind) {
    case "pile": return <><path d="M-25 0H-5M5 0H25M-5 -8V8" {...s} /><path d="M5 -16V16" {...s} /></>;
    case "lampe": return <>{on > 0.02 ? <circle r={13 + 9 * on} fill={SUN} opacity={0.25 + 0.5 * on} /> : null}<path d="M-25 0H-13M13 0H25" {...s} /><circle r={13} {...s} fill={on > 0.02 ? "var(--color-soleil-300)" : "#fff"} /><path d="M-9 -9L9 9M9 -9L-9 9" {...s} strokeWidth={2.5} /></>;
    case "res": return <><path d="M-25 0H-16M16 0H25" {...s} /><rect x={-16} y={-8} width={32} height={16} {...s} fill="#fff" /></>;
    case "amp": return letter("A"); case "volt": return letter("V"); case "moteur": return letter("M", on > 0.02 ? "var(--color-soleil-300)" : "#fff");
    case "inter": return <><path d="M-25 0H-13M13 0H25M-13 0H13" {...s} /><circle cx={-13} r={3.5} fill={INK} /><circle cx={13} r={3.5} fill={INK} /></>;
    case "ouvert": return <><path d="M-25 0H-13M13 0H25M-13 0L10 -14" {...s} /><circle cx={-13} r={3.5} fill={INK} /><circle cx={13} r={3.5} fill={INK} /></>;
    case "diode": return <><path d="M-25 0H-9M9 0H25M9 -10V10" {...s} /><path d="M-9 -10V10L9 0z" {...s} fill={INK} /></>;
    case "diodeR": return <g transform="scale(-1 1)"><Symbol kind="diode" /></g>;
    case "fil": return <path d="M-25 0H25" {...s} />;
  }
}

/** Le circuit est calculé à chaque pose : les lampes s'allument, ou pas, comme sur une vraie table. */
export function CircuitBoard({ review, ...p }: LabProps<"circuit">) {
  const want = wantOf(review);
  return want === null ? <Circuit {...p} {...(review ? { review } : {})} /> : <Twins name="circuit" mine={<Circuit {...p} bare />} right={<Circuit {...p} value={want} bare />} />;
}
function Circuit({ board: b, value, onChange, disabled, review, bare }: LabProps<"circuit">) {
  const t = useT().answer.labo, got = new Map(value.split(",").filter(Boolean).map((p) => p.split("=") as [string, string])), [held, setHeld] = useState<string | null>(b.palette[0]?.id ?? null);
  const left = (id: string) => (b.palette.find((p) => p.id === id)?.count ?? 0) - [...got.values()].filter((v) => v === id).length;
  const put = (slot: string) => {
    if (disabled) return;
    const next = new Map(got), here = next.get(slot);
    next.delete(slot);
    if (held && here !== held && left(held) > 0) next.set(slot, held);
    onChange([...next].map(([k, v]) => `${k}=${v}`).join(","));
  };
  const comp = (s: (typeof b.slots)[number]) => s.fixed ?? b.palette.find((p) => p.id === got.get(s.id)), placed: Placed[] = b.slots.flatMap((slot) => { const c = comp(slot); return c ? [{ slot, comp: c }] : []; });
  const pile = placed.some((p) => p.comp.kind === "pile"), sol = pile && placed.length > 1 ? solveCircuit(placed) : null, short = !!sol && placed.some((p) => p.comp.kind === "pile" && Math.abs(sol.get(p.slot.id)?.i ?? 0) > 1e4);
  const glow = (id: string) => { const x = sol?.get(id); return !x || short ? 0 : Math.min(1, Math.sqrt(Math.abs(x.u * x.i)) / 1.5 + (Math.abs(x.i) > 1e-4 ? 0.25 : 0)); };
  const bulbs = placed.filter((p) => p.comp.kind === "lampe" || p.comp.kind === "moteur");
  return (
    <Board help={t.circuitHelp} disabled={disabled} name="circuit" review={review} bare={bare}>
      <svg viewBox={`0 0 ${b.w} ${b.h}`} className={frame(review)}>
        {b.wires.map((d, i) => <path key={i} d={d} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />)}
        {b.slots.map((s, i) => {
          const c = comp(s), cx = (s.x1 + s.x2) / 2, cy = (s.y1 + s.y2) / 2, len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 50, ang = (Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180) / Math.PI, flat = Math.abs(ang) < 45 || Math.abs(ang) > 135;
          const drawing = c ? <g transform={`rotate(${ang}) scale(${len / 50} 1)`}><Symbol kind={c.kind} on={glow(s.id)} turn={ang} /></g> : null;
          const right = cx > b.w * 0.75, name = c && c.label && !["fil", "amp", "volt"].includes(c.kind) ? <T x={flat ? cx : cx + (right ? -20 : 20)} y={flat ? cy - 20 : cy + 4} at={flat ? "middle" : right ? "end" : "start"} size={10.5}>{c.label}</T> : null;
          if (s.fixed) return <g key={s.id}><g transform={`translate(${cx} ${cy})`}>{drawing}</g>{name}</g>;
          return (
            <g key={s.id} role="button" tabIndex={disabled ? -1 : 0} data-emplacement={s.id} aria-label={`${t.slot(i + 1)}${c ? `, ${c.label}` : `, ${t.empty}`}`} className={cn(focusable, !disabled && "cursor-pointer")} onClick={() => put(s.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); put(s.id); } }}>
              <g transform={`translate(${cx} ${cy}) rotate(${ang})`}><rect x={-len / 2} y={-19} width={len} height={38} rx={9} fill={c ? "#fff" : "var(--color-soleil-100)"} stroke={c ? "transparent" : "var(--color-soleil-500)"} strokeWidth={2} strokeDasharray="5 4" /></g>
              <g transform={`translate(${cx} ${cy})`}>{drawing}</g>{name}
            </g>
          );
        })}
      </svg>
      {review || bare ? null : <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t.components}>
        {b.palette.map((p) => <button key={p.id} type="button" role="radio" aria-checked={held === p.id} disabled={disabled} onClick={() => setHeld(p.id)} data-composant={p.id} className={cn("flex min-h-14 flex-col items-center rounded-2xl border-2 px-2.5 py-1 text-xs font-semibold", held === p.id ? "border-soleil-500 bg-soleil-100" : "border-trait bg-white", left(p.id) <= 0 && "opacity-50")}><svg viewBox="-28 -20 56 40" className="h-9 w-13" aria-hidden><Symbol kind={p.kind} /></svg>{p.label}{p.count > 1 ? ` × ${Math.max(0, left(p.id))}` : ""}</button>)}
      </div>}
      <p aria-live="polite" className={cn("min-h-6 text-center text-sm", short ? "font-semibold text-laterite-700" : "text-encre-3")}>{short ? t.short : bulbs.length && sol ? (bulbs.every((p) => glow(p.slot.id) > 0) ? t.allLit : bulbs.some((p) => glow(p.slot.id) > 0) ? t.someLit : t.noneLit) : ""}</p>
    </Board>
  );
}

// ───────── portes logiques ─────────

const GATE_PATH: Record<Gate, string> = { AND: "M-18 -14H0a14 14 0 0 1 0 28H-18z", NAND: "M-18 -14H-2a14 14 0 0 1 0 28H-18z", OR: "M-18 -14Q4 -14 16 0Q4 14 -18 14Q-10 0 -18 -14z", NOR: "M-18 -14Q2 -14 13 0Q2 14 -18 14Q-10 0 -18 -14z", XOR: "M-15 -14Q6 -14 17 0Q6 14 -15 14Q-7 0 -15 -14zM-20 -14Q-12 0 -20 14", NOT: "M-16 -13L10 0L-16 13z" };
const NEG = new Set<Gate>(["NAND", "NOR", "NOT"]);
export function LogicBoard({ review, ...p }: LabProps<"logic">) {
  const want = wantOf(review);
  return want === null ? <Logic {...p} {...(review ? { review } : {})} /> : <Twins name="logique" mine={<Logic {...p} bare />} right={<Logic {...p} value={want} bare />} />;
}
function Logic({ board: b, value, onChange, disabled, review, bare }: LabProps<"logic">) {
  const t = useT().answer.labo, gates = b.net.map((_, i) => value.split(",")[i] ?? "") as (Gate | "")[], [slot, setSlot] = useState(0), [on, setOn] = useState<Record<string, boolean>>({});
  const v: Record<string, boolean | null> = Object.fromEntries(b.inputs.map((n) => [n, !!on[n]]));
  b.net.forEach((g, i) => { const k = gates[i], a = v[g.a], c = v[g.b]; v[`g${i + 1}`] = k && a !== null && a !== undefined && c !== null && c !== undefined ? GATES[k](a, c) : null; });
  const W = 340, H = Math.max(b.inputs.length * 46, 110) + 16, colW = 210 / b.net.length, iy = (i: number) => 28 + i * ((H - 56) / Math.max(1, b.inputs.length - 1)), gx = (i: number) => 96 + colW * (i + 0.5) - 10, gy = (i: number) => (b.net.length === 1 ? H / 2 : i === b.net.length - 1 ? H / 2 : 30 + i * 52), src = (n: string) => (n.startsWith("g") && !b.inputs.includes(n) ? { x: gx(Number(n.slice(1)) - 1) + 21, y: gy(Number(n.slice(1)) - 1) } : { x: 44, y: iy(b.inputs.indexOf(n)) });
  const out = v[`g${b.net.length}`], last = b.net.length - 1, name = (g: string) => b.names[g] ?? g, wire = (n: string) => (v[n] ? CLAY : MUTE);
  return (
    <Board help={t.logicHelp} disabled={disabled} name="logique" review={review} bare={bare}>
      <div className={cn("grid items-start gap-3", !bare && "sm:grid-cols-[1fr_auto]")}>
        <svg viewBox={`0 0 ${W} ${H}`} className={frame(review)}>
          {b.net.map((g, i) => [g.a, g.b].map((n, k) => { if (k === 1 && (gates[i] === "NOT" || g.a === g.b)) return null; const s = src(n), y = gy(i) + (gates[i] === "NOT" || g.a === g.b ? 0 : k ? 8 : -8), mx = gx(i) - 32 - k * 6; return <path key={`${i}${k}`} d={`M${s.x} ${s.y}H${mx}V${y}H${gx(i) - 15}`} fill="none" stroke={wire(n)} strokeWidth={3} strokeLinejoin="round" />; }))}
          <path d={`M${gx(last) + 18} ${gy(last)}H${W - 36}`} stroke={out ? CLAY : MUTE} strokeWidth={3} />
          {b.inputs.map((n, i) => <g key={n} role="switch" aria-checked={!!on[n]} aria-label={t.input(n)} tabIndex={0} className={cn(focusable, "cursor-pointer")} onClick={() => setOn({ ...on, [n]: !on[n] })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn({ ...on, [n]: !on[n] }); } }}><rect x={6} y={iy(i) - 15} width={38} height={30} rx={8} fill={on[n] ? SUN : "#fff"} stroke={INK} strokeWidth={2.5} /><T x={25} y={iy(i) + 5} bold fill={INK} size={13}>{`${n} ${on[n] ? 1 : 0}`}</T></g>)}
          {b.net.map((_, i) => <g key={i} role="button" tabIndex={disabled ? -1 : 0} aria-pressed={slot === i} aria-label={`${t.slot(i + 1)}${gates[i] ? `, ${name(gates[i]!)}` : `, ${t.empty}`}`} className={cn(focusable, !disabled && "cursor-pointer")} onClick={() => setSlot(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSlot(i); } }}><rect x={gx(i) - 25} y={gy(i) - 20} width={50} height={40} rx={8} fill={slot === i && !disabled ? "var(--color-soleil-100)" : "#fff"} stroke={slot === i && !disabled ? "var(--color-soleil-500)" : LINE} strokeWidth={2} strokeDasharray={gates[i] ? undefined : "5 4"} />{gates[i] ? <g transform={`translate(${gx(i)} ${gy(i)})`}><path d={GATE_PATH[gates[i] as Gate]} fill="var(--color-ndop-100)" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />{NEG.has(gates[i] as Gate) ? <circle cx={gates[i] === "NOT" ? 14 : 16} r={4} fill="#fff" stroke={INK} strokeWidth={2.5} /> : null}</g> : <T x={gx(i)} y={gy(i) + 5} bold>?</T>}</g>)}
          <circle cx={W - 24} cy={gy(last)} r={13} fill={out ? SUN : "#fff"} stroke={INK} strokeWidth={3} /><T x={W - 24} y={gy(last) + 30} size={11}>{out === null || out === undefined ? "S" : `S = ${out ? 1 : 0}`}</T>
        </svg>
        <table className="mx-auto border-collapse text-center font-mono text-sm"><caption className="mb-1 font-sans text-xs font-semibold text-encre-2">{t.wanted}</caption>
          <thead><tr>{b.inputs.map((n) => <th key={n} className="border-b-2 border-ndop-300 px-2.5 py-1">{n}</th>)}<th className="border-b-2 border-l-2 border-ndop-300 px-2.5 py-1 text-laterite-600">S</th></tr></thead>
          <tbody>{[...b.table].map((o, r) => { const row = b.inputs.map((_, i) => (r >> (b.inputs.length - 1 - i)) & 1), here = b.inputs.every((n, i) => (on[n] ? 1 : 0) === row[i]); return <tr key={r} className={here ? "bg-soleil-100" : undefined}>{row.map((x, i) => <td key={i} className="px-2.5 py-0.5">{x}</td>)}<td className="border-l-2 border-ndop-300 px-2.5 py-0.5 font-bold text-laterite-600">{o}</td></tr>; })}</tbody>
        </table>
      </div>
      {review || bare ? null : <div className="flex flex-wrap justify-center gap-2">
        {b.palette.map((g) => <button key={g} type="button" disabled={disabled} aria-pressed={gates[slot] === g} data-porte={g} onClick={() => { onChange(gates.map((x, i) => (i === slot ? g : x)).join(",")); const free = gates.findIndex((x, i) => i !== slot && !x); if (free >= 0) setSlot(free); }} className={cn("flex min-h-14 flex-col items-center rounded-2xl border-2 px-3 py-1 text-xs font-bold", gates[slot] === g ? "border-soleil-500 bg-soleil-100" : "border-trait bg-white")}><svg viewBox="-26 -18 52 36" className="h-8 w-12" aria-hidden><path d={GATE_PATH[g]} fill="var(--color-ndop-100)" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />{NEG.has(g) ? <circle cx={g === "NOT" ? 14 : 16} r={4} fill="#fff" stroke={INK} strokeWidth={2.5} /> : null}</svg>{name(g)}</button>)}
      </div>}
    </Board>
  );
}

// ───────── coups enchaînés ─────────

export function MovesBoard({ review, ...p }: LabProps<"moves">) {
  const want = wantOf(review);
  return want === null ? <Moves {...p} {...(review ? { review } : {})} /> : <Twins name="coups" mine={<Moves {...p} bare />} right={<Moves {...p} value={want} bare />} />;
}
function Moves({ board: b, value, onChange, disabled, review, bare }: LabProps<"moves">) {
  const t = useT().answer.labo, ids = value.split(",").filter(Boolean), of = (id: string) => b.moves.find((m) => m.id === id)!;
  const nuc = b.from ? ids.reduce((s, id) => ({ a: s.a + of(id).da, z: s.z + of(id).dz }), b.from) : null, f = ids.reduce((s, id) => ({ n: s.n * of(id).n, d: s.d * of(id).d }), { n: 1, d: 1 });
  const now = b.play === "nuclide" && nuc ? `A = ${nuc.a}, Z = ${nuc.z}`.replace(/-/g, "−") : b.play === "scale" ? (f.n >= f.d ? `× ${f.n / f.d}` : `÷ ${f.d / f.n}`) : null;
  return (
    <Board help={b.play === "nuclide" ? t.decayHelp : b.play === "scale" ? t.scaleHelp : t.routeHelp} disabled={disabled} name="coups" review={review} bare={bare}>
      <ol className="flex flex-wrap items-center gap-2 rounded-2xl bg-craie p-3">
        <li className="rounded-xl bg-ndop-800 px-3 py-2 font-bold text-white">{b.start}</li>
        {ids.map((id, i) => <li key={i} className="flex items-center gap-2"><span aria-hidden className="text-encre-3">→</span><span className="rounded-xl border-2 border-laterite-300 bg-laterite-50 px-2.5 py-1.5 text-sm font-semibold">{of(id).label}</span></li>)}
        <li className="flex items-center gap-2"><span aria-hidden className="text-encre-3">→</span><span className="rounded-xl border-2 border-dashed border-kola-500 bg-kola-50 px-3 py-2 font-bold text-kola-700"><span className="sr-only">{t.goal} </span>{b.target}</span></li>
      </ol>
      {(b.readout || bare) && now ? <p aria-live="polite" className="text-center text-sm text-encre-2">{t.youAreAt} <b className="font-mono text-base text-encre">{now}</b></p> : null}
      {review || bare ? null : <><div className="flex flex-wrap justify-center gap-2">
        {b.moves.map((m) => <button key={m.id} type="button" disabled={disabled || ids.length >= b.limit} data-coup={m.id} onClick={() => onChange([...ids, m.id].join(","))} className="min-h-12 rounded-2xl border-2 border-ndop-300 bg-white px-3.5 font-semibold enabled:hover:border-ndop-500 enabled:active:translate-y-0.5 disabled:opacity-40">{m.label}</button>)}
        <button type="button" disabled={disabled || !ids.length} onClick={() => onChange(ids.slice(0, -1).join(","))} className="min-h-12 rounded-2xl border-2 border-trait bg-white px-3.5 text-sm font-semibold text-encre-2 disabled:opacity-40">{t.undo}</button>
      </div>
      <p className="text-center text-sm text-encre-3">{t.movesLeft(b.limit - ids.length)}</p></>}
    </Board>
  );
}
