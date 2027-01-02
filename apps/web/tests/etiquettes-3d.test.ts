/** Les noms posés sur une scène en volume : entiers à l'écran, sous l'en-tête, au-dessus des commandes, sans se recouvrir. */
import { describe, expect, it } from "vitest";
import { Rng } from "@p2/pedagogy";
import { ecarte, type Boite, type Cadre } from "@/components/univers/volume/etiquettes";

const pose = (l: Boite[], c: Cadre) => ecarte(l, c).map((d, i) => ({ ...l[i]!, x: l[i]!.x + d.dx, y: l[i]!.y + d.dy }));
const recouvrent = (l: Boite[]) => l.flatMap((a, i) => l.slice(i + 1).filter((b) => (a.l + b.l) / 2 - Math.abs(a.x - b.x) > 1 && (a.h + b.h) / 2 - Math.abs(a.y - b.y) > 1)).length;
describe("noms sur la scène", () => {
  const c: Cadre = { W: 360, haut: 66, bas: 400, pancartes: [{ g: 260, d: 360, y: 88 }] };
  it("un nom qui a sa place ne bouge pas", () => expect(ecarte([{ x: 90, y: 200, l: 80, h: 20 }, { x: 250, y: 200, l: 80, h: 20 }], c)).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }]));
  it("rien ne passe sous le titre, sous une pancarte, sous les commandes, ni hors de l'écran", () => { const [a, b, d, e] = pose([{ x: 100, y: 20, l: 80, h: 20 }, { x: 300, y: 60, l: 60, h: 20 }, { x: -20, y: 250, l: 90, h: 20 }, { x: 180, y: 500, l: 90, h: 20 }], c); expect(a!.y).toBe(76); expect(b!.y).toBe(98); expect(d!.x).toBe(49); expect(e!.y).toBe(390); });
  it("cinq cartes serrées, aux noms longs : plus aucun nom n'en recouvre un autre", () => expect(recouvrent(pose([38, 108, 180, 252, 322].map((x) => ({ x, y: 360, l: 108, h: 20 })), c))).toBe(0));
  it("cent écrans tirés au hasard, huit noms : aucun recouvrement, tous dans le cadre", () => { const r = new Rng(3); for (let k = 0; k < 100; k++) { const p = pose(Array.from({ length: 8 }, () => ({ x: r.next() * 360, y: 80 + r.next() * 320, l: 50 + r.next() * 50, h: 20 })), c); expect(recouvrent(p), `écran ${k}`).toBe(0); for (const b of p) { expect(b.x - b.l / 2).toBeGreaterThan(3); expect(b.x + b.l / 2).toBeLessThan(357); expect(b.y + b.h / 2).toBeLessThan(400.1); expect(b.y - b.h / 2).toBeGreaterThan(65.9); } } });
});
