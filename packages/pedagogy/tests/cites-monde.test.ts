/** Le monde qui dure : il garde ses traces, reste ouvert à tous, et ne punit jamais une absence. */
import { describe, expect, it } from "vitest";
import { RuleError } from "../src/univers";
import { CAPITALES } from "../src/univers/cites-libres/carte";
import { MondeRules, ROMPRE, SUJETS, calendrier, codeTraite, deposer, endormies, etageDe, fonder, naitre, options, possede, taux, touche, tourner, troquer, verser, type Monde } from "../src/univers/cites-libres/monde";
import { vivre } from "./cites-monde-sim";

const R = MondeRules.parse({}), vide = [0, 0, 0, 0, 0, 0], neuf = (seed = 3) => naitre(seed, 10, R), code = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof RuleError) return e.code; throw e; } return null; };
const sain = (m: Monde) => { CAPITALES.forEach((i, g) => { expect(m.iles[i]!.a).toBe(g); expect(possede(m, g).length).toBeGreaterThanOrEqual(2); }); for (const q of m.guildes) { for (const x of [...q.jauges, ...q.bat, ...q.confiance]) { expect(Number.isFinite(x)).toBe(true); expect(x).toBeGreaterThanOrEqual(0); } } expect(m.marche.every((x) => Number.isInteger(x) && x >= 0)).toBe(true); expect(m.journal.length).toBeLessThanOrEqual(90); expect(JSON.parse(JSON.stringify(m))).toEqual(m); };

describe("plusieurs semaines, avec de vraies parties", () => {
  const cas: [string, number[]][] = [["un seul élève", [1, 0, 0, 0, 0, 0]], ["deux petites guildes", [2, 2, 0, 0, 0, 0]], ["une classe de vingt-cinq", [5, 5, 4, 4, 4, 3]], ["une guilde pleine et des petites", [12, 3, 3, 2, 0, 0]]];
  it.each(cas)("%s : le monde bouge, et personne ne le garde pour soi", (_, eleves) => {
    for (const seed of [1, 2, 3]) { const v = vivre({ seed, semaines: 16, eleves, verifier: sain }); expect(Math.max(...v.iles.flat())).toBeLessThanOrEqual(9); for (let i = 3; i < 16; i += 4) expect(Math.max(...v.iles[i]!)).toBeLessThanOrEqual(R.keep + 3); for (const k of ["ile", "mission", "menace", "evenement", "defi", "pacte", "saison"]) expect(v.faits[k] ?? 0, k).toBeGreaterThan(0); expect(new Set(v.iles.map((x) => x.join())).size).toBeGreaterThan(2); }
  }, 60_000);
  it("une guilde absente ne perd jamais plus d'une île par semaine, ni sa capitale, ni l'île d'à côté", () => {
    for (const seed of [1, 2, 3, 4]) { const v = vivre({ seed, semaines: 14, eleves: [5, 4, 4, 3, 0, 0], venir: (g, s) => (g === 0 && s >= 3 ? 0 : 0.9), verifier: sain }); let was = v.iles[2]![0]!; for (const x of v.iles.slice(3)) { expect(was - x[0]!).toBeLessThanOrEqual(1); expect(x[0]).toBeGreaterThanOrEqual(2); was = x[0]!; } }
  }, 60_000);
  it("un seul élève, de retour, fait bouger sa cité plus que les guerriers", () => { let solo = 0, wild = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const v = vivre({ seed, semaines: 10, eleves: [1, 0, 0, 0, 0, 0], venir: () => 1 }); solo += v.monde.guildes[0]!.prestige; wild += v.monde.guildes.slice(1).reduce((t, q) => t + q.prestige, 0) / 5; } expect(solo).toBeGreaterThan(wild * 0.8); }, 60_000);
});
it("la même semaine rejouée donne le même monde", () => { const a = neuf(), b = neuf(); for (let k = 0; k < 6; k++) { tourner(a, [], vide, R); tourner(b, [], vide, R); } expect(a).toEqual(b); });
it("au départ : six cités, deux îles chacune, tenues par des guerriers, aux noms tous différents", () => { const m = neuf(); sain(m); expect(m.guildes.every((q) => !q.fondee)).toBe(true); expect(new Set(m.guildes.map((q) => q.ens.nom.join())).size).toBe(6); expect(new Set(m.guildes.map((q) => q.ens.teinte)).size).toBe(6); });

