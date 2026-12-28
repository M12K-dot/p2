/**
 * Une réponse ratée ne fait rien partir et ne rapporte rien, un essai par mode.
 * Les guerriers de l'arène répondent ici toujours juste : si le camp avance quand l'élève rate,
 * c'est qu'ils ont joué à sa place.
 */
import { describe, expect, it } from "vitest";
import { ENGINES, holdBack, type Ev, type Move } from "../src/univers";
import { Rng } from "../src/rng";
import { TOPICS } from "./univers-sim";
import type { EcritState } from "../src/univers/trois-epreuves/ecrit";
import type { EliminatoiresState } from "../src/univers/trois-epreuves/eliminatoires";
import type { ForetState } from "../src/univers/trois-epreuves/foret";
import type { GuetState } from "../src/univers/trois-epreuves/guet";
import type { LivraisonState } from "../src/univers/trois-epreuves/livraison";
import type { ParcheminsState } from "../src/univers/trois-epreuves/parchemins";
import type { PiegesState } from "../src/univers/trois-epreuves/pieges";
import type { PromotionState } from "../src/univers/trois-epreuves/promotion";
import type { RelaisState } from "../src/univers/trois-epreuves/relais";
import type { StrategieState } from "../src/univers/trois-epreuves/strategie";
import type { TournoiState } from "../src/univers/trois-epreuves/tournoi";
import type { VoileState } from "../src/univers/trois-epreuves/voile";

