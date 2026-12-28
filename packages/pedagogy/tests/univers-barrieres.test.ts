/** La Loi des Barrières, partie rapide : chaque règle du mode a son essai. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, sceaux, type Move } from "../src/univers";
import type { BarrieresState, BarrieresView } from "../src/univers/academie-des-sceaux/barrieres/partie";
import { TOPICS } from "./univers-sim";

const { loi } = sceaux, e = engineOf("academie-des-sceaux", "la-loi-des-barrieres")!;
type S = BarrieresState;
/** Tout le monde dans la première colonie, sans événement qui dérange. */
const start = (n: number, o: { variant?: string; seed?: number } = {}): S => {
  const s = e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, () => ({ bot: false, skill: 0, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant ?? "barrieres", short: false, week: 1 }) as S;
  s.joueurs.forEach((j) => { j.colonie = 0; j.profil = "erudit"; j.points = 0; j.objectif = "legislateur"; }); s.annonce = null; s.evenement = null; s.zones.forEach((z) => { z.seuil = 0; z.relique = false; }); s.g.ouverts = [...loi.AFFRONTEMENTS]; return s;
};
const mv = (seat: number, choice: object, score = 1, strength = score): Move<unknown> => ({ seat, choice, score, strength });
const step = (s: S, moves: Move<unknown>[], seed = 9) => { const r = e.resolve(s, moves, new Rng(seed)); return { ...r, state: r.state as S }; };
const ks = (ev: { k: string }[]) => ev.map((x) => x.k), no = (s: S, i: number, c: object) => { try { e.check(s, i, c); return null; } catch (x) { return (x as { code: string }).code; } };
const ally = (s: S, ...l: number[]) => { s.alliances = [{ id: 1, membres: l, depuis: 1 }]; };

