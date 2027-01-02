"use client";

import { useRef, useState } from "react";
import { VALENCE, parseMol, type Mol } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Board, CLAY, INK, LINE, MUTE, SUN, Stepper, T, clamp, focusable, minus, Fixed, LEAF, Twins, frame, wantOf, type LabProps, type View } from "./parts";

/** Couleurs des atomes, comme dans les boîtes de modèles moléculaires : [fond, texte]. */
const ATOM: Record<string, readonly [string, string]> = { H: ["#ffffff", "#141625"], C: ["#33353f", "#ffffff"], O: ["#d5493b", "#ffffff"], N: ["#3f63c4", "#ffffff"], Cl: ["#4fa84f", "#ffffff"], F: ["#a8d86b", "#141625"], Br: ["#8b3a1e", "#ffffff"], I: ["#5e2f7d", "#ffffff"], S: ["#f5d63f", "#141625"], P: ["#e8882c", "#141625"], Na: ["#a58ad1", "#141625"] };
const atom = (el: string) => ATOM[el] ?? (["#b9c2d6", "#141625"] as const);
const SUBS = "₀₁₂₃₄₅₆₇₈₉", sub = (n: number) => (n < 2 ? "" : [...String(n)].map((c) => SUBS[Number(c)]).join(""));

// ───────── équation à équilibrer ─────────

