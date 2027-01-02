import { readFileSync } from "node:fs";
import { Color, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CATALOGUE } from "../src/selection-3d";
import { Athlete } from "../src/selection-3d/athlete";
import { lire } from "../src/trois-d/lire";
import type { Commun } from "../src/trois-d/matiere";

const D = new URL("../../../apps/web/public/univers-3d/selection/", import.meta.url).pathname, pieces = async () => lire(new Uint8Array(readFileSync(D + CATALOGUE.fichiers.joueurs)).buffer);
const commun = Object.fromEntries(["detail", "lueur", "teinteLueur", "lisere", "r0d", "r0c", "r1d", "r1c", "amb"].map((k) => [k, { value: new Color() }])) as unknown as Commun;
const POSES = ["pret", "vise", "frappe", "garde", "plonge", "tient", "glisse", "genoux", "poing", "sacre", "tete", "bras", "court", "debout", "applaudit"];

describe("les athlètes du Cratère", () => {
  it("chaque apparence et chaque numéro trouvent leurs pièces", async () => { const p = await pieces(); for (let i = 0; i < 100; i++) expect(() => new Athlete(p, { hair: i % 8, hairColor: i % 6, skin: i % 4, eyes: i % 4, mark: i % 5, outfit: i % 5 }, commun, true, i, (i % 2) as 0 | 1)).not.toThrow(); });
  it("aucun membre ne se décroche, dans aucune posture, debout comme à terre", async () => {
    const a = new Athlete(await pieces(), { hair: 0, hairColor: 0, skin: 0, eyes: 0, mark: 3, outfit: 0 }, commun, true, 9, 0);
    for (const h of POSES) { a.passe(h); for (let t = 0; t < 1.4; t += 1 / 30) { a.avance(1 / 30, t); a.g.updateMatrixWorld(true); a.g.traverse((o) => { const q = o.getWorldPosition(new Vector3()); expect(Number.isFinite(q.x + q.y + q.z), h).toBe(true); expect(q.y, `${h} sous le sol`).toBeGreaterThan(-0.05); expect(q.length(), h).toBeLessThan(2.6); }); } }
  });
});