describe("les neuf affrontements", () => {
  it("duel : le plus juste gagne la valeur de l'autre, qui n'en perd que la moitié et jamais plus qu'il n'a", () => {
    const s = start(2); s.joueurs[1]!.points = 60; const v = (e.view(s, 0) as BarrieresView).joueurs[1]!.valeur!, r = step(s, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "mission" }, 0)]);
    expect(r.events).toContainEqual(expect.objectContaining({ k: "duel", s: 0, o: 1 })); expect(r.state.joueurs[0]!.points).toBeGreaterThanOrEqual(v); expect(60 - r.state.joueurs[1]!.points).toBe(Math.round(v / 2));
    const z = start(2); expect(step(z, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "duel", on: 0 }, 0)]).state.joueurs[1]!.points).toBe(0);
  });
  it("duel : deux réponses égales ne font pas de vaincu, même si chacun visait l'autre", () => { const s = start(2), r = step(s, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "duel", on: 0 })]); expect(ks(r.events).filter((k) => k === "egalite")).toHaveLength(1); expect(r.state.joueurs[0]!.points).toBe(r.state.joueurs[1]!.points); });
  it("duel d'équipe : il faut un allié sur place, et l'équipe partage", () => {
    const s = start(4); expect(no(s, 0, { act: "equipe", on: 2 })).toBe("sans-allie"); ally(s, 0, 1); expect(no(s, 0, { act: "equipe", on: 1 })).toBe("allie-protege");
    const r = step(s, [mv(0, { act: "equipe", on: 2 }), mv(1, { act: "equipe", on: 2 }), mv(2, { act: "mission" }, 0), mv(3, { act: "mission" }, 0)]); expect(ks(r.events)).toContain("duel-equipe"); expect(r.state.joueurs[0]!.points).toBe(r.state.joueurs[1]!.points); expect(r.state.joueurs[0]!.points).toBeGreaterThan(0);
  });
  it("embuscade : cachée, elle prend le prochain attaquant ou le prochain arrivant, jamais un allié ni un éclaireur", () => {
    const base = step(start(3), [mv(0, { act: "embuscade" }), mv(1, { act: "mission" }, 0), mv(2, { act: "mission" }, 0)]); expect(base.events.find((x) => x.k === "piege")!.to).toEqual([0]);
    expect((e.view(base.state, 1) as BarrieresView).zones[0]!.piege).toBe(false); expect((e.view(base.state, 0) as BarrieresView).zones[0]!.piege).toBe(true);
    const s = base.state; s.joueurs[1]!.points = 50; const r = step(s, [mv(0, { act: "mission" }, 0), mv(1, { act: "duel", on: 2 }), mv(2, { act: "mission" }, 0)]); expect(r.events).toContainEqual(expect.objectContaining({ k: "embuscade", s: 0, o: 1 })); expect(r.state.pieges).toHaveLength(0);
    s.joueurs[1]!.profil = "eclaireur"; expect(ks(step(s, [mv(1, { act: "duel", on: 2 }), mv(2, { act: "mission" }, 0)]).events)).not.toContain("embuscade");
  });
  it("territoire : la marque la plus forte tient la colonie, qui rapporte à qui réussit sa manche", () => {
    let r = step(start(2), [mv(0, { act: "territoire" }), mv(1, { act: "mission" }, 0)]); expect(ks(r.events)).toContain("tenue"); expect(r.state.zones[0]!.tenue).toBe("j0");
    const had = r.state.joueurs[0]!.points; r = step(r.state, [mv(0, { act: "mission" }, 0), mv(1, { act: "mission" }, 0)]); expect(r.state.joueurs[0]!.points).toBe(had); { const x = step(r.state, [mv(0, { act: "mission" }), mv(1, { act: "mission" }, 0)]), n = x.events.find((q) => q.k === "mission")!.n!; expect(x.state.joueurs[0]!.points).toBe(had + n + r.state.r.territoire); }
    r = step(r.state, [mv(0, { act: "mission" }, 0), mv(1, { act: "territoire" })]); r = step(r.state, [mv(0, { act: "mission" }, 0), mv(1, { act: "territoire" })]); expect(r.state.zones[0]!.tenue).toBe("j1");
  });
  it("capture : un seul éclat par colonie, au plus juste ; il se perd en duel", () => {
    const s = start(2); expect(no(s, 0, { act: "capture" })).toBe("relique-prise"); s.zones[0]!.relique = true;
    const r = step(s, [mv(0, { act: "capture" }, 1, 0.8), mv(1, { act: "capture" }, 1, 1)]); expect(r.state.joueurs.map((j) => j.relique)).toEqual([false, true]); expect(ks(r.events)).toContain("trop-tard");
    expect(step(r.state, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "mission" }, 0)]).state.joueurs.map((j) => j.relique)).toEqual([true, false]);
  });
  it("défense : réussie, aucun duel n'atteint ; ratée, elle ne protège pas", () => {
    const s = start(2); s.joueurs[1]!.points = 60; expect(ks(step(s, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "defense" })]).events)).toContain("pare"); expect(step(s, [mv(0, { act: "duel", on: 1 }), mv(1, { act: "defense" }, 0)]).state.joueurs[1]!.points).toBeLessThan(60);
  });
  it("survie : la cagnotte monte à chaque réussite, ne perd rien à la première erreur, se touche en changeant d'action", () => {
    let r = step(start(2), [mv(0, { act: "survie" }), mv(1, { act: "mission" }, 0)]); const one = r.state.joueurs[0]!.cagnotte; r = step(r.state, [mv(0, { act: "survie" }), mv(1, { act: "mission" }, 0)]); expect(r.state.joueurs[0]!.cagnotte).toBeGreaterThanOrEqual(one * 3); expect(r.state.joueurs[0]!.points).toBe(0);
    expect(step(r.state, [mv(0, { act: "survie" }, 0), mv(1, { act: "mission" }, 0)]).state.joueurs[0]).toMatchObject({ cagnotte: r.state.joueurs[0]!.cagnotte, serie: 0 }); expect(step(r.state, [mv(0, { act: "mission" }, 0), mv(1, { act: "mission" }, 0)]).state.joueurs[0]!.points).toBe(r.state.joueurs[0]!.cagnotte);
  });
  it("mosaïque : toutes les matières, et sous condition : sans indice se vérifie, ratée elle ne coûte rien", () => {
    const s = start(2); expect(e.demand(s, 0, { act: "mosaique" })!.topic).toBeNull(); expect(no(s, 0, { act: "conditions" })).toBe("invalide"); s.joueurs[0]!.points = 30;
    const go = (h: string, a: number, b: number) => step(s, [mv(0, { act: "conditions", handicap: h }, a, b), mv(1, { act: "mission" }, 0)]).state.joueurs[0]!.points - 30;
    expect(go("sans-indice", 1, 1)).toBeGreaterThan(0); expect(go("sans-indice", 1, 0.8)).toBe(0); expect(go("les-deux", 1, 1)).toBeGreaterThan(go("sans-indice", 1, 1)); expect(go("les-deux", 0, 0)).toBe(0);
    expect(e.demand(s, 0, { act: "conditions", handicap: "plus-dur" })!.difficulty).toBeGreaterThanOrEqual(e.demand(s, 0, { act: "mission" })!.difficulty);
  });
});

