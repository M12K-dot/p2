import { calage, SANS_CALAGE, type Calage } from "../src/trois-d/cale";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CATALOGUE as ACADEMIE } from "../src/academie-3d";
import { MODES_3D as MODES_ACADEMIE } from "../src/academie-3d/types";
import { CATALOGUE as EPREUVES } from "../src/epreuves-3d";
import { MODES_3D as MODES_EPREUVES } from "../src/epreuves-3d/types";
import { CATALOGUE } from "../src/furtive-3d";
import { MODES_3D } from "../src/furtive-3d/types";
import { CATALOGUE as SELECTION } from "../src/selection-3d";
import { MODES_3D as SELECTION_3D } from "../src/selection-3d/types";
import { CATALOGUE as COMPTOIR } from "../src/comptoir-3d";
import { MODES_3D as MODES_COMPTOIR } from "../src/comptoir-3d/types";
import { Geste, type SorteGeste } from "../src/trois-d/gestes";
import { lire } from "../src/trois-d/lire";
import type { Catalogue } from "../src/trois-d/monte";
import { Personnage, POSTURES } from "../src/trois-d/personnage";
import { REGLAGES, Vigie, devine } from "../src/trois-d/qualite";
import { lance } from "../src/trois-d/scene";
import type { Place } from "../src/trois-d/types";

/** Un univers en volume s'ajoute ici : ses fichiers et son catalogue sont alors vérifiés comme les autres. */
const UNIVERS: Record<string, { cat: Catalogue<never>; modes: readonly string[]; /** Des mondes d'exemple, pour les modes dont les fichiers en dépendent. */ mondes?: Record<string, unknown[]> }> = { epreuves: { cat: EPREUVES as never, modes: MODES_EPREUVES }, furtive: { cat: CATALOGUE as never, modes: MODES_3D, mondes: { "la-cible": [0, 1, 2, 3].map((kind) => ({ kind })), "la-traque": [0, 1, 2, 3].map((kind) => ({ kind })) } }, selection: { cat: SELECTION as never, modes: SELECTION_3D } };
UNIVERS.academie = { cat: ACADEMIE as never, modes: MODES_ACADEMIE, mondes: { exorcisme: ["a", "b", "c", "d"].map((topic) => ({ total: 3, seals: [{ subject: "M", topic }] })) } };
UNIVERS.comptoir = { cat: COMPTOIR as never, modes: MODES_COMPTOIR };
const DOSSIER = new URL("../../../apps/web/public/univers-3d/", import.meta.url).pathname, nav = (deviceMemory: number, hardwareConcurrency = 8, saveData = false) => ({ deviceMemory, hardwareConcurrency, connection: { saveData } });
const ELEVES = ["tete", "torse", "bras", "avant", "cuisse", "tibia", "fronde", "poche", "boulette", "pupitre", "garde", "rire", "yeux-0", "yeux-1", "yeux-3", ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `cheveux-${k}`), ...[1, 2, 3, 4].map((k) => `marque-${k}`)];

it("aucun fichier 3D ne traîne hors d'un univers connu", () => { expect(readdirSync(DOSSIER).sort()).toEqual(Object.keys(UNIVERS).sort()); });
for (const [u, { cat, modes, mondes }] of Object.entries(UNIVERS)) describe(`fichiers 3D : ${u}`, () => {
  const D = `${DOSSIER}${u}/`, F = cat.fichiers, charge = (mode: string) => (mondes?.[mode] ?? [{}]).map((world) => cat.modes[mode]!({ mode, world } as never));
  it("la liste suit le dossier : aucun fichier absent, aucun oublié", () => { expect(Object.values(F).sort()).toEqual(readdirSync(D).filter((f) => f.endsWith(".bin")).sort()); expect(Object.keys(cat.modes).sort()).toEqual([...modes].sort()); });
  for (const nom of Object.keys(F)) it(`${nom} : des nombres sains, des triangles dans les bornes`, async () => {
    expect(existsSync(D + F[nom])).toBe(true); const { geo } = await lire(new Uint8Array(readFileSync(D + F[nom])).buffer); expect(Object.keys(geo).length).toBeGreaterThan(0);
    for (const [k, g] of Object.entries(geo)) { const p = g.getAttribute("position"), i = g.index!; expect(i.count % 3, k).toBe(0); let haut = 0; for (let q = 0; q < i.count; q++) haut = Math.max(haut, i.getX(q)); expect(haut, k).toBeLessThan(p.count); g.computeBoundingSphere(); expect(Number.isFinite(g.boundingSphere!.radius) && g.boundingSphere!.radius < 80, k).toBe(true); }
  });
  it("une partie charge moins de 800 Ko, et annonce à peu près son poids", () => { for (const mode of modes) for (const m of charge(mode)) { const t = Object.values(m.charge).reduce((a, n) => a + statSync(D + F[n]!).size, 0); expect(t, mode).toBeLessThan(800 * 1024); expect(Math.abs(t - m.poids) / t, mode).toBeLessThan(0.25); } });
});
it("les élèves de La Classe Furtive ont toutes leurs pièces", async () => { const { geo } = await lire(new Uint8Array(readFileSync(`${DOSSIER}furtive/${CATALOGUE.fichiers.eleves}`)).buffer); for (const p of ELEVES) expect(Object.keys(geo)).toContain(p); });

