import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { sceaux } from "../src/univers";

const L = sceaux.loi, T = 1_800_000_000_000;
type Monde = sceaux.loi.Monde; type Joueur = sceaux.loi.Joueur;
/** Une campagne nue : `h` élèves puis `b` guerriers, tous dans la première colonie avec 40 points. */
function monde(h: number, b = 0): Monde {
  let u = 0; const g = L.Reglages.parse({ ouverts: [...L.AFFRONTEMENTS] }), gens = new Map<string, Joueur>();
  for (let i = 0; i < h + b; i++) gens.set(`p${i}`, { id: `p${i}`, guerrier: i >= h, niveau: 0.7, rang: 0, graine: i + 1, profil: "erudit", objectif: "fidele", c: { ...L.compteurs(0), colonies: [] }, zone: 0, points: 40, depense: 0, elan: 60, elanLe: T, captif: null, abri: null, relique: false, vuLe: T, statut: "ACTIF", stats: { ...L.STATS }, titres: [], bloques: [], ecole: null, classe: null, objectifFait: false, place: null, gagnant: false } as unknown as Joueur);
  return { g, debut: T, jour: 1, jours: 14, fini: false, roi: null, zones: g.colonies.map((c, i) => ({ id: `z${i}`, code: c.code, difficulte: c.difficulte, seuil: c.seuil, matieres: c.matieres, fermeeJusqua: null, relique: true, marques: {}, tenue: null })), gens, alliances: [], accords: [], propositions: [], lois: [], defis: [], missions: [], evenements: [], journal: [], fil: [], uid: () => `u${++u}` } as unknown as Monde;
}
const essais: sceaux.loi.Essai[] = [];
/** Joue une épreuve d'un bout à l'autre. */
function joue(m: Monde, id: string, d: sceaux.loi.Demande, juste: boolean, t = T + 1000) {
  const r = new Rng(4), p = L.commencer(m, id, d, { matieres: ["MATHS", "FR", "SCI", "HIST", "ANG"], base: 1 }, t, r), e = { id: m.uid(), par: id, sorte: p.sorte, zone: p.zone, defi: p.defi, cote: p.cote, cfg: p.cfg, difficultes: p.difficultes, matieres: p.matieres, rep: [], statut: "ENCOURS", le: t } as sceaux.loi.Essai;
  while (L.encore(e)) e.rep.push({ score: Number(juste), force: Number(juste), ms: 9000 }); L.finir(m, e, t, r); essais.push(e); return e;
}
const pts = (m: Monde) => [...m.gens.values()].map((j) => j.points);

describe("une réponse ratée ne fait rien, dans la grande campagne", () => {
  it("un duel raté ne part pas : l'autre n'en sait rien et personne ne perd", () => {
    const m = monde(2); joue(m, "p0", { sorte: "duel", contre: "p1" }, false); expect(m.defis).toHaveLength(0); expect(pts(m)).toEqual([40, 40]); const f = m.fil.filter((x) => x.k !== "titre"); expect(f.map((x) => x.k)).toEqual(["rate"]); expect(f[0]!.to).toEqual(["p0"]);
    joue(m, "p0", { sorte: "duel", contre: "p1" }, true); expect(m.defis).toHaveLength(1);
  });
  it("aucune épreuve ne coûte de points quand on rate", () => {
    for (const d of [{ sorte: "mission" }, { sorte: "territoire" }, { sorte: "defense" }, { sorte: "mosaique" }, { sorte: "survie" }, { sorte: "embuscade" }, { sorte: "capture" }, { sorte: "conditions", handicap: "les-deux" }, { sorte: "aller", vers: 1 }] as sceaux.loi.Demande[]) { const m = monde(2); joue(m, "p0", d, false); expect(pts(m), d.sorte).toEqual([40, 40]); expect(m.journal, d.sorte).toHaveLength(0); expect(m.zones[0]!.marques).toEqual({}); }
  });
  it("le Roi des Fléaux ne perd rien sur une erreur", () => {
    const m = monde(1); m.roi = { vie: 200, max: 200 }; joue(m, "p0", { sorte: "roi" }, false); expect(m.roi.vie).toBe(200); expect(m.gens.get("p0")!.stats.roi).toBe(0); joue(m, "p0", { sorte: "roi" }, true); expect(m.roi.vie).toBeLessThan(200);
  });
  it("en survie, une erreur recommence la série sans rien reprendre", () => {
    const m = monde(1), r = new Rng(4), p = L.commencer(m, "p0", { sorte: "survie" }, { matieres: ["MATHS"], base: 1 }, T, r), e = { id: "x", par: "p0", ...p, rep: [], statut: "ENCOURS", le: T } as unknown as sceaux.loi.Essai, rep = [1, 1, 0, 1, 0]; for (const s of rep) e.rep.push({ score: s, force: s, ms: 1 });
    const m2 = monde(1), e2 = { ...e, rep: e.rep.slice(0, 2) }; L.finir(m, e, T, r); L.finir(m2, e2, T, r); expect(m.gens.get("p0")!.points).toBeGreaterThan(m2.gens.get("p0")!.points); expect(m2.gens.get("p0")!.points).toBeGreaterThan(40);
  });
  it("duel d'équipe : celui qui a raté n'a pas de part ; un guerrier seul ne fait rien gagner au camp", () => {
    const m = monde(3); m.alliances = [{ id: "a", membres: ["p0", "p1"], depuis: 1 }] as never; const n = essais.length; joue(m, "p0", { sorte: "equipe", contre: "p2" }, true); const d = m.defis[0]!; joue(m, "p1", { sorte: "equipe", defi: d.id }, false); joue(m, "p2", { sorte: "equipe", defi: d.id }, false);
    L.regler(m, d, essais.slice(n), T + 9000); expect(m.gens.get("p0")!.points).toBeGreaterThan(40); expect(m.gens.get("p1")!.points).toBe(40);
  });
  it("un guerrier allié attend qu'un vrai élève de l'alliance réussisse", () => {
    const m = monde(1, 2); m.alliances = [{ id: "a", membres: ["p0", "p1"], depuis: 1 }] as never; expect(L.porte(m, "p1")).toBe(false); joue(m, "p1", { sorte: "territoire" }, true); expect(m.zones[0]!.marques).toEqual({ "j:p1": 1 });
    joue(m, "p0", { sorte: "mission" }, false); expect(L.porte(m, "p1")).toBe(false); joue(m, "p0", { sorte: "mission" }, true); expect(L.porte(m, "p1")).toBe(true); expect(L.porte(m, "p2")).toBe(true);
  });
});