describe("les alliances", () => {
  it("une invitation s'accepte ou se laisse ; deux invitations croisées concluent ; rompre coûte et permet d'attaquer", () => {
    let r = step(start(3), [mv(0, { act: "mission", pol: { k: "inviter", on: 1 } }, 0), mv(1, { act: "mission" }, 0), mv(2, { act: "mission" }, 0)]); expect(r.events.find((x) => x.k === "invite")!.to).toEqual([0, 1]); expect(r.state.alliances).toHaveLength(0);
    expect((e.view(r.state, 2) as BarrieresView).offres).toHaveLength(0); expect(no(r.state, 2, { act: "mission", pol: { k: "accepter", on: 0 } })).toBe("offre-absente");
    r = step(r.state, [mv(1, { act: "mission", pol: { k: "accepter", on: 0 } }, 0), mv(0, { act: "mission" }, 0)]); expect(r.state.alliances[0]!.membres.sort()).toEqual([0, 1]); expect(no(r.state, 0, { act: "duel", on: 1 })).toBe("allie-protege");
    r.state.joueurs[1]!.points = 40; r.state.joueurs[0]!.points = 40; const c = e.check(r.state, 1, { act: "duel", on: 0, pol: { k: "rompre" } }), x = step(r.state, [mv(1, c as object), mv(0, { act: "mission" }, 0)]); expect(ks(x.events)).toEqual(expect.arrayContaining(["trahison", "duel"])); expect(x.state.alliances).toHaveLength(0);
    expect(step(start(2), [mv(0, { act: "mission", pol: { k: "inviter", on: 1 } }, 0), mv(1, { act: "mission", pol: { k: "inviter", on: 0 } }, 0)]).state.alliances).toHaveLength(1);
  });
  it("une offre expire, une alliance ne dépasse pas sa taille, et on ne sort pas d'une alliance qu'on n'a pas", () => {
    let r = step(start(8), [mv(0, { act: "mission", pol: { k: "inviter", on: 1 } }, 0)]); for (let i = 0; i < 3; i++) r = step(r.state, [mv(2, { act: "mission" }, 0)]); expect(r.state.offres).toHaveLength(0);
    const s = start(8); ally(s, 0, 1, 2, 3, 4); expect(no(s, 0, { act: "mission", pol: { k: "inviter", on: 5 } })).toBe("alliance-pleine"); expect(no(s, 6, { act: "mission", pol: { k: "rompre" } })).toBe("sans-alliance"); expect(no(s, 0, { act: "mission", pol: { k: "inviter", on: 0 } })).toBe("soi-meme");
  });
});

