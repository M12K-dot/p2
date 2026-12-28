import { grade, idealLab, isLab } from "../src";
import { wrongBoard } from "./board-answers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/** Un montage complet que le correcteur refuse ; « » si toutes les façons de remplir les cases conviennent. */
function wrongCircuit(s: Any): string {
  const free = s.slots.filter((x: Any) => !x.fixed), go = (i: number, got: string[]): string => {
    if (i === free.length) { const v = free.map((x: Any, k: number) => `${x.id}=${got[k]}`).join(","); return (grade(s, v) as Any).correct === false ? v : ""; }
    for (const p of s.palette) { if (got.filter((g) => g === p.id).length >= p.count) continue; const v = go(i + 1, [...got, p.id]); if (v) return v; }
    return "";
  };
  return go(0, []);
}
/** Une réponse bien formée mais fausse. */
export function wrongLab(s: Any): string {
  if (s.type === "ORDER") return [...s.expected].reverse().join(",");
  if (!isLab(s)) return wrongBoard(s);
  const x = idealLab(s);
  switch (s.type) {
    case "PLACE": { const v = x.split(";").map((p) => p.split("=")); if (s.reuse && v.length === 1) return `${v[0]![0]}=${s.chips.find((c) => c.id !== v[0]![1])!.id}`; if (v.length === 1) return `${v[0]![0]}=${s.chips.find((c) => !v[0]![1]!.split(",").includes(c.id))?.id ?? ""}`; const vals = v.map((p) => p[1]!); const i = vals.findIndex((q) => q !== vals[0]); if (i > 0) [vals[0], vals[i]] = [vals[i]!, vals[0]!]; else vals[0] = s.chips.find((c) => c.id !== vals[0])!.id; return v.map((p, k) => `${p[0]}=${vals[k]}`).join(";"); }
    case "GAUGE": return s.gauges.map((g) => (g.expected > g.n / 2 ? 0 : g.n)).join(";");
    case "VECT": return x.split(";").map((p) => { const [a, b] = p.split(",").map(Number); return `${-a!},${-b! + (a === 0 && b === 0 ? 1 : 0)}`; }).join(";");
    case "PLOT": return s.expected.map((k, i) => (s.given[i] ? k : k > s.n / 2 ? 0 : s.n)).join(",");
    case "BALANCE": return s.expected.map((k, i) => (i === 0 ? (k === s.max ? k - 1 : k + 1) : k)).join(",");
    case "COUNT": return s.items.map((i) => (i.given ? i.expected : i.expected === i.max ? i.min : i.max)).join(",");
    case "MOLECULE": return s.palette.includes("C") ? "C00|" === x ? "O00|" : "C00|" : "O00|";
    case "CIRCUIT": return wrongCircuit(s);
    case "LEVER": return s.chips.map((c) => `${c.id}=${s.given[0]!.pos > 0 ? s.arm : -s.arm}`).join(",");
    case "OPTIC": return `${s.img.x};${-s.img.h}`;
    case "ANGLE": return String((s.expected + 180) % 360);
    case "WAVE": return s.mode === "loops" ? String(s.loops === 1 ? 2 : 1) : s.shift === undefined ? `${s.amp};${s.per + 1}` : `${s.amp};${s.per + 1};0`;
    case "LEVELS": return s.expected.split(">").reverse().join(">");
    case "LOGIC": { const n = s.net.length; for (const g of s.palette) { const t = Array(n).fill(g).join(","); const r = grade(s, t) as Any; if (r.correct === false) return t; } return ""; }
    case "MOVES": { const a = s.moves.find((m) => !s.expected.split(",").every((e) => e === m.id))!; return a.id; }
    case "LAB": { const g = s.answer; return String(g.expected > g.n / 2 ? 0 : g.n); }
    case "PTABLE": return s.expected.map((z) => (z === 1 ? 2 : z - 1)).join(",");
    case "CELLS": case "TOUCHE": return [...s.expected].map((c) => (c === "1" ? "0" : "1")).join("");
  }
}