type Sp = View<"balance">["left"][number];
/** Une espèce : autant de grappes que le nombre choisi, une pastille par atome. */
function Clusters({ s, k, want = k }: { s: Sp; k: number; /** À la correction : les grappes qui manquaient sont cernées de vert, celles en trop, barrées. */ want?: number }) {
  const atoms = Object.entries(s.atoms).flatMap(([el, n]) => Array.from({ length: Math.min(n, 12) }, () => el)), most = Math.max(k, want), show = Math.min(most, 6);
  if (!atoms.length) return null;
  return (
    <div aria-hidden className="flex min-h-8 flex-wrap items-center justify-center gap-1">
      {Array.from({ length: show }, (_, i) => <span key={i} className={cn("flex max-w-14 flex-wrap justify-center gap-px rounded-lg p-0.5", i >= want ? "bg-laterite-100 opacity-45 ring-2 ring-laterite-500" : i >= k ? "bg-kola-100 ring-2 ring-kola-500" : "bg-white ring-1 ring-trait")}>{atoms.map((el, j) => <span key={j} className="size-2.5 rounded-full ring-1 ring-encre-3" style={{ background: atom(el)[0] }} />)}</span>)}
      {most > show ? <span className="text-xs font-bold text-encre-3">+{most - show}</span> : null}
    </div>
  );
}
export function BalanceBoard({ board: b, value, onChange, disabled, review }: LabProps<"balance">) {
  const want = wantOf(review)?.split(",").map(Number);
  const t = useT().answer.labo, all = [...b.left, ...b.right], raw = value.split(","), ks = all.map((_, i) => clamp(Number(raw[i] ?? 0) || 0, 0, b.max));
  const set = (i: number, k: number) => onChange(ks.map((x, j) => (j === i ? clamp(k, 0, b.max) : x)).join(","));
  const sum = (xs: Sp[], off: number, f: (s: Sp) => number) => xs.reduce((n, s, i) => n + f(s) * ks[off + i]!, 0), sign = (n: number) => (n > 0 ? `+${n}` : minus(n));
  const els = [...new Set(all.flatMap((s) => Object.keys(s.atoms)))], ions = all.some((s) => s.q !== 0);
  const side = (xs: Sp[], off: number, name: string) => (
    <div className="flex flex-1 flex-wrap items-stretch justify-center gap-2" role="group" aria-label={name}>
      {xs.map((s, i) => (
        <div key={i} className={cn("flex min-w-32 flex-col items-center gap-1.5 rounded-2xl p-2", review && (review.correct || want?.[off + i] !== ks[off + i]) ? "border-2 border-kola-500 bg-kola-50" : "bg-craie")}>
          <p className="text-lg font-bold text-encre">{want ? <span className="mr-1.5"><Fixed mine={String(ks[off + i])} right={String(want[off + i])} /></span> : ks[off + i]! > 1 ? <span className="mr-1 text-laterite-600">{ks[off + i]}</span> : null}{s.f}</p>
          <Clusters s={s} k={ks[off + i]!} {...(want ? { want: want[off + i]! } : {})} />
          {review ? null : <Stepper label={s.f} text={String(ks[off + i])} value={ks[off + i]} min={ks[off + i] === 0} max={ks[off + i] === b.max} disabled={disabled} onStep={(d) => set(off + i, ks[off + i]! + d)} />}
        </div>
      ))}
    </div>
  );
  const rows = [...(b.goal === "atoms" ? els.map((el) => [el, sum(b.left, 0, (s) => s.atoms[el] ?? 0), sum(b.right, b.left.length, (s) => s.atoms[el] ?? 0)] as const) : []), ...(ions && b.goal === "atoms" ? [[t.charge, sum(b.left, 0, (s) => s.q), sum(b.right, b.left.length, (s) => s.q)] as const] : [])];
  return (
    <Board help={b.goal === "charge" ? t.chargeHelp : t.balanceHelp} disabled={disabled} name="equation" review={review}>
      <div className="flex flex-col items-center gap-2 sm:flex-row">{side(b.left, 0, t.leftSide)}{b.right.length ? <><span aria-hidden className="rotate-90 font-display text-2xl font-bold text-ndop-600 sm:rotate-0">{b.arrow}</span>{side(b.right, b.left.length, t.rightSide)}</> : null}</div>
      {b.readout && !want && b.goal === "charge" ? <p aria-live="polite" className="text-center font-semibold">{t.totalCharge} <span className={cn("rounded-lg px-2 py-0.5 font-mono", sum(b.left, 0, (s) => s.q) === 0 && ks.some(Boolean) ? "bg-kola-100 text-kola-700" : "bg-laterite-100 text-laterite-700")}>{sign(sum(b.left, 0, (s) => s.q))}</span></p> : null}
      {b.readout && !want && rows.length ? (
        <table className="mx-auto text-sm" aria-live="polite"><tbody>{rows.map(([el, l, r]) => <tr key={el}><td className={cn("rounded-l-lg px-3 py-1 text-right font-mono font-bold", l === r && l !== 0 ? "bg-kola-100" : "bg-craie")}>{minus(l)}</td><th scope="row" className="px-3 py-1 text-center font-semibold">{el}</th><td className={cn("rounded-r-lg px-3 py-1 font-mono font-bold", l === r && l !== 0 ? "bg-kola-100" : "bg-craie")}>{minus(r)}</td></tr>)}</tbody></table>
      ) : null}
    </Board>
  );
}

// ───────── compter ─────────

