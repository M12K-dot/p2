import { describe, expect, it } from "vitest";
import { engineOf } from "@p2/pedagogy";
import { MODES, partie } from "../dev/cites/banc.mjs";
import { planDe, type Plan } from "../src/cites-libres/scenes";
import { MUETS, raconter } from "../src/cites-libres/recit";

/** Un petit téléphone, un téléphone courant, un grand, une tablette, un ordinateur. */
const TAILLES: [number, number][] = [[320, 290], [360, 310], [390, 330], [640, 460], [900, 540]];
type Boite = { id: string; x0: number; x1: number; y0: number; y1: number; z: number };
const boites = (p: Plan): Boite[] => p.textes.map((t) => ({ id: t.id, x0: t.x - t.l * t.ax, x1: t.x + t.l * (1 - t.ax), y0: t.y - t.s * 0.42, y1: t.y + t.s * 0.42, z: t.z }));
const croise = (a: Boite, b: Boite, m = 1) => a.x0 < b.x1 - m && b.x0 < a.x1 - m && a.y0 < b.y1 - m && b.y0 < a.y1 - m;
function defauts(p: Plan): string[] {
  const out: string[] = [], b = boites(p);
  for (const t of b) if (t.x0 < 0 || t.x1 > p.W || t.y0 < 0 || t.y1 > p.H) out.push(`coupé ${t.id}`);
  b.forEach((a, i) => { for (const c of b.slice(i + 1)) if (croise(a, c)) out.push(`texte sur texte ${a.id} ${c.id}`); });
  for (const t of b) for (const s of p.sprites) if (s.z >= t.z && croise(t, { id: s.id, x0: s.x, x1: s.x + s.w - 3, y0: s.y, y1: s.y + s.h - 3, z: s.z }, 1.5)) out.push(`caché ${t.id} par ${s.id}`);
  // une plaque ne recouvre pas le texte d'une autre, même dessous
  for (const s of p.sprites) if (s.id.endsWith(":p")) for (const t of b) if (!t.id.startsWith(s.id.slice(0, -2)) && croise(t, { id: s.id, x0: s.x, x1: s.x + s.w - 4, y0: s.y, y1: s.y + s.h - 4, z: 0 }, 1.5)) out.push(`plaque ${s.id} et texte ${t.id}`);
  for (const t of p.textes) if (t.s < (p.W < 340 ? 8 : 8.8)) out.push(`trop petit ${t.id} « ${t.t} » ${t.s.toFixed(1)}`);
  for (const z of p.zones) { if (z.x - z.rx < -4 || z.x + z.rx > p.W + 4 || z.y - z.ry < -4 || z.y + z.ry > p.H + 4) out.push(`zone dehors ${z.id}`); if (z.rx * 2 < 34 || z.ry * 2 < 30) out.push(`zone trop petite ${z.id} ${(z.rx * 2).toFixed(0)}x${(z.ry * 2).toFixed(0)}`); }
  return [...new Set(out)];
}

describe.each(MODES)("la scène de %s", (mode) => {
  const variantes = engineOf("cites-libres", mode)!.variants;
  it("rien n'est coupé, caché ni posé sur un autre texte, à toutes les tailles, dans les deux langues", () => {
    const mal = new Map<string, number>();
    for (const [n, variante] of variantes.entries()) for (const en of [false, true]) for (const count of [0, 12]) {
      const g = partie(mode, { seed: 11 + n * 7 + count, variante, en, count }); let over = false;
      for (let r = 0; r < 14 && !over; r++) { for (const [W, H] of TAILLES) for (const vide of [true, false]) for (const d of defauts(planDe(g.model(true, vide), W, H))) mal.set(`${W} ${d}`, (mal.get(`${W} ${d}`) ?? 0) + 1); over = !!g.round().outcome; }
    }
    expect([...mal].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k} (${v})`)).toEqual([]);
  }, 60_000);
  it("chaque zone qui s'allume propose un début de coup que le moteur accepte", () => {
    for (const variante of variantes) { const g = partie(mode, { variante, seed: 5 }); let over = false; for (let r = 0; r < 12 && !over; r++) { const p = planDe(g.model(true, true), 390, 330); expect(p.zones.some((z) => z.ok)).toBe(true); for (const z of p.zones) expect(Object.keys(z.geste).length).toBeGreaterThan(0); over = !!g.round().outcome; } }
  });
  it("un raté ne lance rien : aucun geste ne part de qui a raté, et le mien se montre", () => {
    for (const variante of variantes) for (const seed of [3, 8]) {
      const g = partie(mode, { variante, seed }); for (let r = 0; r < 14; r++) {
        const avant = g.model(true), rate = r % 2 ? "moi" : "tous", o = g.round(rate), rates = new Set(o.events.filter((e) => e.k === "rate").map((e) => e.s)), x = raconter(avant, o.events);
        expect(x.rate).toBe(rates.has(0)); for (const t of x.avant) if (t.g === "vole" && t.qui !== undefined) { expect(rates.has(t.qui)).toBe(false); expect(t.a).not.toBe(t.de); } for (const t of x.avant) if (t.g === "vole") expect([...rates].map((s) => `s${s}`)).not.toContain(t.de); if (o.outcome) break;
      }
    }
  });
  it("tout ce qui se passe se voit, et chaque geste arrive à une place qui existe", () => {
    const muet = new Set<string>(), perdu = new Set<string>();
    for (const variante of variantes) for (const seed of [1, 2, 3, 4]) { const g = partie(mode, { variante, seed }); for (let r = 0; r < 14; r++) { const avant = g.model(true), o = g.round(r % 3 ? "" : "juste"), apres = g.model(false), A = planDe(avant, 390, 330).ancres, B = planDe(apres, 390, 330).ancres; for (const e of o.events) { if (MUETS.has(e.k)) continue; const one = raconter(avant, [e]); if (!one.avant.length && !one.apres.flat().length) muet.add(e.k); for (const t of one.avant) { if ("a" in t && !A[t.a]) perdu.add(`${e.k} ${t.a}`); } for (const t of one.apres.flat()) if ("a" in t && !B[t.a]) perdu.add(`${e.k} ${t.a.replace(/\d+/, "#")} après`); } if (o.outcome) break; } }
    expect([...muet]).toEqual([]); expect([...perdu]).toEqual([]);
  });
});