describe("les lois écrites par les joueurs", () => {
  const law = (code: string, v: object = {}) => ({ act: "mission", loi: { code, v } }), rich = (n = 3) => { const s = start(n); s.joueurs.forEach((j) => { j.points = 300; }); return s; };
  it("à cent points, pas avant ; la dépense ne fait pas baisser le rang, et ne se refait pas deux fois", () => {
    const s = start(2); s.joueurs[0]!.points = 99; expect(no(s, 0, law("registre"))).toBe("points-insuffisants"); s.joueurs[0]!.points = 100; expect(no(s, 0, law("registre"))).toBeNull();
    const r = step(s, [mv(0, law("registre"), 0), mv(1, { act: "mission" }, 0)]); expect(r.state.joueurs[0]!.points).toBe(100); expect((e.view(r.state, 0) as BarrieresView).moi!.dispo).toBe(0); expect(no(r.state, 0, law("pacte"))).toBe("points-insuffisants"); expect((e.view(r.state, 1) as BarrieresView).joueurs[0]!.points).toBe(100);
  });
  it("refuse les lois en double, contraires, impossibles, mal remplies ou trop tardives", () => {
    const s = rich(); s.lois = [{ code: "treve", v: { a: 1 }, par: 1, fin: null }, { code: "registre", v: {}, par: 1, fin: null }];
    expect(no(s, 0, law("registre"))).toBe("loi-deja"); expect(no(s, 0, law("prime"))).toBe("loi-contraire"); expect(no(s, 0, law("seuil", { a: 1, n: 150 }))).toBeNull(); s.joueurs.forEach((j) => { j.points = 140; }); expect(no(s, 0, law("seuil", { a: 1, n: 150 }))).toBe("loi-impossible");
    for (const [c, v] of [["seuil", { a: 9, n: 20 }], ["seuil", { a: 1, n: 5000 }], ["passage", { a: 1, b: 1 }], ["inventee", {}], ["transfert", { n: "tout" }], ["epreuves", { epreuve: "bagarre" }]] as const) expect(no(rich(), 0, law(c, v)), c).toBe("loi-valeurs");
    expect(no(rich(), 0, law("passage", { a: 0, b: 1 }))).toBe("loi-deja"); expect(no(rich(), 0, law("epreuves", { epreuve: "duel" }))).toBe("loi-deja"); const late = rich(); late.round = late.rounds; expect(no(late, 0, law("pacte"))).toBe("loi-trop-tard");
  });
  it("deux auteurs de la même loi : le mieux classé la signe, l'autre garde ses points", () => { const s = rich(); s.joueurs[1]!.points = 400; const r = step(s, [mv(0, law("pacte"), 0), mv(1, law("pacte"), 0)]); expect(r.state.lois.filter((l) => l.code === "pacte").map((l) => l.par)).toEqual([1]); expect(r.state.joueurs[0]!.depense).toBe(0); expect(r.events.find((x) => x.k === "loi-refusee")!.to).toEqual([0]); });
  it("don, trêve, passage, seuil, épreuve, mission et pacte changent vraiment la partie", () => {
    const s = rich(); expect(no(s, 0, { act: "mission", don: { to: 1, n: 10 } })).toBe("don-ferme"); s.lois = [{ code: "transfert", v: { n: 20 }, par: 0, fin: null }]; expect(no(s, 0, { act: "mission", don: { to: 1, n: 21 } })).toBe("don-trop-grand"); expect(no(s, 0, { act: "mission", don: { to: 1, n: -5 } })).toBe("don-trop-grand");
    const g = step(s, [mv(0, { act: "mission", don: { to: 1, n: 20 } }, 0), mv(1, { act: "mission" }, 0)]).state; expect([g.joueurs[0]!.points, g.joueurs[1]!.points]).toEqual([280, 320]);
    s.lois = [{ code: "treve", v: { a: 0 }, par: 0, fin: null }]; expect(no(s, 0, { act: "duel", on: 1 })).toBe("treve");
    s.lois = []; expect(no(s, 0, { act: "aller", to: 2 })).toBe("barriere-fermee"); s.lois = [{ code: "passage", v: { a: 0, b: 2 }, par: 0, fin: null }]; expect(no(s, 0, { act: "aller", to: 2 })).toBeNull();
    s.lois = [{ code: "seuil", v: { a: 1, n: 80 }, par: 0, fin: null }]; s.joueurs[0]!.points = 79; expect(no(s, 0, { act: "aller", to: 1 })).toBe("seuil-colonie"); s.joueurs[0]!.points = 80; expect(no(s, 0, { act: "aller", to: 1 })).toBeNull();
    s.g.ouverts = ["duel"]; s.lois = []; expect(no(s, 0, { act: "survie" })).toBe("epreuve-fermee"); s.lois = [{ code: "epreuves", v: { epreuve: "survie" }, par: 0, fin: null }]; expect(no(s, 0, { act: "survie" })).toBeNull();
    const gain = (l: S["lois"]) => { const q = rich(); q.joueurs[2]!.points = 0; ally(q, 0, 1); q.lois = l; const r = step(q, [mv(0, { act: "mission" }), mv(1, { act: "mission" }, 0), mv(2, { act: "mission" }, 0)]); return r.state.joueurs.map((j) => j.points); };
    const [a, b] = gain([]), [c] = gain([{ code: "mission", v: { a: 0 }, par: 0, fin: null }]), [d, f] = gain([{ code: "pacte", v: {}, par: 0, fin: null }]); expect(c! - 300).toBeGreaterThan((a! - 300) * 1.4); expect(d).toBe(a); expect(b).toBe(300); expect(f).toBeGreaterThan(300);
  });
  it("une loi à durée limitée prend fin, et la loi de victoire ajoute des gagnants sans en retirer", () => {
    let r = step(rich(), [mv(0, law("mission", { a: 0 }), 0)]); expect(r.state.lois).toHaveLength(1); let end: { won: boolean; results: { seat: number; won: boolean }[] } | null = null; const seen: string[] = [];
    for (let i = 0; i < 20 && !end; i++) { r = step(r.state, [mv(0, { act: "mission" }, 1), mv(1, { act: "mission" }, 0), mv(2, { act: "mission" }, 0)]); seen.push(...ks(r.events)); end = r.outcome as never; } expect(seen).toContain("loi-finie"); expect(end).not.toBeNull();
    const s = rich(); s.round = s.rounds; s.joueurs[0]!.points = 900; ally(s, 1, 2); s.lois = [{ code: "victoire", v: { victoire: "alliance" }, par: 1, fin: null }]; const o = step(s, [mv(0, { act: "mission" }, 1)]).outcome!; expect(o.results.filter((x) => x.won).map((x) => x.seat).sort()).toEqual([0, 1, 2]);
  });
});