export function CountBoard({ board: b, value, onChange, disabled, review }: LabProps<"count">) {
  const want = wantOf(review)?.split(",").map(Number), tb = useT().answer.board;
  const t = useT().answer.labo, raw = value.split(","), v = b.items.map((it, i) => it.fixed ?? clamp(Number(raw[i] ?? "") || 0, it.min, it.max)), set = (i: number, x: number) => onChange(v.map((y, j) => (j === i ? clamp(x, b.items[i]!.min, b.items[i]!.max) : y)).join(","));
  const S = 300, c = S / 2, ring = (i: number) => 38 + i * (104 / Math.max(1, b.items.length - 1 || 1)), dots = (n: number, r: number, fill: string, size = 6) => Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n - Math.PI / 2; return <circle key={k} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={size} fill={fill} stroke={INK} strokeWidth={1.5} />; });
  /** Couche corrigée : jaune, bien placés ; vert, ceux qui manquaient ; rouge barré, ceux en trop. */
  const places = (k: number, w: number, r: number) => { const n = Math.max(k, w); return Array.from({ length: n }, (_, j) => { const a = (2 * Math.PI * j) / n - Math.PI / 2, x = c + r * Math.cos(a), y = c + r * Math.sin(a), extra = j >= w; return <g key={j}><circle cx={x} cy={y} r={extra ? 6 : 6.5} fill={extra ? "#fff" : j >= k ? LEAF : SUN} stroke={extra ? CLAY : INK} strokeWidth={1.8} />{extra ? <path d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} stroke={CLAY} strokeWidth={2.2} /> : null}</g>; }); };
  /** Un noyau serré : protons et neutrons mêlés, rangés en spirale. */
  const nucleus = (v: number[]) => { const [p = 0, n = 0, e = 0] = v, N = p + n, size = N > 60 ? 5 : N > 30 ? 6.5 : 9; let left = p, right = n; return <>{Array.from({ length: N }, (_, k) => { const a = k * 2.39996, r = size * 1.05 * Math.sqrt(k), isP = left * (n || 1) >= right * (p || 1) ? left > 0 : right === 0; if (isP) left--; else right--; const col = b.items[isP ? 0 : 1]?.color; return <circle key={k} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={size} fill={col ?? (isP ? "#d5493b" : MUTE)} stroke="#fff" strokeWidth={1} />; })}{b.items.length > 2 ? <><circle cx={c} cy={c} r={128} fill="none" stroke={LINE} strokeWidth={2} strokeDasharray="5 6" />{dots(e, 128, b.items[2]?.color ?? "#2e62b8", 5)}</> : null}</>; };
  return (
    <Board help={b.style === "rings" ? t.ringsHelp : b.style === "boxes" ? t.boxesHelp : b.style === "nucleus" ? t.nucleusHelp : t.countHelp} disabled={disabled} name="compteurs" review={review}>
      {b.style === "rings" || b.style === "nucleus" ? (
        <svg viewBox={`0 0 ${S} ${S}`} className={cn("mx-auto block w-full max-w-72 rounded-2xl border-2 bg-white", want ? "border-kola-500" : review ? "border-kola-500" : "border-ndop-200")} aria-hidden {...(want ? { "data-bonne": true } : {})}>
          {b.style === "nucleus" ? nucleus(want ?? v) : <>{b.items.map((it, i) => <g key={i}><circle cx={c} cy={c} r={ring(i)} fill="none" stroke={MUTE} strokeWidth={1.6} /><T x={c + ring(i) * 0.38 + 7} y={c + ring(i) * 0.92 + 11} size={11.5} bold>{it.label}</T>{want ? places(v[i]!, want[i]!, ring(i)) : dots(v[i]!, ring(i), SUN)}</g>)}<circle cx={c} cy={c} r={20} fill={CLAY} /><T x={c} y={c + 5} bold fill="#fff" size={15}>{b.centre}</T></>}
        </svg>
      ) : null}
      {b.style === "list" && b.centre ? <p className="text-center font-display text-xl font-bold">{b.centre}</p> : null}
      <ul className={cn("flex flex-wrap justify-center gap-2", b.style === "boxes" && "items-end")}>
        {b.items.map((it, i) => {
          const boxes = b.style === "boxes" ? it.max / 2 : 0, off = !!want && want[i] !== v[i];
          const cells = (x: number, good = false) => <span aria-hidden className="flex" {...(good ? { "data-bonne": true } : {})}>{Array.from({ length: boxes }, (_, k) => { const n = Math.min(x, boxes) > k ? (x - boxes > k ? 2 : 1) : 0; return <span key={k} className={cn("grid h-9 w-7 place-items-center border-2 bg-white text-sm font-bold leading-none not-first:-ml-0.5", good ? "border-kola-500 text-kola-700" : "border-ndop-600 text-laterite-600", off && !good && "opacity-50")}>{n === 2 ? "↑↓" : n === 1 ? "↑" : ""}</span>; })}</span>;
          return (
            <li key={i} aria-label={off ? `${it.label} : ${tb.right} ${minus(want[i]!)}` : undefined} className={cn("flex flex-col items-center gap-1.5 rounded-2xl p-2", off || review?.correct ? "border-2 border-kola-500 bg-kola-50" : "bg-craie")}>
              <span className="flex items-center gap-1.5 text-sm font-bold text-encre-2">{it.color ? <span aria-hidden className="size-3.5 rounded-full border border-encre-3" style={{ background: it.color }} /> : null}{it.label}</span>
              {boxes ? <>{cells(v[i]!)}{off ? cells(want[i]!, true) : null}</> : null}
              {want ? <Fixed mine={minus(v[i]!)} right={minus(want[i]!)} /> : it.fixed !== null || review ? <span className="px-3 py-2 font-bold">{minus(v[i]!)}</span> : <Stepper label={it.label} text={minus(v[i]!)} value={v[i]} min={v[i] === it.min} max={v[i] === it.max} disabled={disabled} onStep={(d) => set(i, v[i]! + d)} />}
            </li>
          );
        })}
      </ul>
    </Board>
  );
}