describe("ce que les pages ont le droit de charger", () => {
  const LEGERS = ["gestes", "son", "types"], racine = new URL("../../../apps/web/src/", import.meta.url).pathname;
  it("le moteur 3D n'arrive qu'à l'ouverture du jeu", () => { const fautes = readdirSync(racine, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).filter((f) => [...readFileSync(racine + f, "utf8").matchAll(/^import (?!type).*from "(three|@p2\/game\/src\/(?:trois-d|[a-z-]+-3d)[^"]*)"/gm)].some((m) => !LEGERS.some((l) => m[1] === `@p2/game/src/trois-d/${l}`) && !/^@p2\/game\/src\/[a-z-]+-3d\/types$/.test(m[1]!))); expect(fautes).toEqual([]); });
  it("les fichiers légers n'ont pas Three.js", () => {
    const src = new URL("../src/", import.meta.url).pathname, types = readdirSync(src).filter((d) => d.endsWith("-3d") && existsSync(`${src}${d}/types.ts`)).map((d) => `${d}/types.ts`);
    for (const f of [...LEGERS.map((l) => `trois-d/${l}.ts`), ...types]) expect(readFileSync(src + f, "utf8"), f).not.toMatch(/^(import|export) (?!type|const).*from/m);
  });
});

describe("gestes", () => {
  const P: Place[] = [{ x: 100, y: 100, r: 20, vu: true }, { x: 300, y: 100, r: 20, vu: true }, { x: 200, y: 400, r: 20, vu: false }, { x: 200, y: 500, r: 20, vu: true, source: true }];
  const joue = (sorte: SorteGeste, trace: [x: number, y: number, t: number][], fin: number) => { const g = new Geste(sorte, trace[0]![0], trace[0]![1], false, 0, () => P, (v) => { let b: number | null = null, d0 = 60; P.forEach((p, i) => { const d = Math.hypot(p.x - v.x, p.y - v.y); if (p.vu && !p.source && d < d0) { d0 = d; b = i; } }); return b; }); let plein = false; for (let t = 16; t <= fin; t += 16) { const q = [...trace].reverse().find((x) => x[2] <= t)!, n = trace.find((x) => x[2] > t), k = n ? (t - q[2]) / (n[2] - q[2]) : 0; g.bouge(n ? q[0] + (n[0] - q[0]) * k : q[0], n ? q[1] + (n[1] - q[1]) * k : q[1], t); plein ||= !!g.image(t)?.plein; } return { fin: g.lache(fin), plein }; };
  it("toucher brièvement choisit un point, dans tous les gestes", () => { for (const s of ["tendre", "lancer", "glisser", "maintenir", "frotter", "toucher"] as const) expect(joue(s, [[104, 98, 0]], 60).fin, s).toEqual({ at: 0, de: null, sorte: "touche" }); });
  it("un point caché ne se touche pas", () => { expect(joue("toucher", [[200, 410, 0]], 60).fin).toBeNull(); });
  it("tendre : relâché trop tôt choisit, bien tendu joue", () => { expect(joue("tendre", [[250, 300, 0], [300, 105, 120]], 200).fin).toMatchObject({ at: 1, sorte: "choisit" }); expect(joue("tendre", [[250, 300, 0], [300, 105, 300]], 700).fin).toMatchObject({ at: 1, sorte: "joue" }); expect(joue("tendre", [[250, 300, 0]], 700).fin).toBeNull(); });
  it("lancer : un coup de doigt part, un doigt qui s'arrête vise seulement", () => { expect(joue("lancer", [[200, 300, 0], [250, 205, 190]], 192).fin).toMatchObject({ at: 1, sorte: "joue" }); expect(joue("lancer", [[200, 300, 0], [250, 205, 190]], 800).fin).toMatchObject({ at: 1, sorte: "choisit" }); });
  it("glisser : de l'objet au point, et nulle part ailleurs", () => { expect(joue("glisser", [[200, 500, 0], [100, 102, 400]], 480).fin).toEqual({ at: 0, de: 3, sorte: "joue" }); expect(joue("glisser", [[350, 450, 0], [100, 102, 400]], 480).fin).toMatchObject({ sorte: "touche" }); });
  it("maintenir : plein au bout du temps, jamais avant", () => { expect(joue("maintenir", [[100, 100, 0]], 500)).toMatchObject({ plein: false, fin: { at: 0, sorte: "choisit" } }); expect(joue("maintenir", [[100, 100, 0]], 1100).plein).toBe(true); });
  it("frotter : il faut aller et venir", () => { expect(joue("frotter", [[100, 100, 0]], 1500).plein).toBe(false); expect(joue("frotter", Array.from({ length: 24 }, (_, i) => [100 + (i % 2 ? 35 : -35), 100, i * 70] as [number, number, number]), 1700).plein).toBe(true); });
});

describe("personnages", () => {
  const monde = async () => { const pieces = await lire(new Uint8Array(readFileSync(`${DOSSIER}furtive/${CATALOGUE.fichiers.eleves}`)).buffer); return new Personnage({ pieces, matiere: {} as never, tete: ["tete", "yeux-0", "cheveux-1"] }); };
  it("toutes les postures donnent des membres bien placés", async () => { const p = await monde(); for (const h of Object.keys(POSTURES)) { p.passe(h); for (let t = 0; t < 1.2; t += 1 / 30) p.avance(1 / 30, t); p.g.traverse((o) => { expect(Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.quaternion.w), h).toBe(true); }); expect(p.bassin.position.y, h).toBeGreaterThan(0.35); } });
  it("il arrive où on l'envoie, tourné vers son chemin", async () => { const p = await monde(), but = new Vector3(2, 0, -1); let la = false; void p.va(but, 2).then(() => { la = true; }); p.passe("marche"); for (let t = 0; t < 2; t += 1 / 30) { p.avance(1 / 30, t); await null; } expect(la).toBe(true); expect(p.g.position.distanceTo(but)).toBeLessThan(0.02); expect(Math.abs(p.g.rotation.y - Math.atan2(2, -1))).toBeLessThan(0.05); });
  it("un objet lancé part de la main et finit sur la cible", () => { const f = lance(new Vector3(0, 1, 5), new Vector3(1, 2, 0), 0.5), v = new Vector3(); f(0, v); expect(v.distanceTo(new Vector3(0, 1, 5))).toBeLessThan(1e-9); f(1, v); expect(v.distanceTo(new Vector3(1, 2, 0))).toBeLessThan(1e-9); });
});

describe("niveau d'image", () => {
  it("reste prudent sur un petit appareil et généreux sur un grand", () => {
    expect(devine("Mali-G52 MC2", nav(4), true)).toBe("legere"); expect(devine("Adreno (TM) 506", nav(4), true)).toBe("legere"); expect(devine("PowerVR Rogue GE8320", nav(3), true)).toBe("legere"); expect(devine("Apple GPU", nav(8), true)).toBe("haute"); expect(devine("Adreno (TM) 740", nav(8), true)).toBe("haute"); expect(devine("Adreno (TM) 642L", nav(6), true)).toBe("moyenne"); expect(devine("puce inconnue", nav(4), true)).toBe("moyenne");
    expect(devine("Adreno (TM) 740", nav(8, 8, true), true)).toBe("legere"); // économie de données
  });
  it("baisse d'un cran quand ça rame, puis rend la main à la version dessinée", () => {
    const v = new Vigie("haute"), file = (ms: number, n: number) => { let r: unknown = null; for (let i = 0; i < n; i++) r = v.image(ms) ?? r; return r; };
    expect(file(16, 400)).toBeNull(); expect(file(900, 50)).toBeNull(); expect(file(34, 90)).toBe("moyenne"); expect(file(34, 200)).toBe("legere"); expect(file(40, 400)).toBeNull(); expect(file(80, 200)).toBe("repli");
  });
  it("la version légère n'a ni reflet, ni flou, ni lissage", () => { const l = REGLAGES.legere; expect([l.reflet, l.flou, l.lisse, l.vitesse]).toEqual([0, 0, 0, false]); });
});

describe("la caméra évite les commandes", () => {
  const W = 400, H = 800, p = (x: number, y: number, vu = true): Place => ({ x: x * W, y: y * H, r: 20, vu }), pose = (l: [number, number][], c: Calage) => l.map(([x, y]) => p(x, (y - 0.5) / c.recul + 0.5 - c.monte));
  it("rien ne bouge quand tout est déjà visible, ou à côté des commandes", () => { expect(calage([p(0.5, 0.3), p(0.5, 0.6)], W, H, 0.25, 1, SANS_CALAGE)).toEqual(SANS_CALAGE); expect(calage([p(0.5, 0.3), p(0.05, 0.9)], W, H, 0.25, 0.5, SANS_CALAGE)).toEqual(SANS_CALAGE); expect(calage([p(0.5, 0.9, false)], W, H, 0.25, 1, SANS_CALAGE)).toBeNull(); });
  it("un point caché remonte juste au-dessus, et n'y revient pas", () => { const l: [number, number][] = [[0.5, 0.4], [0.5, 0.85]], c = calage(pose(l, SANS_CALAGE), W, H, 0.25, 1, SANS_CALAGE)!, q = pose(l, c); expect(c.recul).toBe(1); expect(q[1]!.y / H).toBeCloseTo(0.715, 3); const d = calage(q, W, H, 0.25, 1, c)!; expect(d.monte).toBeCloseTo(c.monte, 6); expect(d.recul).toBeCloseTo(c.recul, 6); });
  it("s'il n'y a pas la place, elle recule : le haut reste visible aussi", () => { const l: [number, number][] = [[0.5, 0.12], [0.5, 0.88]], c = calage(pose(l, SANS_CALAGE), W, H, 0.25, 1, SANS_CALAGE)!, q = pose(l, c); expect(c.recul).toBeGreaterThan(1); expect(q[0]!.y / H).toBeGreaterThan(0.095); expect(q[1]!.y / H).toBeLessThan(0.72); });
});
