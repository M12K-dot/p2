/** Le Royaume des Règles : la règle propre de chaque mode, ses secrets, ses fins. Le contrat commun est dans univers.test.ts. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { RuleError, engineOf, holdBack, royaume, type Engine, type Fact, type Move } from "../src/univers";
import type { AlliancesState } from "../src/univers/royaume-des-regles/alliances";
import { mondes } from "../src/univers/royaume-des-regles/alliances";
import { plausibles, type CacheeState } from "../src/univers/royaume-des-regles/cachee";
import type { ContratState } from "../src/univers/royaume-des-regles/contrat";
import type { CreateurState } from "../src/univers/royaume-des-regles/createur";
import { tete, type HandicapState } from "../src/univers/royaume-des-regles/handicap";
import type { HasardState } from "../src/univers/royaume-des-regles/hasard";
import { cas, DOSSIERS, type IncompleteState } from "../src/univers/royaume-des-regles/incomplete";
import { encorePossibles, lanternes, type InconnuState } from "../src/univers/royaume-des-regles/inconnu";
import { enigmes, type InverseState } from "../src/univers/royaume-des-regles/inverse";
import { BUTS, CLAUSES, lois, passe, semer, jouables, memeLoi } from "../src/univers/royaume-des-regles/listes";
import { arbitre, vaut, type MaitreState } from "../src/univers/royaume-des-regles/maitre";
import type { MarcheState } from "../src/univers/royaume-des-regles/marche";
import { rapport, type PariState } from "../src/univers/royaume-des-regles/pari";
import { MONDES, SUITES, vraie, type RealiteState } from "../src/univers/royaume-des-regles/realite";
import { EPREUVES, type TournoiState } from "../src/univers/royaume-des-regles/tournoi";
import type { VeriteState } from "../src/univers/royaume-des-regles/verite";
import { FACTS, TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("royaume-des-regles", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0.7, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, facts: FACTS }) as S;
const mv = (seat: number, choice: unknown, score = 1, strength = score): Move<unknown> => ({ seat, choice, score, strength });
const go = <S>(e: Engine, s: S, moves: Move<unknown>[]) => { const r = e.resolve(s, moves.map((m) => ({ ...m, choice: m.choice === null ? null : e.check(s, m.seat, m.choice) })), new Rng(9)); return { ...r, state: r.state as S }; };
const V = <T>(e: Engine, s: unknown, seat: number | null = 0) => e.view(s, seat) as T;
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);

it("les quinze modes du royaume ont un moteur, un nom anglais et deux variantes", () => {
  expect(Object.keys(royaume.ROYAUME_ENGINES)).toHaveLength(15);
  for (const [k, e] of Object.entries(royaume.ROYAUME_ENGINES)) { expect(royaume.ROYAUME_EN[k.split("/")[1]!]).toBeTruthy(); expect(e.variants).toHaveLength(2); }
});

describe("Le Jeu inconnu", () => {
  const e = E("le-jeu-inconnu");
  it("les lanternes comptent les pièces au bon endroit ; la quatrième dit le but à qui l'a trouvé", () => {
    const s = start<InconnuState>(e, 2); s.but = BUTS.findIndex((b) => b.forme === "coins" && !b.meme); let x = s;
    expect(V<royaume.InconnuView>(e, s).but).toBeNull(); expect(JSON.stringify(V(e, s))).not.toMatch(/coins/);
    x = go(e, x, [mv(0, { at: 5, p: 0 })]).state; expect(V<royaume.InconnuView>(e, x).lanternes).toBe(0);
    for (const [k, at] of [0, 3, 12].entries()) { x = go(e, x, [mv(0, { at, p: k })]).state; expect(V<royaume.InconnuView>(e, x).lanternes).toBe(k + 1); }
    const r = go(e, x, [mv(0, { at: 15, p: 1 })]); expect(kinds(r.events)).toContain("but-trouve"); expect(V<royaume.InconnuView>(e, r.state).but).toEqual({ forme: "coins", meme: false }); expect(V<royaume.InconnuView>(e, r.state, 1).but).toBeNull(); expect(e.active(r.state, 0)).toBe(false); expect(e.active(r.state, 1)).toBe(true);
  });
  it("« la même pièce » ne compte que la pièce la plus présente", () => { const c = Array(16).fill(null) as (number | null)[]; c[0] = 0; c[3] = 0; c[12] = 1; expect(lanternes({ forme: "coins", meme: true }, c)).toBe(2); expect(lanternes({ forme: "coins", meme: false }, c)).toBe(3); });
  it("un essai écarte des buts, jamais le vrai ; reposer la même pièce au même endroit est refusé", () => {
    for (let seed = 1; seed < 40; seed++) { let s = start<InconnuState>(e, 1, { seed }); const r = new Rng(seed); for (let t = 0; t < 6 && e.active(s, 0); t++) { s = go(e, s, [mv(0, e.bot(s, 0, r))]).state; expect(encorePossibles(s.at[0]!.poses)).toContain(s.but); } }
    const s = go(e, start<InconnuState>(e, 1), [mv(0, { at: 2, p: 1 })]).state; expect(() => e.check(s, 0, { at: 2, p: 1 })).toThrow("deja-la"); expect(() => e.check(s, 0, { at: 2, p: 2 })).not.toThrow();
  });
  it("« brume » : une pose sur deux n'allume rien qu'on puisse lire", () => { let s = start<InconnuState>(e, 1, { variant: "brume" }); s = go(e, s, [mv(0, { at: 0, p: 0 })]).state; expect(V<royaume.InconnuView>(e, s).lanternes).toBeNull(); s = go(e, s, [mv(0, { at: 1, p: 0 })]).state; expect(V<royaume.InconnuView>(e, s).lanternes).not.toBeNull(); });
});

describe("La Règle cachée", () => {
  const e = E("la-regle-cachee");
  it("la porte répond à toute l'équipe, et l'autre équipe sait seulement qu'on a essayé", () => {
    const s = start<CacheeState>(e, 4), x = s.mains[0]![0]!, r = go(e, s, [mv(0, { carte: 0 })]); expect(r.state.vus[0]).toEqual([{ ...x, ok: passe(s.loi, x, false), s: 0 }]);
    expect(r.events.find((v) => v.k === "porte")!.to).toEqual([0, 2]); expect(V<royaume.CacheeView>(e, r.state, 2).vus).toHaveLength(1); expect(V<royaume.CacheeView>(e, r.state, 1)).toMatchObject({ vus: [], autres: 1, loi: null });
  });
  it("énoncer la loi gagne pour toute l'équipe ; une fausse loi est écartée pour tous", () => {
    const s = start<CacheeState>(e, 4), faux = lois(2).find((l) => !memeLoi(l, s.loi))!, r = go(e, s, [mv(1, { dire: faux })]); expect(r.outcome).toBeNull(); expect(V<royaume.CacheeView>(e, r.state, 0).faux).toHaveLength(1); expect(() => e.check(r.state, 0, { dire: faux })).toThrow("loi-ecartee");
    const w = go(e, r.state, [mv(0, { dire: s.loi })]); expect(w.outcome).toMatchObject({ won: true, reason: "loi-trouvee" }); expect(w.outcome!.results.map((x) => x.won)).toEqual([true, false, true, false]);
  });
  it("les deux camps à la même manche : le mieux servi gagne, sinon tous les deux", () => {
    const s = start<CacheeState>(e, 4); expect(go(e, s, [mv(0, { dire: s.loi }), mv(1, { dire: s.loi })]).outcome!.reason).toBe("loi-ensemble"); expect(go(e, s, [mv(0, { dire: s.loi }), mv(1, { dire: s.loi }), mv(2, { carte: 0 })]).outcome!.results.map((x) => x.won)).toEqual([true, false, true, false]);
  });
  it("la main permet toujours d'apprendre : une carte passe, une autre non ; la vraie loi reste plausible", () => {
    for (const variant of e.variants) for (let seed = 1; seed < 25; seed++) { let s = start<CacheeState>(e, 4, { seed, variant }); const r = new Rng(seed); for (let t = 0; t < 4 && !s.over; t++) { for (const m of s.mains) expect(new Set(m.map((x) => passe(s.loi, x, variant === "ou"))).size).toBe(2); expect(plausibles(s, 0).some((l) => memeLoi(l, s.loi))).toBe(true); s = go(e, s, [0, 1, 2, 3].map((i) => mv(i, { carte: r.int(0, 4) }))).state; } }
  });
  it("il faut dire le bon nombre de conditions", () => { const s = start<CacheeState>(e, 4); for (const dire of [{ c: 1, f: null, n: null }, { c: 1, f: 1, n: 1 }, { c: 9, f: 1, n: null }, "tout"]) expect(() => e.check(s, 0, { dire })).toThrow(RuleError); expect(start<CacheeState>(e, 4, { short: true }).k).toBe(1); });
});

describe("Le Contrat", () => {
  const e = E("le-contrat"), acte = (s: ContratState, a: string, b: string) => { s.offres = [[a, ...CLAUSES.filter((x) => x !== a)].slice(0, 3), [b, ...CLAUSES.filter((x) => x !== b)].slice(0, 3)] as never; return go(e, s, [mv(0, { clause: a }), mv(1, { clause: b })]).state; };
  it("on propose en secret, on signe à découvert, et une clause vaut pour les deux", () => {
    let s = acte(start<ContratState>(e, 2), "ardu", "accord"); expect(V<royaume.ContratView>(e, s, 1).clauses.map((x) => x.c)).toEqual(["ardu", "accord"]); s = go(e, s, [mv(0, { signe: true }), mv(1, { signe: true })]).state;
    const r = go(e, s, [mv(0, { t: 0, dur: true }), mv(1, { t: 1, dur: false })]); expect(r.state.pts).toEqual([3 + 2 + 2, 2 + 2]);
  });
  it("une rature efface la clause d'en face, une seule fois", () => { let s = acte(start<ContratState>(e, 2), "ardu", "accord"); s = go(e, s, [mv(0, { signe: false }), mv(1, { signe: true })]).state; expect(s.tables[0]!.clauses.map((x) => x.rayee)).toEqual([false, true]); expect(s.ratures).toEqual([0, 1]); s.round = 7; s.tables[0]!.clauses = [{ c: "sobre", de: 1, rayee: false }]; expect(() => e.check(s, 0, { signe: false })).toThrow("plus-de-rature"); });
  it("élan, remontée, dernier mot, premier seul, sobre, sans indice comptent comme écrit", () => {
    const play = (c: string, moves: Move<unknown>[][], o: { pts?: number[] } = {}) => { let s = acte(start<ContratState>(e, 2), c, c); expect(s.tables[0]!.clauses).toHaveLength(1); s = go(e, s, [mv(0, { signe: true }), mv(1, { signe: true })]).state; if (o.pts) s.pts = o.pts; for (const m of moves) s = go(e, s, m).state; return s.pts; }, ok = (i: number, dur = false, strength = 1) => mv(i, { t: 0, dur }, 1, strength);
    expect(play("elan", [[ok(0)], [ok(0)], []])).toEqual([2 + 4, 0]); expect(play("remontee", [[ok(0), ok(1)]], { pts: [0, 9] })).toEqual([4, 11]); expect(play("dernier-mot", [[ok(0)], [ok(0)], [ok(0)]])).toEqual([2 + 2 + 4, 0]);
    expect(play("premier-seul", [[ok(0)], [ok(0)]])).toEqual([5 + 2, 0]); expect(play("sobre", [[ok(0, true)]])).toEqual([2, 0]); expect(play("sans-indice", [[ok(0), ok(1, false, 0.75)]])).toEqual([3, 2]);
  });
  it("dix élèves font cinq duels ; « aveugle » cache la clause d'en face jusqu'au duel", () => {
    const s = start<ContratState>(e, 10); expect(s.tables).toHaveLength(5); expect(s.tables.flatMap((t) => t.j).sort((a, b) => a! - b!)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const a = acte(start<ContratState>(e, 2, { variant: "aveugle" }), "ardu", "accord"); expect(V<royaume.ContratView>(e, a, 0).clauses.map((x) => x.c)).toEqual(["ardu"]); expect(V<royaume.ContratView>(e, go(e, a, []).state, 0).clauses).toHaveLength(2);
  });
});

describe("Le Pari intellectuel", () => {
  const e = E("le-pari-intellectuel");
  it("atteindre son annonce multiplie les jetons, la dépasser rend la mise, la manquer ne prend rien ; aucun point ne tombe sur un raté", () => {
    expect([rapport(3, 2, 2, 3), rapport(3, 2, 3, 3), rapport(3, 2, 1, 3), rapport(2, 2, 2, 1)]).toEqual([18, 21, 0, 7]); expect(() => e.check(start<PariState>(e, 1), 0, { dit: 0, mise: 1 })).toThrow(RuleError);
    let s = start<PariState>(e, 3); s = go(e, s, [mv(0, { dit: 2, mise: 3 }), mv(1, { dit: 1, mise: 2 }), mv(2, { dit: 3, mise: 4 })]).state; expect(s.m.map((x) => x.reserve)).toEqual([9, 10, 8]);
    s = go(e, s, [mv(0, { t: 0 }), mv(1, { t: 0 }), mv(2, { t: 0 }, 0)]).state; s = go(e, s, [mv(0, { t: 0 }), mv(1, { t: 0 }), mv(2, { t: 0 })]).state; expect(s.m.map((x) => x.pts)).toEqual([18, 8, 0]); const r = go(e, s, [mv(0, { t: 0 }, 0), mv(1, { t: 0 }, 0), mv(2, { t: 0 })]);
    expect(r.state.m.map((x) => x.pts)).toEqual([18, 8, 0]); expect(kinds(r.events).filter((k) => ["tenu", "depasse", "manque"].includes(k))).toEqual(["manque"]);
  });
  it("la réserve suffit toujours jusqu'à la dernière donne", () => { for (let seed = 1; seed < 20; seed++) { let s = start<PariState>(e, 1, { seed }); while (!s.over) { const v = V<royaume.PariView>(e, s); if (v.annonce) expect(v.maxMise).toBeGreaterThanOrEqual(1); s = go(e, s, [mv(0, v.annonce ? { dit: 1, mise: v.maxMise } : { t: 1 })]).state; expect(s.m[0]!.reserve).toBeGreaterThanOrEqual(0); } } });
  it("« silence » : les annonces des autres restent cachées", () => { let s = start<PariState>(e, 2, { variant: "silence" }); const r = go(e, s, [mv(0, { dit: 2, mise: 2 }), mv(1, { dit: 3, mise: 1 })]); s = r.state; expect(V<royaume.PariView>(e, s, 0).joueurs[1]).toMatchObject({ dit: null, mise: 0 }); expect(V<royaume.PariView>(e, s, 1).joueurs[1]!.dit).toBe(3); expect(r.events.every((x) => x.to?.length === 1)).toBe(true); });
});

describe("Le Créateur de jeu", () => {
  const e = E("le-createur-de-jeu"), bloc = (o: object = {}) => ({ t: 0, niveau: 2, piege: "simple", part: 3, ...o });
  it("il faut réussir son propre défi pour le publier ; le joueur prend sa part, l'auteur le reste", () => {
    let s = start<CreateurState>(e, 3); s = go(e, s, [mv(0, bloc()), mv(1, bloc({ part: 5 }), 0), mv(2, bloc({ niveau: 1, part: 1 }))]).state; expect(s.defis.map((d) => d.de)).toEqual([0, 2]);
    expect(() => e.check(s, 0, { defi: 0 })).toThrow("ton-defi"); const r = go(e, s, [mv(0, { defi: 1 }), mv(1, { defi: 0 }), mv(2, { defi: -1 })]); expect(r.state.pts).toEqual([1, 3, 2]); expect(() => e.check(r.state, 1, { defi: 0 })).toThrow("deja-joue");
    // l'auteur touche sa part au vote : jamais pendant une manche où il a pu rater
    const fin = go(e, go(e, r.state, [mv(0, { defi: -1 }, 0)]).state, []); expect(fin.state.pts).toEqual([1 + 3, 3, 2 + 3]); expect(kinds(fin.events)).toEqual(["auteur", "auteur"]);
  });
  it("chaîne double après une réussite, foule compte les autres, sans indice divise ; un vote ne va pas à soi", () => {
    let s = start<CreateurState>(e, 4); s = go(e, s, [mv(0, bloc({ piege: "chaine", part: 2 })), mv(1, bloc({ piege: "foule", part: 2 })), mv(2, bloc({ piege: "sans-indice", part: 4 }))]).state; expect(e.demand(s, 3, { defi: 1 })!.difficulty).toBe(2);
    s = go(e, s, [mv(3, { defi: 1 }), mv(2, { defi: 1 }), mv(1, { defi: 2 }, 1, 0.5)]).state; expect(s.pts[3]).toBe(3); expect(s.pts[1]).toBe(2); s = go(e, s, [mv(3, { defi: 0 })]).state; expect(s.pts[3]).toBe(3 + 4);
    expect(() => e.check(s, 0, { voix: 0 })).toThrow("ton-defi"); const before = s.pts[1]!, r = go(e, s, [mv(0, { voix: 1 }), mv(2, { voix: 1 }), mv(3, { voix: 0 })]); expect(r.state.pts[1]).toBe(before + 2 * 4 + 6); expect(kinds(r.events)).toEqual(expect.arrayContaining(["defi-prefere", "defi-aime"]));
  });
  it("« exposition » : rien ne trahit l'auteur d'un défi avant le vote", () => {
    let s = start<CreateurState>(e, 3, { variant: "exposition" }); const p = go(e, s, [mv(0, bloc()), mv(1, bloc({ niveau: 3 })), mv(2, bloc({ niveau: 1, part: 2 }))]); s = p.state; expect(p.events.every((x) => x.n === undefined)).toBe(true); const k = s.defis.findIndex((d) => d.de === 1); expect(V<royaume.CreateurView>(e, s).defis[k]!.de).toBe(-1);
    const r = go(e, s, [mv(0, { defi: k })]); expect(r.state.pts).toEqual([3, 0, 0]); expect(r.events[0]).not.toHaveProperty("o"); s = go(e, r.state, []).state; const f = go(e, s, []); expect(f.state.pts[1]).toBe(5); expect(kinds(f.events)).toContain("auteur");
  });
  it("une part ne dépasse jamais le budget des blocs", () => { const s = start<CreateurState>(e, 2); expect(() => e.check(s, 0, bloc({ part: 6 }))).toThrow(RuleError); expect(() => e.check(s, 0, bloc({ part: 6, piege: "sans-indice" }))).not.toThrow(); expect(() => e.check(s, 0, bloc({ part: 0 }))).toThrow(RuleError); });
});

describe("Le Jeu inversé", () => {
  const e = E("le-jeu-inverse"), fact = (i: number, o: Partial<Fact> = {}): Fact => ({ subject: "GEO", topic: "Pays", ask: "La capitale de", left: `Pays ${i}`, right: `Ville ${i}`, wrong: [`Ville ${i + 1}`], ...o });
  it("les mauvaises questions viennent du même exercice, qui les corrige comme fausses", () => { const [x] = enigmes([fact(0, { others: ["Pays 1", "Pays 2", "Pays 3"] })], 1, 3, TOPICS, new Rng(1)); expect(x!.ask).toBe("La capitale de"); expect(x!.questions).toHaveLength(3); expect(x!.questions[x!.bonne]).toBe("Pays 0"); });
  it("sans questions sœurs, on en prend ailleurs, écrites en entier et avec une autre réponse", () => { const all = [fact(0), fact(1), fact(2), fact(3, { right: "Ville 0" })]; for (const x of enigmes(all, 4, 3, TOPICS, new Rng(2))) { expect(x.ask).toBe(""); expect(x.questions).toHaveLength(3); for (const [k, q] of x.questions.entries()) if (k !== x.bonne) expect(all.find((f) => `${f.ask} ${f.left}` === q)!.right).not.toBe(x.reponse); } });
  it("bonne question : on descend vite, et plus vite en série ; mauvaise : un pas ; le sol gagne", () => {
    let s = start<InverseState>(e, 2); const b = () => s.cartes[s.round - 1]!.bonne; s = go(e, s, [mv(0, { q: b() }), mv(1, { q: (b() + 1) % 3 })]).state; expect(s.h).toEqual([21, 25]); s = go(e, s, [mv(0, { q: b() })]).state; expect(s.h[0]).toBe(15); s.h[0] = 3; const r = go(e, s, [mv(0, { q: b() })]); expect(kinds(r.events)).toContain("au-sol"); expect(e.active(r.state, 0)).toBe(false);
  });
  it("la vue ne dit pas quelle question est la bonne, puis la corrige à la manche suivante", () => { const s = start<InverseState>(e, 1); expect(JSON.stringify(V(e, s))).not.toMatch(/bonne/); const c = s.cartes[0]!; expect(V<royaume.InverseView>(e, go(e, s, []).state).passee).toEqual({ reponse: c.reponse, question: c.questions[c.bonne] }); });
});

describe("La Partie à handicap", () => {
  const e = E("la-partie-a-handicap");
  it("qui mène doit prendre une charge ; les autres n'y ont pas droit, sauf « honneur »", () => {
    const s = start<HandicapState>(e, 3); expect(tete(s)).toEqual([]); s.c[1]!.at = 4; expect(tete(s)).toEqual([1]); expect(() => e.check(s, 1, { t: 0, a: 1 })).toThrow("charge-due"); expect(() => e.check(s, 0, { t: 0, a: 1, charge: s.offres[0] })).toThrow("sans-charge"); expect(() => e.check(s, 1, { t: 0, a: 1, charge: s.offres[0] })).not.toThrow(); expect(() => e.check({ ...s, variant: "honneur" }, 0, { t: 0, a: 1, charge: s.offres[0] })).not.toThrow();
  });
  it("plomb, brouillard, sommet, sans indice : chacun pèse à sa façon, et tous donnent du panache", () => {
    const s = start<HandicapState>(e, 2); s.c[0]!.at = 3; s.offres = ["plomb", "brouillard", "sommet"]; s.impose = 2; const one = (charge: string, a = 1, strength = 1) => { const x = go(e, { ...s, offres: [charge as never, ...s.offres.slice(0, 2)] }, [mv(0, { t: 0, a, charge }, 1, strength)]).state.c[0]!; return [x.at - 3, x.panache]; };
    expect(one("plomb")).toEqual([2, 2]); expect(one("sommet")).toEqual([3, 2]); expect(one("sans-indice", 2)).toEqual([4, 2]); expect(one("sans-indice", 2, 0.75)).toEqual([1, 2]); expect(e.check(s, 0, { t: 0, a: 0, charge: "brouillard" })).toMatchObject({ t: 2 }); expect(e.demand(s, 0, { t: 0, a: 1, charge: "sommet" })!.difficulty).toBe(2);
  });
  it("la course s'arrête quand quelqu'un passe la ligne ; le panache peut renverser l'arrivée", () => { const s = start<HandicapState>(e, 3); s.c[0]!.at = 23; s.c[1]!.at = 20; s.c[1]!.panache = 8; const r = go(e, s, [mv(0, { t: 0, a: 0, charge: s.offres[0] })]); expect(r.outcome).toMatchObject({ reason: "ligne-passee" }); expect(r.outcome!.results[1]).toMatchObject({ rank: 1, won: true }); expect(r.outcome!.results[0]!.won).toBe(false); });
});

describe("Le Jeu des alliances", () => {
  const e = E("le-jeu-des-alliances");
  it("chacun ne connaît que sa maison ; aider quelqu'un allume la lanterne de la sienne", () => {
    const s = start<AlliancesState>(e, 6); expect(s.total).toHaveLength(3); const v = V<royaume.AlliancesView>(e, s, 2); expect(v).toMatchObject({ mine: s.maison[2], maison: null, allies: 1 });
    const r = go(e, s, [mv(0, { aide: 3 }), mv(1, { soi: true })]); expect(r.state.total[s.maison[3]!]).toBeGreaterThanOrEqual(2); expect(r.state.total.reduce((a, b) => a + b, 0)).toBe(3); expect(r.events.filter((x) => x.k === "aide")).toEqual([{ k: "aide", s: 0, o: 3 }]);
  });
  it("ce qu'on a vu réduit les répartitions possibles, sans jamais écarter la vraie", () => { for (let seed = 1; seed < 20; seed++) { let s = start<AlliancesState>(e, 6, { seed }); const r = new Rng(seed); let last = 99; for (let t = 0; t < 5; t++) { const w = mondes(s, 0, r); expect(w).toContainEqual(s.maison); expect(w.length).toBeLessThanOrEqual(last); last = w.length; s = go(e, s, [mv(1, e.bot(s, 1, r)), mv(4, e.bot(s, 4, r))]).state; } } });
  it("à la fin on nomme ses alliés : juste, sa maison monte ; la maison gagne tout entière", () => {
    const s = start<AlliancesState>(e, 6); s.round = s.rounds; expect(go(e, s, [mv(0, { allies: [s.maison.findIndex((m, i) => i > 0 && m === s.maison[0])] })]).outcome!.reason).toBe("maison-aucune"); // personne n'a rien réussi : nommer juste ne suffit pas
    s.pages = [{ aides: [[1, 1]], hausses: s.total.map(() => 0) }]; const ami = s.maison.findIndex((m, i) => i > 0 && m === s.maison[0]); expect(e.demand(s, 0, { allies: [ami] })).toBeNull(); expect(() => e.check(s, 0, { allies: [0] })).toThrow("soi-meme"); expect(() => e.check(s, 0, { allies: [1, 2] })).toThrow("compte-allies");
    const r = go(e, s, [mv(0, { allies: [ami] })]); expect(r.outcome!.results.filter((x) => x.won).map((x) => x.seat)).toEqual([0, ami]); expect(V<royaume.AlliancesView>(e, r.state, 3).maison).toEqual(s.maison);
  });
  it("« carnet » écrit les maisons encore possibles de chacun", () => { const s = start<AlliancesState>(e, 6, { variant: "carnet" }); expect(V<royaume.AlliancesView>(e, s, 0).pistes![0]).toEqual([s.maison[0]]); const x = go(e, s, [mv(0, { aide: 4 })]).state; expect(V<royaume.AlliancesView>(e, x, 0).pistes![4]).toEqual([s.maison[4]]); });
});

describe("Le Marché des règles", () => {
  const e = E("le-marche-des-regles");
  it("la règle achetée vaut pour tous, et verse une redevance à qui l'a payée", () => {
    const s = start<MarcheState>(e, 3); s.etal[0] = { x: "doux", t: 0, prix: 3 }; let r = go(e, s, [mv(0, { achat: 0 }), mv(1, { achat: null })]); expect(r.state.ecus).toEqual([3, 6, 6]); expect(r.state.lois.map((l) => l.x)).toEqual(["doux"]);
    r = go(e, r.state, [mv(1, { t: 0, dur: false }), mv(2, { t: 1, dur: true })]); expect(r.state.ecus).toEqual([3, 6 + 5, 6 + 5]); expect(kinds(r.events)).not.toContain("redevance"); // qui n'a pas réussi ne touche rien
    r = go(e, go(e, s, [mv(0, { achat: 0 })]).state, [mv(0, { t: 2, dur: true }), mv(1, { t: 0, dur: false })]); expect(r.state.ecus).toEqual([3 + 5 + 1, 6 + 5, 6]); expect(kinds(r.events).filter((k) => k === "redevance")).toHaveLength(1);
  });
  it("à deux on partage le prix ; une règle boudée baisse d'un écu ; trop cher est refusé", () => { const s = start<MarcheState>(e, 2); s.etal = [{ x: "ardu", t: 0, prix: 3 }, { x: "seul", t: 0, prix: 4 }, { x: "elan", t: 0, prix: 1 }, { x: "dernier", t: 0, prix: 9 }]; expect(() => e.check(s, 0, { achat: 3 })).toThrow("regle-trop-chere"); const r = go(e, s, [mv(0, { achat: 0 }), mv(1, { achat: 0 })]); expect(r.state.ecus).toEqual([4, 4]); expect(r.state.etal.slice(0, 3).map((l) => l.prix)).toEqual([3, 1, 8]); expect(r.state.etal).toHaveLength(4); expect(new Set(r.state.etal.map((l) => l.x)).size).toBe(4); });
  it.each([["ardu", 10, 3], ["matiere", 8, 3], ["cagnotte", 9, 7], ["seul", 9, 7], ["ensemble", 5, 3], ["dernier", 10, 3]] as const)("%s compte comme écrit", (x, a, b) => { const s = start<MarcheState>(e, 3); s.round = 2; s.lois = [{ x, t: 0, prix: 2, par: [] }]; s.ecus = [0, 9, 9]; expect(go(e, s, [mv(0, { t: 0, dur: true }), mv(1, { t: 1, dur: false })]).state.ecus).toEqual([a, 9 + b, 9]); });
  it("« foire » offre une règle de plus à chaque manche", () => { const r = go(e, start<MarcheState>(e, 2, { variant: "foire" }), []); expect(r.state.lois).toHaveLength(1); expect(kinds(r.events)).toContain("offert"); });
});

describe("La Double vérité", () => {
  const e = E("la-double-verite");
  it("les voix des réponses justes ouvrent une porte ; jurer compte double ; une égalité ne ouvre rien", () => {
    const s = start<VeriteState>(e, 3), v = s.cartes[0]!.vraie, f = 1 - v; expect(go(e, s, [mv(0, { porte: v, jure: false }), mv(1, { porte: f, jure: false }, 0)]).state.ouvertes).toBe(1); expect(go(e, s, [mv(0, { porte: v, jure: false }), mv(1, { porte: f, jure: false })]).events.some((x) => x.k === "portes-closes")).toBe(true);
    expect(go(e, s, [mv(0, { porte: v, jure: true }), mv(1, { porte: f, jure: false })]).state).toMatchObject({ ouvertes: 1, pts: [6, 0, 0] }); expect(e.demand(s, 0, { porte: 0, jure: true })!.difficulty).toBe(2);
  });
  it("la vue ne dit pas la vraie porte avant la fin de la manche ; toute la table gagne ou perd", () => { let s = start<VeriteState>(e, 2); expect(JSON.stringify(V(e, s))).not.toMatch(/vraie/); let out = null; while (!out) { const v = s.cartes[s.round - 1]!.vraie, r = go(e, s, [mv(0, { porte: v, jure: false })]); s = r.state; out = r.outcome; } expect(out).toMatchObject({ won: true, reason: "sortie-trouvee" }); expect(out.results.every((x) => x.won)).toBe(true); expect(s.ouvertes).toBe(5); });
  it("quand il ne reste plus assez de manches, la partie s'arrête", () => { let s = start<VeriteState>(e, 1), out = null, n = 0; while (!out) { const r = go(e, s, []); s = r.state; out = r.outcome; n++; } expect(n).toBe(6); expect(out.reason).toBe("couloir-sans-fin"); });
});

describe("Le Jeu à information incomplète", () => {
  const e = E("le-jeu-a-information-incomplete");
  it("chaque dossier a une seule meilleure proposition, et ses données utiles suffisent à la trouver", () => {
    for (const [d, x] of DOSSIERS.entries()) for (let i = 1; i < 60; i++) { const c = cas(d, new Rng(i * 13 + d)), v = c.x.map(x.vaut); expect(v.filter((y) => y === Math.max(...v))).toHaveLength(1); expect(v[c.bon]).toBe(Math.max(...v)); expect(c.x.every((o) => o.length === 5 && o.every((n) => Number.isInteger(n) && n >= 0))).toBe(true); const flou = c.x.map((o) => x.vaut(o.map((n, k) => (x.utiles.includes(k) ? n : 1)))); expect(flou.indexOf(Math.max(...flou))).toBe(c.bon); }
  });
  it("une donnée demandée n'est montrée qu'à soi ; moins on demande, plus l'avis vaut", () => {
    let s = start<IncompleteState>(e, 2); s = go(e, s, [mv(0, { demande: 2 }), mv(1, { demande: 0 }, 0)]).state; const v = V<royaume.IncompleteView>(e, s); expect(v.donnees.map((x) => x !== null)).toEqual([false, false, true, false, false]); expect(V<royaume.IncompleteView>(e, s, 1).donnees.every((x) => x === null)).toBe(true); expect(v.vaut).toBe(12); expect(() => e.check(s, 0, { demande: 2 })).toThrow("donnee-connue"); expect(JSON.stringify(v)).not.toMatch(/bon":\d/);
    const r = go(e, s, [mv(0, { tranche: s.cas[0]!.bon }), mv(1, { tranche: (s.cas[0]!.bon + 1) % 4 })]); expect(r.state.b.map((b) => [b.pts, b.k, b.justes])).toEqual([[12, 1, 1], [0, 1, 0]]);
  });
  it("deux avis justes sur trois gagnent", () => { let s = start<IncompleteState>(e, 1); const bon = (k: number, ok: boolean) => ({ tranche: (s.cas[k]!.bon + (ok ? 0 : 1)) % 4 }); s = go(e, s, [mv(0, bon(0, true))]).state; s = go(e, s, [mv(0, bon(1, false))]).state; const r = go(e, s, [mv(0, bon(2, true))]); expect(r.outcome).toMatchObject({ won: true, reason: "reine-conseillee" }); });
});

describe("Le Défi du maître du jeu", () => {
  const e = E("le-defi-du-maitre-du-jeu");
  it("l'arbitre tourne ; lui seul change la loi, puis tous les autres jouent", () => { let s = start<MaitreState>(e, 4); const seen: number[] = []; for (let m = 0; m < 4; m++) { const a = arbitre(s); seen.push(a); expect([0, 1, 2, 3].filter((i) => e.active(s, i))).toEqual([a]); s = go(e, s, [mv(a, { article: 0, position: (s.loi[0]! + 1) % 3, pari: 2 })]).state; expect(e.active(s, a)).toBe(false); s = go(e, s, []).state; } expect(new Set(seen).size).toBe(4); expect(seen[1]).toBe(0); });
  it("une question ratée ne change pas la loi ; l'annonce juste rapporte à l'arbitre", () => {
    const s = start<MaitreState>(e, 4), a = arbitre(s), c = { article: 1, position: 2, pari: 2 }; expect(go(e, s, [mv(a, c, 0)]).state.loi).toEqual([0, 0, 0, 0, 0]); const x = go(e, s, [mv(a, c)]).state; expect(x.loi[1]).toBe(2); expect(() => e.check(s, a, { ...c, position: 0 })).toThrow("meme-loi");
    const p = [0, 1, 2, 3].filter((i) => i !== a), r = go(e, x, [mv(p[0]!, { t: 1, dur: false }), mv(p[1]!, { t: 0, dur: false }), mv(p[2]!, { t: 0, dur: false }, 0)]); expect(r.state.pts[p[0]!]).toBe(4); expect(r.state.pts[p[1]!]).toBe(2); expect(r.state.pts[a]).toBe(6);
  });
  it("chaque article compte comme écrit", () => {
    const b = { t: 0, dur: false, net: true, dernier: false, reussites: 2, joueurs: 3 }; expect(vaut([0, 0, 0, 0, 0], b)).toBe(2); expect(vaut([1, 0, 0, 0, 0], { ...b, dur: true })).toBe(5); expect(vaut([1, 0, 0, 0, 0], b)).toBe(1); expect(vaut([2, 0, 0, 0, 0], b)).toBe(3); expect(vaut([0, 1, 0, 0, 0], b)).toBe(4); expect(vaut([0, 2, 0, 0, 0], b)).toBe(2);
    expect(vaut([0, 0, 1, 0, 0], { ...b, dernier: true })).toBe(4); expect(vaut([0, 0, 2, 0, 0], { ...b, dernier: true })).toBe(5); expect(vaut([0, 0, 0, 1, 0], { ...b, net: false })).toBe(1); expect(vaut([0, 0, 0, 2, 0], b)).toBe(3); expect(vaut([0, 0, 0, 0, 1], { ...b, reussites: 3 })).toBe(5); expect(vaut([0, 0, 0, 0, 2], { ...b, reussites: 1 })).toBe(6);
  });
});

describe("La Réalité inversée", () => {
  const e = E("la-realite-inversee");
  it("chaque monde a six suites, des vraies et des fausses", () => { for (const m of MONDES) { expect(m.v).toMatch(/^[01]{6}$/); expect(m.v).toContain("0"); expect(m.v.replaceAll("0", "").length).toBeGreaterThanOrEqual(3); expect(m.s.length).toBeGreaterThan(0); } expect(MONDES.length).toBeGreaterThanOrEqual(24); });
  it("une déduction juste est à l'équipe, une fausse est perdue pour elle, et l'autre équipe garde sa chance", () => {
    const s = start<RealiteState>(e, 4), m = s.mondes[0]!, r = go(e, s, [mv(0, { suite: 0, vrai: vraie(m, 0) }), mv(1, { suite: 0, vrai: !vraie(m, 0) }), mv(2, { suite: 1, vrai: vraie(m, 1) }, 0)]); expect(r.state.total).toEqual([3, 0]); expect(() => e.check(r.state, 2, { suite: 0, vrai: true })).toThrow("deja-pris"); expect(() => e.check(r.state, 1, { suite: 1, vrai: true })).not.toThrow();
    expect(V<royaume.RealiteView>(e, r.state, 0).suites.find((x) => x.k === 0)!.vrai).toBe(vraie(m, 0)); expect(V<royaume.RealiteView>(e, r.state, 0).suites.find((x) => x.k === 1)!.vrai).toBeNull();
  });
  it("un monde entier rapporte une prime ; en le quittant, tout est corrigé", () => { let s = start<RealiteState>(e, 4); const m = s.mondes[0]!; for (let k = 0; k < SUITES; k += 2) { const r = go(e, s, [mv(0, { suite: k, vrai: vraie(m, k) }), mv(2, { suite: k + 1, vrai: vraie(m, k + 1) })]); s = r.state; if (k === 4) { expect(kinds(r.events)).toContain("monde-entier"); } } expect(s.total).toEqual([6 * 3 + 5, 0]); const v = V<royaume.RealiteView>(e, s); expect(v.monde).toBe(s.mondes[1]); expect(v.corrige).toMatchObject({ m }); expect(v.corrige!.suites).toHaveLength(6); });
  it("les mondes suivent les matières de la partie", () => { for (let seed = 1; seed < 30; seed++) for (const m of start<RealiteState>(e, 2, { seed }).mondes) expect(MONDES[m]!.s.some((x) => ["MATH", "PHYSICS", "CHEMISTRY"].includes(x))).toBe(true); });
});

describe("Le Jeu sans hasard", () => {
  const e = E("le-jeu-sans-hasard");
  it("on sème une graine par case, et l'on prend deux ou trois en remontant", () => {
    expect(semer([0, 0, 0, 0, 0, 3, 1, 2, 1, 5, 0, 0], 5)).toEqual({ plat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0], prises: [8, 7, 6], pris: 7 }); expect(semer([0, 0, 0, 0, 0, 3, 1, 2, 1, 0, 0, 0], 5).pris).toBe(0); expect(semer([14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0).plat).toEqual([0, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1]);
    for (let i = 1; i < 300; i++) { const r = new Rng(i), p = Array.from({ length: 12 }, () => r.int(0, 6)), t = r.int(0, 11); if (!p[t]) continue; const x = semer(p, t); expect(x.plat.reduce((a, b) => a + b, 0) + x.pris).toBe(p.reduce((a, b) => a + b, 0)); }
  });
  it("chacun son tour ; une question ratée passe la main sans toucher aux graines", () => { const s = start<HasardState>(e, 2); expect([e.active(s, 0), e.active(s, 1)]).toEqual([true, false]); const r = go(e, s, [mv(0, { trou: 2 }, 0)]); expect(r.state.tables[0]!.plat).toEqual(s.tables[0]!.plat); expect([e.active(r.state, 0), e.active(r.state, 1)]).toEqual([false, true]); });
  it("il faut nourrir un côté vide ; une case vide est refusée", () => { const s = start<HasardState>(e, 2); s.tables[0]!.plat = [1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0]; expect(jouables(s.tables[0]!.plat, 0)).toEqual([5]); expect(() => e.check(s, 0, { trou: 0 })).toThrow("nourrir"); expect(() => e.check(s, 0, { trou: 1 })).toThrow("case-vide"); });
  it("plus de la moitié des graines gagne tout de suite ; à égalité, les réponses justes départagent", () => {
    const s = start<HasardState>(e, 2); s.tables[0]!.pris = [24, 3]; s.tables[0]!.plat = [0, 0, 0, 0, 0, 1, 1, 5, 5, 4, 3, 2]; expect(go(e, s, [mv(0, { trou: 5 })]).outcome).toMatchObject({ won: true, reason: "graines-comptees" }); const t = start<HasardState>(e, 2); t.round = t.rounds - 1; t.bien = [4, 6]; const r = go(e, t, [mv(0, { trou: 0 }, 0)]); expect(go(e, r.state, [mv(1, { trou: 0 }, 0)]).outcome!.results.map((x) => x.won)).toEqual([false, true]);
  });
});

describe("Le Grand tournoi des jeux", () => {
  const e = E("le-grand-tournoi-des-jeux");
  it("cinq épreuves différentes, dont une au moins d'un autre univers, et toutes finissent par sortir", () => { const seen = new Set<string>(); for (let seed = 1; seed < 200; seed++) { const t = start<TournoiState>(e, 4, { seed }).tirage; expect(new Set(t).size).toBe(5); expect(t.some((x) => !x.startsWith("royaume-des-regles/"))).toBe(true); t.forEach((x) => seen.add(x)); } expect(seen.size).toBe(Object.keys(EPREUVES).length); for (const k of seen) expect(engineOf(k.split("/")[0]!, k.split("/")[1]!)).toBe(EPREUVES[k]!.e); });
  it("sans assez d'affirmations, les épreuves qui en demandent ne sortent pas", () => { for (let seed = 1; seed < 60; seed++) { const s = e.setup({ seed, seats: Array.from({ length: 4 }, () => ({ bot: false, skill: 0.5, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: "classique", short: false, week: 1, facts: [] }) as TournoiState; expect(s.tirage).toHaveLength(5); for (const k of s.tirage) expect(EPREUVES[k]!.e.facts).toBeUndefined(); } });
  it("les places donnent des couronnes, l'épreuve suivante s'ouvre, et la surprise cache la suite", () => {
    for (let seed = 1; seed < 12; seed++) { let s = start<TournoiState>(e, 4, { seed, variant: "surprise" }), out = null, ends = 0; const r = new Rng(seed); expect(V<royaume.TournoiView>(e, s).tirage.filter((x) => x === null)).toHaveLength(4); for (let t = 0; t < 60 && !out; t++) { const x = go(e, s, [0, 1, 2, 3].filter((i) => e.active(s, i)).map((i) => mv(i, e.bot(s, i, r)))); s = x.state; out = x.outcome; if (kinds(x.events).includes("epreuve-finie")) { ends++; expect(x.events.filter((v) => v.k === "couronnes")).toHaveLength(4); } } expect(ends).toBe(5); expect(out!.reason).toBe("tournoi-clos"); expect(s.places).toHaveLength(5); }
  });
});

describe.each(Object.entries(royaume.ROYAUME_ENGINES))("la règle du raté, %s", (key, e) => {
  const still = (s: unknown) => JSON.parse(JSON.stringify(s, (k, v: unknown) => (k === "right" ? undefined : v))) as unknown, furtif = /classe-furtive/;
  it("rater laisse la partie exactement comme une absence de réponse", () => {
    let seen = 0;
    for (const variant of e.variants) for (let seed = 1; seed <= 10; seed++) {
      const n = Math.max(e.seats.min, Math.min(e.seats.max, 4)), r = new Rng(seed); let s = start<unknown>(e, n, { seed, variant });
      for (let turn = 0; turn < 40; turn++) {
        const all: Move<unknown>[] = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, e.bot(s, i, r)))), asked = (m: Move<unknown>) => e.demand(s, m.seat, m.choice) !== null, ailleurs = key.endsWith("tournoi-des-jeux") && furtif.test((s as TournoiState).tirage[(s as TournoiState).k]!);
        if (!ailleurs) for (const m0 of all.filter(asked)) { seen++; const bad = e.resolve(s, all.map((m) => (m === m0 ? { ...m, score: 0.2, strength: 0.2 } : m)), new Rng(9)), none = e.resolve(s, all.map((m) => (m === m0 ? { ...m, choice: null, score: 0, strength: 0 } : m)), new Rng(9)); expect(still(bad.state)).toEqual(still(none.state)); expect(bad.outcome).toEqual(none.outcome); expect(bad.events.filter((x) => !none.events.some((y) => JSON.stringify(y) === JSON.stringify(x)))).toEqual([{ k: "rate", s: m0.seat }]); }
        const out = e.resolve(s, all, r); s = out.state; if (out.outcome) break;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("l'élève rate, les guerriers ne se trompent jamais : son camp n'avance pas ; deux élèves, seul le juste agit", () => {
    const camp = e.camp, ensemble = !camp && !key.endsWith("tournoi-des-jeux"); let seen = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const n = Math.max(e.seats.min, e.seats.fill, e.teams ? 4 : 1); const s = start<unknown>(e, n, { seed }), team = (i: number) => (e.teams ? i % 2 : 0), who = (k: number) => Array.from({ length: n }, (_, i) => ({ student: i < k, real: i < k, team: team(i) }));
      const moves = (bad: number) => Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, e.bot(s, i, new Rng(seed * 10 + i))), i === bad ? 0 : 1));
      if (ensemble && moves(0).some((m) => m.seat === 0 && e.demand(s, 0, m.choice))) { seen++; const kept = holdBack(e, s, moves(0), who(1)).moves; expect(kept.filter((m) => m.choice !== null && team(m.seat) === 0 && m.seat !== 0)).toEqual([]); }
      if (n > 1 && moves(1).some((m) => m.seat === 1 && e.demand(s, 1, m.choice))) { const kept = holdBack(e, s, moves(1), who(2)).moves, out = e.resolve(s, kept, new Rng(1)); expect(out.events.filter((x) => x.s === 1 && !["rate", "manque"].includes(x.k) && !furtif.test(String((s as TournoiState).tirage?.[0])))).toEqual([]); }
    }
    if (ensemble) expect(seen).toBeGreaterThan(5);
  });
});
