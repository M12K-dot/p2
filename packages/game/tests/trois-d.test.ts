import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FICHIERS } from "../src/furtive-3d/fichiers";
import { lire } from "../src/trois-d/lire";
import { REGLAGES, Vigie, devine } from "../src/trois-d/qualite";

const DOSSIER = new URL("../../../apps/web/public/univers-3d/", import.meta.url).pathname, nav = (deviceMemory: number, hardwareConcurrency = 8, saveData = false) => ({ deviceMemory, hardwareConcurrency, connection: { saveData } });
const PIECES: Record<string, string[]> = { gymnase: ["sol"], eleves: ["tete", "torse", "bras", "avant", "cuisse", "tibia", "fronde", "poche", "boulette", "pupitre", "garde", "rire", "yeux-0", "yeux-1", "yeux-3", ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `cheveux-${k}`), ...[1, 2, 3, 4].map((k) => `marque-${k}`)], ...Object.fromEntries([0, 1, 2, 3].map((k) => [`automate-${k}`, ["tete", "bras-g", "bras-d", "jambes", "corps", "trappe", "ressort"]])) };

describe("fichiers 3D de La Cible", () => {
  it("la liste suit le dossier : aucun fichier absent, aucun oublié", () => { expect(Object.values(FICHIERS).sort()).toEqual(readdirSync(DOSSIER).filter((f) => f.endsWith(".bin")).sort()); expect(Object.keys(FICHIERS).sort()).toEqual(Object.keys(PIECES).sort()); });
  for (const [nom, pieces] of Object.entries(PIECES)) it(`${nom} : toutes ses pièces, des nombres sains, des triangles dans les bornes`, async () => {
    expect(existsSync(DOSSIER + FICHIERS[nom])).toBe(true);
    const { geo } = await lire(new Uint8Array(readFileSync(DOSSIER + FICHIERS[nom])).buffer); for (const p of pieces) expect(Object.keys(geo), p).toContain(p);
    for (const [k, g] of Object.entries(geo)) { const p = g.getAttribute("position"), i = g.index!; expect(i.count % 3, k).toBe(0); let haut = 0; for (let q = 0; q < i.count; q++) haut = Math.max(haut, i.getX(q)); expect(haut, k).toBeLessThan(p.count); g.computeBoundingSphere(); expect(Number.isFinite(g.boundingSphere!.radius) && g.boundingSphere!.radius < 20, k).toBe(true); }
  });
  it("une partie charge moins de 800 Ko de décor et de personnages", () => { const t = (n: string) => statSync(DOSSIER + FICHIERS[n]).size; for (const k of [0, 1, 2, 3]) expect(t("gymnase") + t("eleves") + t(`automate-${k}`)).toBeLessThan(800 * 1024); });
});

it("les pages ne chargent le moteur 3D qu'à l'ouverture du jeu", () => {
  const racine = new URL("../../../apps/web/src/", import.meta.url).pathname, fautes = readdirSync(racine, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).filter((f) => { const t = readFileSync(racine + f, "utf8"); return /^import (?!type).*from "(three|@p2\/game\/src\/(trois-d|furtive-3d))/m.test(t); });
  expect(fautes).toEqual([]);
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