describe("fonder une guilde", () => {
  const f = { nom: [1, 1] as [number, number], forme: 2, motif: 4, teinte: 5, spec: 1, devise: 3, appel: null };
  it("prend une cité libre, échange les couleurs, refuse un nom pris et une cité déjà fondée", () => { const m = neuf(); fonder(m, 2, f, true); expect(m.guildes[2]).toMatchObject({ fondee: true, spec: 1, ens: { nom: [1, 1], teinte: 5 } }); expect(new Set(m.guildes.map((q) => q.ens.teinte)).size).toBe(6); expect(code(() => fonder(m, 2, { ...f, nom: [2, 2] }, true))).toBe("cite-prise"); expect(code(() => fonder(m, 3, f, true))).toBe("nom-pris"); });
  it("une guilde désertée une saison entière revient aux guerriers, sans rien perdre de sa ville", () => { const m = neuf(); fonder(m, 2, f, true); m.guildes[2]!.bat[1] = 20; for (let k = 0; k < R.season; k++) tourner(m, [], vide, R); expect(m.guildes[2]!.fondee).toBe(false); expect(m.guildes[2]!.bat[1]).toBeGreaterThanOrEqual(20); expect(m.guildes[2]!.ens.nom).toEqual([1, 1]); });
});
describe("les décisions", () => {
  it("le choix le plus voté passe ; une loi se remplace, une figure vient du jeu", () => { const m = neuf(), ok = options(m, 0, "loi", R); tourner(m, [{ g: 0, sujet: "loi", choix: ok[1]!, n: 3 }, { g: 0, sujet: "loi", choix: ok[0]!, n: 2 }], [5, 0, 0, 0, 0, 0], R); expect(m.guildes[0]!.loi).toBe(ok[1]); });
  it("un traité demande les deux cités ; le rompre a un préavis d'une semaine et dédommage", () => {
    const m = neuf(), vote = (g: number, choix: number) => ({ g, sujet: "traite" as const, choix, n: 2 }), here = [2, 2, 2, 2, 2, 2]; tourner(m, [vote(0, codeTraite(1, 2))], here, R); expect(m.pactes).toHaveLength(0); tourner(m, [vote(0, codeTraite(1, 2)), vote(1, codeTraite(0, 2))], here, R); expect(m.pactes).toMatchObject([{ a: 0, b: 1, genre: 2, rompu: null }]);
    expect(options(m, 0, "traite", R)).toContain(ROMPRE + 1); expect(options(m, 0, "defi", R).some((i) => m.iles[i]!.a === 1)).toBe(false); tourner(m, [vote(0, ROMPRE + 1)], here, R); expect(m.pactes[0]!.rompu).toBe(0); expect(m.pactes[0]!.fin).toBe(m.semaine); tourner(m, [], here, R); expect(m.pactes).toHaveLength(0); expect(m.journal.some((f) => f.k === "pacte-rompu")).toBe(true);
  });
  it("une bataille est fixée deux semaines d'avance, et les efforts des deux camps s'ajoutent jusque-là", () => {
    const m = neuf(); for (const x of m.iles) if (x.a === -1) x.a = 1; const at = options(m, 0, "defi", R)[0]!; tourner(m, [{ g: 0, sujet: "defi", choix: at, n: 1 }], [3, 3, 3, 3, 3, 3], R); const b = m.batailles.find((x) => x.a === 0)!; expect(b).toMatchObject({ ile: at, a: 0, b: 1, semaine: 12 }); expect(calendrier(m, R)[0]).toMatchObject({ k: "bataille", semaine: 12 });
    for (let k = 0; k < 9; k++) deposer(m, 0, { k: "effort", i: 0, n: 4 }, R); m.evenement = 0; m.batailles = [b]; tourner(m, [], [3, 3, 3, 3, 3, 3], R); m.evenement = 0; tourner(m, [], [3, 3, 3, 3, 3, 3], R); expect(m.journal.some((f) => f.k === "bataille-gagnee" && f.g === 0 && f.i === at)).toBe(true);
  });
  it("la pétition fait tomber la loi du monde, et pas avant le compte", () => { const m = neuf(); m.signatures = m.petition - 1; const a = structuredClone(m); tourner(a, [], vide, R); expect(a.gene).toBe(m.gene); m.signatures++; tourner(m, [], vide, R); expect(m.journal.some((f) => f.k === "loi-tombee")).toBe(true); });
  it("aucun sujet de vote ne désigne un élève", () => { const m = neuf(); for (const s of SUJETS) expect(options(m, 0, s, R).every((x) => Number.isInteger(x) && x < 30)).toBe(true); });
});
describe("la menace et les biens", () => {
  it("elle vient à la date du calendrier, et reste chassée si on l'a chassée", () => { const m = neuf(), when = calendrier(m, R).find((x) => x.k === "menace")!.semaine; while (m.semaine < when) { expect(m.menace).toBeNull(); tourner(m, [], vide, R); } expect(m.menace).not.toBeNull(); deposer(m, 0, { k: "harpon", i: 0, n: 12 }, R); deposer(m, 0, { k: "harpon", i: 0, n: 12 }, R); tourner(m, [], vide, R); expect(m.menace).toBeNull(); expect(m.iles.every((x) => x.brume === 0)).toBe(true); });
  it("troquer suit les réserves, et ne crée rien à partir de rien", () => { const m = neuf(); m.evenement = 5; m.gene = null; m.marche = [20, 20, 5, 40]; expect([taux(m, 0, 2), taux(m, 0, 3), taux(m, 0, 1)]).toEqual([1, 3, 2]); expect(troquer(m, [2, 0, 0, 0], 0, 3)).toEqual([0, 0, 0, 3]); expect(m.marche).toEqual([22, 20, 5, 37]); expect(code(() => troquer(m, [1, 0, 0, 0], 0, 1))).toBe("stock-insuffisant"); expect(code(() => troquer(m, [5, 0, 0, 0], 0, 0))).toBe("meme-bien"); expect(code(() => troquer(m, [5, 0, 0, 0], 0, 9))).toBe("invalide"); });
  it("donner des biens fait monter un bâtiment", () => { const m = neuf(), was = m.guildes[0]!.bat[1]!; expect(verser(m, 0, [0, 5, 0, 0], 1, 3, 1)).toEqual([0, 2, 0, 0]); expect(m.guildes[0]!.bat[1]).toBe(was + 6); expect([0, 5, 20, 45].map(etageDe)).toEqual([0, 1, 2, 3]); expect(code(() => verser(m, 0, [0, 5, 0, 0], 1, -3, 1))).toBe("invalide"); });
  it("un apport mal visé ne sort pas de chez soi", () => { const m = neuf(), sleep = endormies(m, R), far = m.iles.findIndex((_, i) => !touche(m, 0).includes(i) && m.iles[i]!.a !== 0); deposer(m, 0, { k: "influence", i: far, n: 4 }, R); expect(m.iles[far]!.poids[0]).toBe(0); expect(m.iles.filter((x, i) => x.poids[0]! > 0 && touche(m, 0).includes(i) && !sleep.includes(i))).toHaveLength(1); });
});