// ───────── molécule ─────────

const writeMol = (m: Mol) => `${m.atoms.map((a) => a.el + a.at).join(",")}|${m.bonds.map((x) => x.a + x.b + x.n).join(",")}`;
/** Pose un atome, puis tire d'un atome à l'autre pour les lier. Une liaison touchée devient double, puis triple. */
export function MoleculeBoard({ review, ...p }: LabProps<"molecule">) {
  const want = wantOf(review);
  return want === null ? <Molecule {...p} {...(review ? { review } : {})} /> : <Twins name="molecule" mine={<Molecule {...p} bare />} right={<Molecule {...p} value={want} bare />} />;
}
function Molecule({ board: b, value, onChange, disabled, review, bare }: LabProps<"molecule">) {
  const t = useT().answer.labo, mol = parseMol(value) ?? { atoms: [], bonds: [] }, sq = 52, W = b.cols * sq, H = b.rows * sq;
  const [tool, setTool] = useState(b.palette[0]!), [sel, setSel] = useState<string | null>(null), [line, setLine] = useState<{ from: string; x: number; y: number } | null>(null), start = useRef<{ at: string | null; moved: boolean }>({ at: null, moved: false });
  const xy = (p: string) => ({ x: (Number(p[0]) + 0.5) * sq, y: (Number(p[1]) + 0.5) * sq }), has = (p: string) => mol.atoms.find((a) => a.at === p), deg = (p: string) => mol.bonds.reduce((n, x) => n + (x.a === p || x.b === p ? x.n : 0), 0);
  const near = (p: string, q: string) => Math.max(Math.abs(Number(p[0]) - Number(q[0])), Math.abs(Number(p[1]) - Number(q[1]))) === 1;
  const emit = (m: Mol) => onChange(m.atoms.length ? writeMol(m) : "");
  const bond = (m: Mol, p: string, q: string, cycle: boolean): Mol => {
    const old = m.bonds.find((x) => (x.a === p && x.b === q) || (x.a === q && x.b === p));
    if (!old) return { ...m, bonds: [...m.bonds, { a: p, b: q, n: 1 }] };
    return cycle ? { ...m, bonds: old.n === 3 ? m.bonds.filter((x) => x !== old) : m.bonds.map((x) => (x === old ? { ...x, n: x.n + 1 } : x)) } : m;
  };
  const drop = (p: string) => { emit({ atoms: mol.atoms.filter((a) => a.at !== p), bonds: mol.bonds.filter((x) => x.a !== p && x.b !== p) }); setSel(null); };
  const tap = (p: string) => {
    if (disabled) return;
    if (tool === "x") { if (has(p)) drop(p); return; }
    if (has(p)) { if (sel && sel !== p) { emit(bond(mol, sel, p, true)); setSel(p); } else setSel(sel === p ? null : p); return; }
    // un atome posé à côté de celui qui est choisi s'y attache : on construit la chaîne en touchant
    const next: Mol = { ...mol, atoms: [...mol.atoms, { el: tool, at: p }] };
    emit(sel && has(sel) && near(sel, p) ? bond(next, sel, p, false) : next);
    setSel(VALENCE[tool]! > 1 ? p : sel);
  };
  const cell = (x: number, y: number) => { const c = Math.floor(x / sq), r = Math.floor(y / sq); return c >= 0 && r >= 0 && c < b.cols && r < b.rows ? `${c}${r}` : null; };
  const point = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  return (
    <Board help={b.implicitH ? t.moleculeHelpH : t.moleculeHelp} disabled={disabled} name="molecule" review={review} bare={bare}>
      {review || bare ? null : <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t.atoms}>
        {b.palette.map((el) => <button key={el} type="button" role="radio" aria-checked={tool === el} onClick={() => setTool(el)} data-atome={el} className={cn("grid size-12 place-items-center rounded-full border-3 text-lg font-bold", tool === el ? "border-soleil-500 ring-4 ring-soleil-300" : "border-encre-3")} style={{ background: atom(el)[0], color: atom(el)[1] }}>{el}</button>)}
        <button type="button" role="radio" aria-checked={tool === "x"} onClick={() => setTool("x")} className={cn("min-h-12 rounded-full border-2 px-4 text-sm font-semibold", tool === "x" ? "border-soleil-500 bg-soleil-100" : "border-trait bg-white")}>{t.erase}</button>
      </div>}
      <svg viewBox={`0 0 ${W} ${H}`} className={cn(frame(review), "touch-none")}
        onPointerDown={(e) => { if (disabled) return; const p = point(e), c = cell(p.x, p.y); start.current = { at: c, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const s = start.current.at; if (!s || !has(s) || tool === "x") return; const p = point(e), o = xy(s); if (!start.current.moved && Math.hypot(p.x - o.x, p.y - o.y) < 24) return; start.current.moved = true; setLine({ from: s, ...p }); }}
        onPointerUp={(e) => { const s = start.current, p = point(e), c = cell(p.x, p.y); start.current = { at: null, moved: false }; setLine(null); if (!s.at) return; if (s.moved) { if (c && c !== s.at) { if (has(c)) emit(bond(mol, s.at, c, true)); else emit(bond({ ...mol, atoms: [...mol.atoms, { el: tool, at: c }] }, s.at, c, false)); setSel(c); } } else if (c === s.at) tap(c); }}
        onPointerCancel={() => { start.current = { at: null, moved: false }; setLine(null); }}>
        {Array.from({ length: b.cols * b.rows }, (_, i) => { const p = `${i % b.cols}${Math.floor(i / b.cols)}`, { x, y } = xy(p), a = has(p); return (
          <g key={p} role="button" tabIndex={disabled ? -1 : 0} data-case={p} aria-label={a ? t.atomAt(a.el, Number(p[1]) + 1, Number(p[0]) + 1) : t.emptyAt(Number(p[1]) + 1, Number(p[0]) + 1)} aria-pressed={sel === p} className={focusable} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(p); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); if (!disabled && a) drop(p); } }}>
            <rect x={x - sq / 2} y={y - sq / 2} width={sq} height={sq} fill="transparent" /><circle cx={x} cy={y} r={4} fill={LINE} />
          </g>
        ); })}
        {mol.bonds.map((x) => { const p = xy(x.a), q = xy(x.b), L = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = (-(q.y - p.y) / L) * 5, ny = ((q.x - p.x) / L) * 5, off = x.n === 1 ? [0] : x.n === 2 ? [-0.8, 0.8] : [-1.4, 0, 1.4]; return <path key={x.a + x.b} pointerEvents="none" d={off.map((o) => `M${p.x + nx * o} ${p.y + ny * o}L${q.x + nx * o} ${q.y + ny * o}`).join("")} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />; })}
        {line ? <path pointerEvents="none" d={`M${xy(line.from).x} ${xy(line.from).y}L${line.x} ${line.y}`} stroke={SUN} strokeWidth={5} strokeLinecap="round" /> : null}
        {mol.atoms.map((a) => { const { x, y } = xy(a.at), free = VALENCE[a.el]! - deg(a.at), h = b.implicitH && a.el !== "H" ? Math.max(0, free) : 0, over = free < 0; return (
          <g key={a.at} pointerEvents="none">
            {sel === a.at && !disabled ? <circle cx={x} cy={y} r={24} fill={SUN} /> : null}
            <circle cx={x} cy={y} r={a.el === "H" ? 14 : 19} fill={atom(a.el)[0]} stroke={over ? "#cc2f2f" : INK} strokeWidth={over ? 4 : 2.5} />
            <T x={x} y={y + 5} bold fill={atom(a.el)[1]} size={h ? 12.5 : 14}>{a.el}{h ? `H${sub(h)}` : ""}</T>
          </g>
        ); })}
      </svg>
      {review || bare ? null : <div className="flex justify-center"><button type="button" disabled={disabled || !mol.atoms.length} onClick={() => { onChange(b.start); setSel(null); }} className="min-h-11 rounded-xl border-2 border-trait bg-white px-4 text-sm font-semibold text-encre-2 disabled:opacity-40">{t.restart}</button></div>}
    </Board>
  );
}