describe("le reste du monde", () => {
  it("le brouillard cache les points, et jamais les siens ni ceux d'un allié ; l'objectif secret reste secret", () => {
    const s = start(4, { variant: "brouillard" }); ally(s, 0, 1); const v = e.view(s, 0) as BarrieresView; expect(v.joueurs.map((j) => j.points === null)).toEqual([false, false, true, true]); expect(JSON.stringify(e.view(s, null))).not.toMatch(/objectif/); expect(JSON.stringify(v).match(/"objectif"/g)).toHaveLength(1);
    const o = start(4); o.joueurs[3]!.colonie = 1; expect((e.view(o, 0) as BarrieresView).joueurs[3]!.points).toBeNull();
  });
  it("la marée porte ses habitants à côté et ferme la colonie une période ; le grand calme interdit les duels", () => {
    const s = start(3); s.round = 3; s.annonce = { k: "maree", colonie: 0 }; const r = step(s, [mv(0, { act: "mission" }, 0)]); expect(r.state.joueurs.every((j) => j.colonie !== 0)).toBe(true); expect(r.state.zones[0]!.fermee).toBe(true); expect(step(r.state, [mv(0, { act: "mission" }, 0)]).state.zones[0]!.fermee).toBe(false);
    const c = start(2); c.evenement = { k: "calme", colonie: 1 }; expect(no(c, 0, { act: "duel", on: 1 })).toBe("treve");
  });
  it("un absent ne perd rien en duel, et un joueur assailli ne perd qu'à deux", () => {
    const s = start(6); s.joueurs.forEach((j) => { j.points = 50; }); expect(step(s, [mv(0, { act: "duel", on: 1 })]).state.joueurs[1]!.points).toBe(50);
    const r = step(s, [mv(1, { act: "mission" }, 0), ...[0, 2, 3, 4, 5].map((i) => mv(i, { act: "duel", on: 1 }))]); expect(ks(r.events).filter((k) => k === "melee")).toHaveLength(3); expect(ks(r.events).filter((k) => k === "duel")).toHaveLength(2);
  });
  it("les choix trafiqués sont refusés", () => { const s = start(3); s.joueurs[2]!.colonie = 1; for (const [c, k] of [[{ act: "gagner" }, "invalide"], [{ act: "duel", on: 0 }, "soi-meme"], [{ act: "duel", on: 2 }, "autre-colonie"], [{ act: "duel", on: 99 }, "invalide"], [{ act: "mission", pol: { k: "voler", on: 1 } }, "invalide"]] as const) expect(no(s, 0, c), JSON.stringify(c)).toBe(k); expect(e.check(s, 0, { act: "mission", points: 999, handicap: "mise" })).toEqual({ act: "mission" }); });
  it("les réglages gardent des bornes, une colonie ouverte à tous, et aucun doublon", () => { const p = (x: unknown) => loi.Reglages.safeParse(x).success; expect(p({})).toBe(true); expect(p({ colonies: [{ code: "port", seuil: 10 }, { code: "gare", seuil: 10 }] })).toBe(false); expect(p({ colonies: [{ code: "port" }, { code: "port" }] })).toBe(false); expect(p({ valeur: { base: -4 } })).toBe(false); expect(p({ lois: { pacte: { cout: 5 } } })).toBe(false); });
});

