/** La règle de maek dans les quinze modes : un raté ne lance rien, n'enlève rien, et personne n'avance à sa place. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { hit, holdBack, type Engine, type Ev, type Move } from "../src/univers";
import { CITES_LIBRES } from "../src/univers/cites-libres";
import { TOPICS } from "./univers-sim";

/** Une table : `real` élèves, puis des guerriers, placés comme le serveur les place. */
function table(e: Engine, seed: number, real: number) {
  let n = Math.min(e.seats.max, e.room?.(real) ?? Math.max(e.seats.min, e.seats.fill)); if (e.teams && n % 2) n++; n = Math.max(n, real);
  const team = Array.from({ length: n }, (_, i) => (e.teams ? i % 2 : 0)), s = e.setup({ seed, seats: team.map((t, i) => ({ bot: i >= real, skill: 0.6, team: t })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: 0 });
  return { s, n, who: team.map((t, i) => ({ student: i < real, real: i < real, team: t })) };
}
type Table = ReturnType<typeof table>;
/** Une manche où `ok` dit qui réussit. Les choix sont ceux d'un bon joueur. */
function round(e: Engine, t: Table, s: unknown, r: Rng, ok: (i: number) => boolean) {
  const moves: Move<unknown>[] = []; for (let i = 0; i < t.n; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), score = e.demand(s, i, c) ? Number(ok(i)) : 1; moves.push({ seat: i, choice: c, score, strength: score }); }
  const kept = holdBack(e, s, moves, t.who), o = e.resolve(s, kept.moves, r); return { state: o.state, outcome: o.outcome, events: [...kept.events, ...o.events] as Ev[], kept: kept.moves };
}
/** On passe l'assemblée, l'élection ou le choix du métier : là, rien n'est demandé. */
const debut = (e: Engine, t: Table, r: Rng) => { let s = t.s; for (let k = 0; k < 3; k++) { const c = e.check(s, 0, e.bot(s, 0, new Rng(1))); if (e.demand(s, 0, c)) break; s = round(e, t, s, r, () => true).state; } return s; };
/** Ce que les joueurs ont gagné : tout ce qui compte pour finir. */
const avoir = (mode: string, s: unknown): unknown => { const x = s as Record<string, unknown> & { c: { points: number[]; justes: number[] } }, keys: Record<string, string[]> = { "la-guilde": ["salle"], "la-conquete-des-territoires": ["a", "poids"], "la-diplomatie": ["traites", "score"], "le-gouvernement": ["lois"], "l-economie-du-monde": ["stock", "ecus", "halle"], "les-guerres-de-guildes": ["pont"], "les-missions-collectives": ["etape", "taches"], "la-construction-de-ville": ["sol"], "le-conseil-des-guildes": ["conviction"], "le-marche-mondial": ["ecus", "port", "rapport"], "la-grande-menace": ["vie"], "les-classes-de-personnages": ["pas", "branche"], "les-saisons-du-monde": ["pousses", "materiaux", "score", "maisons"], "la-revolution": ["quartiers", "tombees"], "le-monde-vivant": ["sol", "chantier"] }; return [x.c.points, x.c.justes, ...keys[mode]!.map((k) => (mode === "la-revolution" && k === "quartiers" ? (x.quartiers as { voix: number }[]).map((q) => q.voix) : x[k]))]; };
/** Ce qui avance, prend ou rapporte à un joueur ou à son camp. */
const ACTS = new Set(["convainc", "recrue", "recrue-hors", "ami", "fondee", "expedition", "ile-prise", "ile-basculee", "traite", "offre", "reception", "revenu", "denonce", "bulletin", "loi", "jauge-monte", "jauge-baisse", "produit", "troc", "livre", "charge", "pont", "porte", "tache", "tache-finie", "elan", "etape", "pierre", "autre-plan", "etage", "discours", "rallie", "adopte", "voyage", "harpon", "paravent", "etincelle", "rallumee", "blesse", "chasse", "tenu", "talent", "evolue", "franchi", "seme", "recolte", "batit", "touche-juste", "parle", "convaincu", "loi-tombe", "projet", "fait", "seche", "reverdit", "vent"]);

describe.each(Object.entries(CITES_LIBRES))("%s", (mode, e) => {
  it("tout le monde rate : rien ne part, rien ne se perd, personne ne marque", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const t = table(e, seed, 1), r = new Rng(seed); let s = debut(e, t, r);
      for (let k = 0; k < 2; k++) { const was = avoir(mode, s), o = round(e, t, s, r, () => false); expect(o.events.filter((x) => ACTS.has(x.k))).toEqual([]); expect(avoir(mode, o.state)).toEqual(was); expect(o.events).toContainEqual({ k: "rate", s: 0 }); if (o.outcome) break; s = o.state; if (mode === "le-gouvernement" && (s as { candidats: number[] }).candidats.length) break; }
    }
  });
  it("l'élève rate, les guerriers sont infaillibles : son camp n'avance pas, et il l'apprend", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const t = table(e, seed, e.seats.fill >= 6 && !e.teams ? 1 : 1), r = new Rng(seed), s = debut(e, t, r), camp = (i: number) => (e.camp ? e.camp(s, i) : t.who[i]!.team), mine = (i: number) => i === 0 || (camp(0) !== null && camp(i) === camp(0)), o = round(e, t, s, r, (i) => i > 0);
      expect(o.events.filter((x) => ACTS.has(x.k) && x.s !== undefined && mine(x.s))).toEqual([]); expect(o.events).toContainEqual({ k: "rate", s: 0 });
      const allies = t.who.some((_, i) => i > 0 && mine(i) && e.active(s, i)); if (allies) { expect(o.events[0]).toMatchObject({ k: "retenue" }); expect(o.events[0]!.to).toContain(0); expect(t.who.every((_, i) => mine(i))).toBe(!e.teams && camp(0) === 0 && t.who.every((_, i) => camp(i) === 0)); }
    }
  });
  it("des élèves du même camp, un juste et un faux : seul le premier agit", () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const t = table(e, seed, Math.min(e.seats.max, 14)), r = new Rng(seed), s = debut(e, t, r), camp = (i: number) => (e.camp ? e.camp(s, i) : t.who[i]!.team), mate = camp(0) === null ? 1 : t.who.findIndex((_, i) => i > 0 && camp(i) === camp(0)); expect(mate).toBeGreaterThan(0);
      const o = round(e, t, s, r, (i) => i === mate); expect(o.events.filter((x) => ACTS.has(x.k) && x.s !== undefined && x.s !== mate)).toEqual([]); expect(o.events).toContainEqual({ k: "rate", s: 0 }); seen += o.events.filter((x) => ACTS.has(x.k)).length;
    }
    expect(seen).toBeGreaterThan(5);
  });
  it("ne pas répondre n'est pas rater : aucun reproche, et rien n'avance", () => {
    const t = table(e, 3, 1), r = new Rng(3), s = debut(e, t, r), moves: Move<unknown>[] = Array.from({ length: t.n }, (_, seat) => ({ seat, choice: null, score: 0, strength: 0 })), was = avoir(mode, s), o = e.resolve(s, moves, r);
    expect(moves.every((m) => !hit(m))).toBe(true); expect(o.events.filter((x) => x.k === "rate" || ACTS.has(x.k))).toEqual([]); expect(avoir(mode, o.state)).toEqual(was);
  });
});