// ───────── tableau périodique ─────────

export function TableBoard({ board: b, value, onChange, disabled, review }: LabProps<"ptable">) {
  const want = wantOf(review)?.split(",").map(Number), tb = useT().answer.board;
  const face = (z: number) => { const mine = on.includes(z); return want ? (want.includes(z) ? "border-kola-500 bg-kola-500 text-white [&_span_span]:text-white" : mine ? "border-laterite-500 bg-laterite-100 text-laterite-700 line-through" : "border-ndop-200 bg-white") : mine ? (review ? "border-kola-500 bg-kola-100" : "border-soleil-500 bg-soleil-300") : "border-ndop-200 bg-white enabled:hover:border-ndop-400"; };
  const t = useT().answer.labo, on = value.split(",").filter(Boolean).map(Number), tap = (z: number) => onChange(b.many ? (on.includes(z) ? on.filter((x) => x !== z) : [...on, z]).sort((x, y) => x - y).join(",") : String(z));
  return (
    <Board help={b.many ? t.tableHelpMany : t.tableHelp} disabled={disabled} name="tableau" review={review}>
      <div className="overflow-x-auto pb-1"><div className="mx-auto grid w-fit gap-1" style={{ gridTemplateColumns: `repeat(${b.cols}, ${b.cols > 8 ? "2.4rem" : "2.5rem"})` }}>
        {b.cells.map((c) => <button key={c.z} type="button" disabled={disabled} aria-pressed={on.includes(c.z)} {...(want?.includes(c.z) ? { "data-bonne": true } : {})} aria-label={`${c.sym ? `${c.sym}, Z = ${c.z}` : t.box(c.row, c.col)}${want?.includes(c.z) ? `, ${tb.right}` : ""}`} data-z={c.z} onClick={() => tap(c.z)} style={{ gridColumn: c.col, gridRow: c.row }} className={cn("grid h-11 place-items-center rounded-lg border-2 text-[0.95rem] leading-none font-bold", face(c.z))}>{c.sym ? <span><span className="block text-[0.6rem] font-medium text-encre-3">{c.z}</span>{c.sym}</span> : null}</button>)}
      </div></div>
    </Board>
  );
}