type Turn<S> = { before: S; after: S; events: Ev[]; moves: Move<unknown>[] };
/** `eleves` : réussite de chaque élève, par siège. Les autres sièges sont des guerriers qui réussissent tout. */
function partie<S>(mode: string, seed: number, seats: number, eleves: Record<number, number>): Turn<S>[] {
  const e = ENGINES[`trois-epreuves/${mode}`]!, r = new Rng(seed * 31 + 7), out: Turn<S>[] = [];
  let s = e.setup({ seed, seats: Array.from({ length: seats }, (_, i) => ({ bot: eleves[i] === undefined, skill: 1, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[seed % e.variants.length]!, short: seed % 2 === 0, week: 1 });
  for (let k = 0; k < 200; k++) {
    const moves: Move<unknown>[] = [];
    for (let i = 0; i < seats; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), real = eleves[i], score = e.demand(s, i, c) === null ? 1 : real ?? 1; moves.push({ seat: i, choice: c, score, strength: score }); }
    const kept = holdBack(e, s, moves, Array.from({ length: seats }, (_, i) => ({ student: eleves[i] !== undefined, real: eleves[i] !== undefined, team: e.teams ? i % 2 : 0 })));
    const res = e.resolve(s, kept.moves, r); out.push({ before: s as S, after: res.state as S, events: [...kept.events, ...res.events], moves }); s = res.state;
    if (res.outcome) { for (const [i, x] of Object.entries(eleves)) if (x === 0 && mode !== "la-grande-promotion") expect(res.outcome.results[Number(i)]!.won, `${mode} ${seed}`).toBe(false); return out; }
  }
  throw new Error("partie sans fin");
}
const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);
/** Joue tout le lot et vérifie chaque manche. */
const chaque = <S,>(mode: string, seats: number, eleves: Record<number, number>, f: (t: Turn<S>, seed: number) => void) => { for (const seed of SEEDS) for (const t of partie<S>(mode, seed, seats, eleves)) f(t, seed); };
/** Vrai si, sur le lot, `f` arrive au moins une fois : la règle ne bloque pas ceux qui réussissent. */
const arrive = <S,>(mode: string, seats: number, eleves: Record<number, number>, f: (t: Turn<S>) => boolean) => SEEDS.some((seed) => partie<S>(mode, seed, seats, eleves).some(f));
const faits = (t: Turn<unknown>, ...k: string[]) => t.events.filter((e) => k.includes(e.k));

describe("Les Trois Épreuves : une réponse ratée ne lance rien, un guerrier ne joue pas à la place d'un élève", () => {
  it("Examen écrit", () => {
    chaque<EcritState>("examen-ecrit", 6, { 0: 0 }, (t) => { if (t.before.phase === "feuille") expect(t.after.teams[0]!.points).toBe(0); expect(t.after.agents[0]!.points).toBe(0); });
    // un élève qui rate ne prend rien aux points gagnés par l'autre, et n'en gagne pas
    chaque<EcritState>("examen-ecrit", 6, { 0: 1, 1: 0 }, (t) => { if (t.before.phase === "feuille") expect(t.after.teams[0]!.points).toBeGreaterThanOrEqual(t.before.teams[0]!.points); expect(t.after.agents[1]!.points).toBe(0); expect(faits(t, "souffle").every((e) => e.o !== 1 || e.s === 0)).toBe(true); });
    expect(arrive<EcritState>("examen-ecrit", 6, { 0: 1 }, (t) => t.after.teams[0]!.points >= 13)).toBe(true);
  });
  it("Forêt de la Mort", () => {
    chaque<ForetState>("foret-de-la-mort", 3, { 0: 0 }, (t) => { expect(t.after.teams[0]!.at).toBe(0); expect(faits(t, "marche", "attaque", "cueille")).toEqual([]); });
    chaque<ForetState>("foret-de-la-mort", 3, { 0: 1, 1: 0 }, (t) => { expect(t.after.agents[1]!.led).toBe(0); expect(faits(t, "guide", "cueille").every((e) => e.s !== 1)).toBe(true); });
    expect(arrive<ForetState>("foret-de-la-mort", 3, { 0: 1 }, (t) => t.after.teams[0]!.arrived !== null)).toBe(true);
  });
  it("Parchemins Sacrés", () => {
    const n = (s: ParcheminsState, t: number) => s.teams[t]!.has.soleil + s.teams[t]!.has.lune;
    chaque<ParcheminsState>("parchemins-sacres", 12, { 0: 0 }, (t) => { expect(n(t.after, 0)).toBeLessThanOrEqual(n(t.before, 0)); expect(faits(t, "vol", "repousse", "vide", "synchro", "tour").filter((e) => e.t === 0)).toEqual([]); expect(t.after.teams[0]!.knows).toEqual([]); });
    // celui qui rate ne part pas : on ne voit partir que ceux qui ont réussi
    chaque<ParcheminsState>("parchemins-sacres", 12, { 0: 1, 1: 0 }, (t) => { for (const e of faits(t, "vol", "repousse", "vide")) { expect(e.x).toBeTruthy(); expect(e.x!.split(",")).not.toContain("1"); } expect(t.after.agents[1]!.points).toBe(0); });
    expect(arrive<ParcheminsState>("parchemins-sacres", 12, { 0: 1 }, (t) => t.after.teams[0]!.order !== null)).toBe(true);
  });
  it("Éliminatoires", () => {
    chaque<EliminatoiresState>("eliminatoires", 8, { 0: 0 }, (t) => { expect(t.after.fighters[0]!.touches).toBe(0); expect(t.after.fighters[0]!.wins).toBe(0); expect(faits(t, "geste").filter((e) => e.s === 0 || !e.n)).toEqual([]); });
    expect(arrive<EliminatoiresState>("eliminatoires", 8, { 0: 0 }, (t) => faits(t, "geste-rate").some((e) => e.s === 0))).toBe(true);
    expect(arrive<EliminatoiresState>("eliminatoires", 8, { 0: 1 }, (t) => t.after.fighters[0]!.wins >= 2)).toBe(true);
  });
  it("Tournoi Final", () => {
    chaque<TournoiState>("tournoi-final", 8, { 0: 0 }, (t) => { const p = t.after.players[0]!; expect(p.touches).toBe(0); expect(p.trained).toBeNull(); expect(p.breath || p.watching).toBe(false); expect(faits(t, "assaut").filter((e) => e.s === 0)).toEqual([]); });
    expect(arrive<TournoiState>("tournoi-final", 8, { 0: 0 }, (t) => faits(t, "assaut-rate").some((e) => e.s === 0))).toBe(true);
    expect(arrive<TournoiState>("tournoi-final", 8, { 0: 1 }, (t) => t.after.players[0]!.touches > 3)).toBe(true);
  });
  it("Équipes de Trois : relais et synchro", () => {
    chaque<RelaisState>("equipes-de-trois", 6, { 0: 0 }, (t) => { const x = t.after.teams[0]!; expect([x.drive, x.dist, x.smooth]).toEqual([0, 0, false]); expect(faits(t, "relais", "rattrape", "place", "frappe").filter((e) => e.t === 0)).toEqual([]); });
    chaque<RelaisState>("equipes-de-trois", 6, { 0: 1, 1: 0 }, (t) => {
      expect(t.after.agents[1]!.points).toBe(0); if (t.before.step < 4) expect(t.after.teams[0]!.drive).toBeGreaterThanOrEqual(t.before.teams[0]!.drive);
      // seul un camarade rattrape un élève qui tombe, et la synchro ne compte que les réponses justes
      expect(faits(t, "rattrape").every((e) => e.o !== 1 || e.s === 0)).toBe(true); for (const e of faits(t, "synchro", "unisson").filter((x) => x.t === 0)) expect(e.x).toBe("0,2");
    });
    expect(arrive<RelaisState>("equipes-de-trois", 6, { 0: 1 }, (t) => t.after.teams[0]!.triples > 0)).toBe(true);
  });
  it("Champ des Pièges", () => {
    chaque<PiegesState>("champ-des-pieges", 3, { 0: 0 }, (t) => { expect(t.after.agents[0]!.row).toBe(-1); if (!t.before.agents[0]!.out) for (const i of [1, 2]) expect(t.after.agents[i]).toEqual(t.before.agents[i]); });
    chaque<PiegesState>("champ-des-pieges", 3, { 0: 1, 1: 0 }, (t) => { expect(t.after.agents[1]!.row).toBe(-1); expect(faits(t, "passe", "suit", "desamorce").every((e) => e.s !== 1)).toBe(true); });
    expect(arrive<PiegesState>("champ-des-pieges", 3, { 0: 1 }, (t) => t.after.agents[0]!.arrived !== null)).toBe(true);
  });
  it("Mission d'Infiltration", () => {
    chaque<GuetState>("mission-d-infiltration", 3, { 0: 0 }, (t) => { for (const a of t.after.agents) expect(a.at).toBe(0); expect(faits(t, "rampe", "marche", "court", "copie", "guette", "vu")).toEqual([]); });
    chaque<GuetState>("mission-d-infiltration", 3, { 0: 1, 1: 0 }, (t) => expect(t.after.agents[1]!.at).toBe(0));
    expect(arrive<GuetState>("mission-d-infiltration", 3, { 0: 1 }, (t) => t.after.teams[0]!.state === "sortie")).toBe(true);
  });
  it("Test de Stratégie", () => {
    chaque<StrategieState>("test-de-strategie", 6, { 0: 0 }, (t) => { expect(t.after.score[0]).toBe(0); expect(faits(t, "colline").filter((e) => e.t === 0)).toEqual([]); });
    chaque<StrategieState>("test-de-strategie", 6, { 0: 1, 2: 0 }, (t) => expect(t.after.agents[2]!.points).toBe(0));
    expect(arrive<StrategieState>("test-de-strategie", 6, { 0: 1 }, (t) => t.after.score[0] > 5)).toBe(true);
  });
  it("Mission de Livraison", () => {
    chaque<LivraisonState>("mission-de-livraison", 3, { 0: 0 }, (t) => { expect(t.after.teams[0]!.at).toBe(0); expect(faits(t, "avance", "porte", "ouvre", "cale")).toEqual([]); });
    chaque<LivraisonState>("mission-de-livraison", 3, { 0: 1, 1: 0 }, (t) => { expect(t.after.agents[1]!.carried).toBe(0); expect(faits(t, "porte", "ouvre", "cale").every((e) => e.s !== 1)).toBe(true); });
    expect(arrive<LivraisonState>("mission-de-livraison", 3, { 0: 1 }, (t) => t.after.teams[0]!.arrived !== null)).toBe(true);
  });
  it("Voile d'Illusion", () => {
    chaque<VoileState>("voile-d-illusion", 3, { 0: 0 }, (t) => { const x = t.after.teams[0]!; expect(x.scene).toBe(0); expect(x.known.every((k) => k === null)).toBe(true); expect(x.sights).toBe(t.before.teams[0]!.sights); });
    chaque<VoileState>("voile-d-illusion", 3, { 0: 1, 1: 0 }, (t) => { expect(t.after.agents[1]!.found).toBe(0); expect(faits(t, "vacille", "solide", "dechire", "erreur").every((e) => e.s !== 1)).toBe(true); });
    expect(arrive<VoileState>("voile-d-illusion", 3, { 0: 1 }, (t) => t.after.teams[0]!.done)).toBe(true);
  });
  it("La Grande Promotion", () => {
    chaque<PromotionState>("la-grande-promotion", 6, { 0: 0 }, (t) => { const n = t.after.said[0]; if (n) expect(n).toEqual({ justesse: 0, audace: 0, entraide: 0, rebond: 0 }); expect(faits(t, "releve").filter((e) => e.o === 0)).toEqual([]); });
    // un camarade qui réussit peut relever un élève : c'est bien lui que l'on voit
    chaque<PromotionState>("la-grande-promotion", 6, { 0: 1, 1: 0 }, (t) => expect(faits(t, "releve").every((e) => e.o !== 1 || e.s === 0)).toBe(true));
    expect(arrive<PromotionState>("la-grande-promotion", 6, { 0: 1 }, (t) => faits(t, "audace", "entraide").some((e) => e.s === 0))).toBe(true);
  });
  it("sans élève, un camp de guerriers joue normalement", () => {
    expect(arrive<StrategieState>("test-de-strategie", 6, { 0: 0 }, (t) => t.after.score[1] > 5)).toBe(true);
    expect(arrive<RelaisState>("equipes-de-trois", 6, { 0: 0 }, (t) => t.after.teams[1]!.dist > 0)).toBe(true);
  });
  it("le camp qui attend l'apprend, lui seul", () => {
    chaque<RelaisState>("equipes-de-trois", 6, { 0: 0 }, (t) => expect(faits(t, "retenue")).toEqual([{ k: "retenue", to: [0] }]));
    chaque<RelaisState>("equipes-de-trois", 6, { 0: 1 }, (t) => expect(faits(t, "retenue")).toEqual([]));
  });
});