/** La règle de maek, dans la partie rapide. */
describe("une réponse ratée ne fait rien", () => {
  const pts = (s: BarrieresState) => s.joueurs.map((j) => j.points);
  it("un duel raté ne part pas : personne ne perd ni ne gagne, et aucun piège ne se déclenche", () => {
    const s = start(3); s.joueurs.forEach((j) => { j.points = 40; }); s.pieges.push({ par: 2, colonie: 0 });
    const r = step(s, [mv(0, { act: "duel", on: 1 }, 0), mv(1, { act: "mission" }, 0), mv(2, { act: "mission" }, 0)]); expect(pts(r.state)).toEqual([40, 40, 40]); expect(ks(r.events).filter((k) => k !== "evenement")).toEqual(["rate", "rate", "rate"]); expect(r.state.pieges).toHaveLength(1);
  });
  it("aucune des neuf façons de jouer ne coûte de points quand on rate", () => {
    for (const c of [{ act: "mission" }, { act: "territoire" }, { act: "defense" }, { act: "mosaique" }, { act: "survie" }, { act: "embuscade" }, { act: "conditions", handicap: "les-deux" }, { act: "duel", on: 1 }, { act: "aller", to: 1 }]) { const s = start(2); s.joueurs[0]!.points = 60; expect(step(s, [mv(0, c, 0), mv(1, { act: "mission" }, 0)]).state.joueurs[0]!.points, c.act).toBe(60); }
  });
  it("à plusieurs, seuls ceux qui ont réussi portent le coup et en gagnent", () => {
    const s = start(4); s.joueurs.forEach((j) => { j.points = 40; }); s.alliances = [{ id: 1, membres: [0, 1], depuis: 1 } as never];
    const r = step(s, [mv(0, { act: "equipe", on: 2 }), mv(1, { act: "equipe", on: 2 }, 0), mv(2, { act: "mission" }, 0), mv(3, { act: "mission" }, 0)]).state; expect(pts(r)[0]).toBeGreaterThan(40); expect(pts(r)[1]).toBe(40);
  });
  it("un guerrier allié n'aide que si un vrai élève de l'alliance a réussi", () => {
    const go = (score: number) => { const s = start(4); s.guerriers = [false, true, true, true]; s.joueurs.forEach((j) => { j.points = 40; }); s.alliances = [{ id: 1, membres: [0, 1], depuis: 1 } as never]; return step(s, [mv(0, { act: "equipe", on: 2 }, score), mv(1, { act: "equipe", on: 2 }), mv(2, { act: "mission" }, 0), mv(3, { act: "mission" }, 0)]).state; };
    expect(pts(go(0))).toEqual([40, 40, 40, 40]); const w = pts(go(1)); expect(w[0]).toBeGreaterThan(40); expect(w[1]).toBeGreaterThan(40); expect(w[2]).toBeLessThan(40);
  });
});
