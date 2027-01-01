/** Les Cités Libres : chaque mode joué jusqu'au bout, et chaque règle essayée sur une table préparée. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { ENGINES, RuleError, type Engine, type Ev, type Move } from "../src/univers";
import { CITES_LIBRES, apportsDe } from "../src/univers/cites-libres";
import { conquete, type ConqueteState } from "../src/univers/cites-libres/conquete";
import { conseil, type ConseilState } from "../src/univers/cites-libres/conseil";
import { batimentDe, charme, construction, type ConstructionState } from "../src/univers/cites-libres/construction";
import { diplomatie, type DiplomatieState } from "../src/univers/cites-libres/diplomatie";
import { economie, type EconomieState } from "../src/univers/cites-libres/economie";
import { gouvernement, type GouvernementState } from "../src/univers/cites-libres/gouvernement";
import { bat, guerres, type GuerresState } from "../src/univers/cites-libres/guerres";
import { CHARTES, guilde, type GuildeState } from "../src/univers/cites-libres/guilde";
import { marche, prixDe, ROUTES, type MarcheState } from "../src/univers/cites-libres/marche";
import { menace, type MenaceState } from "../src/univers/cites-libres/menace";
import { metiers, type MetiersState } from "../src/univers/cites-libres/metiers";
import { missions, type MissionsState } from "../src/univers/cites-libres/missions";
import { poidsArgument, revolution, type RevolutionState } from "../src/univers/cites-libres/revolution";
import { CYCLE, rendement, saisons, type SaisonsState } from "../src/univers/cites-libres/saisons";
import { CHAMP, EAU, FORET, SABLE, VILLAGE, evolue, vivant, type VivantState } from "../src/univers/cites-libres/vivant";
import { game } from "./cites-equilibre";
import { TOPICS } from "./univers-sim";

const MODES = Object.entries(CITES_LIBRES), r = () => new Rng(5), plain = (x: unknown) => JSON.parse(JSON.stringify(x)) as unknown;
function begin<S>(e: unknown, n: number, o: { variant?: string; short?: boolean; real?: number; rules?: object; seed?: number } = {}): S {
  const x = e as Engine; return x.setup({ seed: o.seed ?? 3, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= (o.real ?? n), skill: 0.6, team: x.teams ? i % 2 : 0 })), topics: TOPICS, rules: x.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? x.variants[0]!, short: o.short ?? false, week: 2 }) as S;
}
const mv = <C>(seat: number, choice: C, ok: boolean | number = true): Move<C> => ({ seat, choice, score: Number(ok), strength: Number(ok) });
const kinds = (ev: Ev[]) => ev.map((x) => x.k), code = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof RuleError) return e.code; throw e; } return null; };

it("quinze modes, tous au catalogue", () => { expect(MODES).toHaveLength(15); for (const [k] of MODES) expect(ENGINES[`cites-libres/${k}`]).toBeTruthy(); });

describe.each(MODES)("%s", (mode, e) => {
  it("se joue jusqu'au bout dans chaque variante, courte et longue, seul, à plusieurs et au complet", () => {
    for (const variant of e.variants) for (const short of [true, false]) for (const n of [...new Set([1, 2, 3, 7, Math.min(24, e.seats.max), e.seats.max])].filter((x) => x <= e.seats.max)) {
      if (n > 24 && !short) continue; const g = game(e, { seed: n * 3 + Number(short), pupils: Array.from({ length: n }, () => 0.7), variant, short }), o = g.outcome;
      expect(o.results.length).toBeGreaterThanOrEqual(Math.max(n, e.seats.min)); expect(o.results.length).toBeLessThanOrEqual(e.seats.max);
      for (const x of o.results) { expect(Number.isFinite(x.score)).toBe(true); expect(x.rank).toBeGreaterThanOrEqual(1); expect([0, 1, 2, 3]).toContain(x.stars); if (x.won) expect(x.stars).toBeGreaterThan(0); else if (o.reason !== "ponts-egaux") expect(x.stars).toBe(0); }
      expect(o.won).toBe(o.results.some((x) => x.won));
      for (let i = 0; i < n; i++) for (const a of apportsDe(mode, g.states.at(-1), i)) { expect(Number.isInteger(a.i) && a.i >= 0 && a.n > 0 && a.n <= 20, JSON.stringify(a)).toBe(true); }
    }
  }, 60_000);
  it("se gagne et se perd, seul face aux guerriers", () => {
    const won = (p: number) => Array.from({ length: 60 }, (_, i) => game(e, { seed: i + 11, pupils: [p] }).outcome.results[0]!.won);
    expect(won(0.95)).toContain(true); expect(won(0.35)).toContain(false);
  }, 60_000);
  it("la même partie redonne le même résultat, et passe par la base sans changer", () => {
    const o = { seed: 21, pupils: [0.7, 0.5], keep: true }, a = game(e, o), b = game(e, o); expect(b.outcome).toEqual(a.outcome); expect(b.events).toEqual(a.events); for (const s of a.states) expect(plain(s)).toEqual(s);
  }, 30_000);
  it("les choix tordus sont refusés", () => {
    for (const s of game(e, { seed: 8, pupils: [0.7, 0.6], keep: true }).states.slice(0, -1)) for (const bad of [null, 3, "x", {}, [], { at: -1 }, { v: 99 }, { act: "voler", a: 1 }, { act: "proposer", a: 99, genre: 0 }, { at: 1.5, force: 1 }, { spec: "0", motif: 0 }, { t: 9 }, { q: 0, arg: 0, force: 0 }, { pont: 3, troupe: 0 }, { bien: 0, vers: 0, lots: 99 }, { o: -1, branche: 0 }, { metier: 6 }, { loi: 99 }, { figure: -1 }, { a: 0, e: 0, force: 3 }, { nouvelle: 7 }]) expect(code(() => e.check(s, 0, bad)), JSON.stringify(bad)).toBeTruthy();
  });
  it("la vue de l'enseignant ne vise personne, et aucune vue ne dit qui est un guerrier", () => {
    const st = game(e, { seed: 4, pupils: [0.7, 0.6], keep: true }).states, keys = (x: unknown) => { const k = new Set<string>(); JSON.parse(JSON.stringify(x), (n, v: unknown) => { k.add(n); return v; }); return k; };
    for (const s of st) { for (const seat of [null, 0, 1]) for (const k of ["bot", "skill", "seed", "r", "mains", "usure", "nature", "paquet", "aVenir", "venus"]) expect(keys(e.view(s, seat)).has(k), k).toBe(false); expect((e.view(s, null) as { mine: unknown }).mine).toBeNull(); }
  });
});

describe("La Guilde", () => {
  const ready = () => { const s = begin<GuildeState>(guilde, 4); return guilde.resolve(s, [0, 1, 2, 3].map((i) => mv(i, { spec: s.offre[0]!, motif: s.motifs[1]! })), r()).state; };
  it("la spécialité votée fixe la charte, sans question", () => { const s = begin<GuildeState>(guilde, 4); expect(guilde.demand(s, 0, { spec: s.offre[0]!, motif: s.motifs[0]! })).toBeNull(); const o = ready(); expect(o.charte).toEqual(CHARTES[o.spec!]); expect(o.table).toHaveLength(4); });
  it("un voyageur convaincu remplit la charte, et le départ est celui annoncé", () => { const s = ready(); s.table[0]!.besoin = 1; s.table[0]!.metier = s.charte.findIndex((n) => n > 0); const m = s.table[0]!.metier, o = guilde.resolve(s, [mv(0, { v: 0 })], r()); expect(o.state.salle[m]).toBe(1); expect(kinds(o.events)).toContain("recrue"); const t = ready(); t.table[1]!.part = t.round; expect(kinds(guilde.resolve(t, [], r()).events)).toContain("depart"); });
  it("« amis » : recruter l'un aide à convaincre l'autre", () => { const s = ready(); Object.assign(s.table[0]!, { metier: 0, ami: 1, besoin: 1 }); Object.assign(s.table[1]!, { metier: 1, ami: 0, besoin: 4, part: 99 }); const o = guilde.resolve(s, [mv(0, { v: 0 })], r()); expect(kinds(o.events)).toContain("ami"); expect(o.state.table.find((v) => v.metier === 1 && v.ami === 0)!.besoin).toBe(2); });
});
describe("La Conquête des territoires", () => {
  it("on n'envoie qu'à côté de ses îles, et l'élan rend la question plus dure", () => { const s = begin<ConqueteState>(conquete, 4), v = conquete.view(s, 0), far = s.a.findIndex((_, i) => !v.open.includes(i)); expect(code(() => conquete.check(s, 0, { at: far, force: 1 }))).toBe("ile-trop-loin"); const at = v.open[0]!; expect([1, 2, 3].map((force) => conquete.demand(s, 0, { at, force })!.difficulty)).toEqual([1, 2, 3]); });
  it("l'île se décide à la fin de la semaine ; à égalité elle ne bouge pas", () => { const s = begin<ConqueteState>(conquete, 4), at = s.a.indexOf(-1); let o = conquete.resolve(s, [mv(0, { at, force: 2 })], r()); expect(o.state.a[at]).toBe(-1); o = conquete.resolve(o.state, [], r()); expect(o.state.a[at]).toBe(s.camp[0]); const tie = conquete.resolve(conquete.resolve(s, [mv(0, { at, force: 2 }), mv(s.camp.findIndex((c) => c !== s.camp[0]), { at, force: 2 })], r()).state, [], r()).state; expect(tie.a[at]).toBe(-1); });
  it("« brume » : l'influence des autres reste cachée, la capitale tient mieux", () => { const s = begin<ConqueteState>(conquete, 4, { variant: "brume" }), at = s.a.indexOf(-1), o = conquete.resolve(s, [mv(0, { at, force: 3 })], r()).state, other = s.camp.findIndex((c) => c !== s.camp[0]); expect(conquete.view(o, other).poids[at]![s.camp[0]!]).toBe(0); expect(conquete.view(o, 0).poids[at]![s.camp[0]!]).toBeGreaterThan(0); });
});
describe("La Diplomatie", () => {
  it("un traité demande les deux accords, et rapporte à chaque manche réussie", () => { const s = begin<DiplomatieState>(diplomatie, 6), [a, b] = [s.camp[0]!, s.camp[1]!]; const one = diplomatie.resolve(s, [mv(0, { act: "proposer", a: b, genre: 0 })], r()); expect(one.state.traites).toHaveLength(0); expect(kinds(one.events)).toContain("offre"); const two = diplomatie.resolve(one.state, [mv(1, { act: "proposer", a, genre: 0 })], r()); expect(two.state.traites).toHaveLength(1); expect(two.state.score[b]).toBe(s.besoin[b]![0]); expect(two.state.score[a]).toBe(0); });
  it("rompre a un préavis, et dédommage l'autre", () => { const s = begin<DiplomatieState>(diplomatie, 6), [a, b] = [s.camp[0]!, s.camp[1]!]; s.traites = [{ a: Math.min(a, b), b: Math.max(a, b), genre: 2, fin: 5, rompu: null }]; const o = diplomatie.resolve(s, [mv(0, { act: "rompre", a: b })], r()); expect(o.state.traites[0]).toMatchObject({ rompu: a, fin: 2 }); const p = diplomatie.resolve(o.state, [], r()); expect(p.state.score[b]).toBe(s.r.pay); expect(p.state.traites).toHaveLength(0); expect(code(() => diplomatie.check(p.state, 0, { act: "rompre", a: b }))).toBe("pas-de-traite"); });
  it("« voilée » : les envies des autres restent cachées tant qu'on n'est pas liés", () => { const s = begin<DiplomatieState>(diplomatie, 6, { variant: "voilee" }); expect(diplomatie.view(s, 0).besoin.filter(Boolean)).toHaveLength(1); });
});
describe("Le Gouvernement", () => {
  const council = () => gouvernement.resolve(begin<GouvernementState>(gouvernement, 5), [], r()).state;
  it("on élit une figure du jeu, jamais un élève ; la loi votée agit, la plus vieille sort", () => { const s = begin<GouvernementState>(gouvernement, 5); expect(s.candidats.every((f) => f >= 0 && f < 6)).toBe(true); expect(gouvernement.demand(s, 0, { figure: s.candidats[0]! })).toBeNull(); const c = council(); c.lois = [0, 1, 2]; c.projets = [5, 6, 7]; const o = gouvernement.resolve(c, [mv(0, { loi: 5 })], r()); expect(o.state.lois).toEqual([1, 2, 5]); expect(kinds(o.events)).toContain("loi-sortie"); });
  it("sans réussite, pas de loi : seuls les besoins annoncés passent", () => { const c = council(), b = c.besoins[c.round - 1]!, o = gouvernement.resolve(c, [mv(0, { loi: c.projets[0]! }, false)], r()); expect(kinds(o.events)).toContain("pas-siege"); expect(o.state.lois).toEqual(c.lois); c.jauges.forEach((x, j) => expect(o.state.jauges[j]).toBe(Math.max(0, x - b.filter((q) => q.j === j).reduce((t, q) => t + q.n, 0)))); expect(gouvernement.view(c, 0).besoins[0]).toEqual(b); });
});
describe("L'Économie du monde", () => {
  it("produire, échanger, livrer : le stock suit, et la halle est comptée", () => { const s = begin<EconomieState>(economie, 4); s.atout[0] = 0; let o = economie.resolve(s, [mv(0, { act: "produire", bien: 0 })], r()).state; expect(o.stock[0]![0]).toBe(1 + s.r.make + s.r.gift); o = economie.resolve(o, [mv(0, { act: "echanger", donne: 0, prend: 1 })], r()).state; expect(o.stock[0]![1]).toBe(1 + s.r.swap); expect(o.halle[1]).toBe(s.r.hall - s.r.swap); o.commandes[0] = { besoin: [0, 2, 0, 0], prix: 9, sujet: 0 }; const d = economie.resolve(o, [mv(0, { act: "livrer", c: 0 })], r()).state; expect(d.ecus[0]).toBe(9); expect(code(() => economie.check(d, 1, { act: "livrer", c: 1 }))).toBe("stock-insuffisant"); });
  it("le reste du stock part avec l'élève, rien ne se transforme en argent", () => { const s = begin<EconomieState>(economie, 4); s.stock[0] = [6, 1, 3, 0]; expect(apportsDe("l-economie-du-monde", s, 0)).toEqual([{ k: "biens", i: 0, n: 4 }, { k: "biens", i: 2, n: 2 }]); });
});
describe("Les Guerres de guildes", () => {
  it("bélier, bouclier, cerf-volant : chacun en bat un", () => { expect([0, 1, 2].map((a) => [0, 1, 2].filter((b) => bat(a, b)))).toEqual([[1], [2], [0]]); const s = begin<GuerresState>(guerres, 6); s.rafales = []; const o = guerres.resolve(s, [mv(0, { pont: 1, troupe: 0 }), mv(1, { pont: 1, troupe: 1 })], r()).state; expect(o.pont[1]).toBe(1); });
  it("la rafale annoncée double le pas, et personne n'avance sans réussir", () => { const s = begin<GuerresState>(guerres, 6); s.rafales = [{ round: 1, pont: 2 }]; expect(guerres.view(s, 1).rafales).toEqual(s.rafales); expect(guerres.resolve(s, [mv(1, { pont: 2, troupe: 0 })], r()).state.pont[2]).toBe(-2); expect(guerres.resolve(s, [mv(1, { pont: 2, troupe: 0 }, false)], r()).state.pont[2]).toBe(0); });
});
describe("Les Missions collectives", () => {
  it("on ne fait pas deux fois la même tâche de suite, et il faut finir les trois pour repartir", () => { const s = begin<MissionsState>(missions, 4); s.taches.forEach((t) => { t.besoin = 2; }); const o = missions.resolve(s, [mv(0, { t: 0 })], r()).state; expect(code(() => missions.check(o, 0, { t: 0 }))).toBe("au-suivant"); expect(o.etape).toBe(0); const p = missions.resolve(o, [mv(0, { t: 1 }, 1), mv(1, { t: 0 }), mv(2, { t: 1 }), mv(3, { t: 2 })], r()); expect(kinds(p.events)).toContain("elan"); });
});
describe("La Construction de ville", () => {
  it("chaque matière a son bâtiment, et un voisin différent embellit", () => { expect(["MATH", "PHYSICS", "CHEMISTRY", "SVT", "FRENCH", "ENGLISH", "HISTORY", "INFO"].map(batimentDe)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); const s = begin<ConstructionState>(construction, 4); s.belvedere = 15; s.sol.forEach((p) => { p.b = -1; }); s.sol[0] = { b: 0, etages: 1, pierres: 0 }; s.sol[1] = { b: 1, etages: 1, pierres: 0 }; expect(charme(s)).toBe(2 * s.r.level + s.r.pair); s.sol[1]!.b = 0; expect(charme(s)).toBe(2 * s.r.level); });
  it("rocher et parcelle prise se refusent", () => { const s = begin<ConstructionState>(construction, 4, { variant: "falaise" }), rock = s.sol.findIndex((p) => p.b === -2); expect(code(() => construction.check(s, 0, { plan: 0, at: rock }))).toBe("parcelle-rocher"); const at = s.sol.findIndex((p) => p.b === -1); s.sol[at] = { b: (s.plans[0]!.b + 1) % 8, etages: 1, pierres: 0 }; expect(code(() => construction.check(s, 0, { plan: 0, at }))).toBe("parcelle-prise"); });
});
describe("Le Conseil des guildes", () => {
  it("un discours rallie une délégation, et l'accord vient à quatre", () => { const s = begin<ConseilState>(conseil, 6); s.conviction = s.conviction.map((_, c) => (c < 3 ? [5, 0, 0, 0] : [0, 1, 0, 0])); const o = conseil.resolve(s, [0, 1, 2, 3, 4, 5].map((i) => mv(i, { a: 3, e: 0, force: 2 })), r()); expect(kinds(o.events)).toEqual(expect.arrayContaining(["discours", "rallie", "adopte"])); expect(o.outcome!.reason).toBe("accord-trouve"); expect(conseil.demand(s, 0, { a: 3, e: 0, force: 2 })!.difficulty).toBe(2); });
});
describe("Le Marché mondial", () => {
  it("rare, c'est cher ; chaque voyage déplace les stocks et donc les prix", () => { const s = begin<MarcheState>(marche, 5); expect(prixDe(s.r, 2)).toBeGreaterThan(prixDe(s.r, 14)); const p = s.port[0]!, to = ROUTES[p]![0]!; s.stock[p]![0] = 12; s.stock[to]![0] = 2; s.nature[p]![0] = 12; s.nature[to]![0] = 2; const o = marche.resolve(s, [mv(0, { bien: 0, vers: to, lots: 2 })], r()).state; expect(o.ecus[0]).toBeGreaterThan(0); expect(o.stock[to]![0]).toBeGreaterThan(2); expect(o.port[0]).toBe(to); expect(code(() => marche.check(s, 0, { bien: 0, vers: p, lots: 1 }))).toBe("port-trop-loin"); });
  it("une mauvaise route ne fait jamais descendre sous zéro", () => { const s = begin<MarcheState>(marche, 5), p = s.port[0]!, to = ROUTES[p]![0]!; s.stock[p]![0] = 1; s.stock[to]![0] = 15; expect(marche.resolve(s, [mv(0, { bien: 0, vers: to, lots: 1 })], r()).state.ecus[0]).toBe(0); });
});
describe("La Grande menace", () => {
  it("même si tous le harponnent juste, une manche lui ôte au plus une part de sa colère", () => { for (const n of [1, 4, 30]) { const s = begin<MenaceState>(menace, n), o = menace.resolve(s, Array.from({ length: n }, (_, i) => ({ ...mv(i, { act: "harpon" }), strength: 3 })), r()); expect(o.outcome).toBeNull(); expect(o.state.vie).toBeCloseTo(s.max * (1 - s.r.most), 1); } });
  it("son chemin est fixé au départ et montré d'avance, quoi qu'on réponde", () => { const s = begin<MenaceState>(menace, 5), v = menace.view(s, 0); expect(v.chemin).toEqual(s.chemin.slice(0, 3)); const good = menace.resolve(s, [mv(0, { act: "harpon" })], r()).state, bad = menace.resolve(s, [mv(0, { act: "harpon" }, false)], r()).state; expect(good.chemin).toEqual(bad.chemin); expect(menace.view(bad, 0).chemin[0]).toEqual(v.chemin[1]); });
  it("un paravent complet tient ; une île noyée se rallume", () => { const s = begin<MenaceState>(menace, 5, { rules: { shield: 0.1 } }), at = s.chemin[0]![0]; const o = menace.resolve(s, [mv(0, { act: "paravent", at })], r()); expect(o.state.brume[at]).toBe(false); expect(kinds(o.events)).toContain("tenu"); const p = menace.resolve(s, [], r()).state; expect(p.brume[at]).toBe(true); expect(code(() => menace.check(p, 0, { act: "paravent", at }))).toBe("ile-noyee"); expect(kinds(menace.resolve(p, [mv(0, { act: "rallumer", at })], r()).events)).toContain("rallumee"); });
});
describe("Les Classes de personnages", () => {
  it("un métier évolue après deux réussites, et il faut choisir sa branche", () => { let s = begin<MetiersState>(metiers, 4); s = metiers.resolve(s, [0, 1, 2, 3].map((i) => mv(i, { metier: i })), r()).state; s.obstacles.forEach((o) => { o.besoin = [9, 9, 0, 0]; }); for (let k = 0; k < 2; k++) s = metiers.resolve(s, [mv(0, { o: 0, branche: null })], r()).state; expect(metiers.view(s, 0).evolue).toBe(true); expect(code(() => metiers.check(s, 0, { o: 0 }))).toBe("choisis-ta-branche"); const o = metiers.resolve(s, [mv(0, { o: 0, branche: 1 })], r()); expect(o.state.branche[0]).toBe(1); expect(kinds(o.events)).toContain("evolue"); });
});
describe("Les Saisons du monde", () => {
  it("chaque saison double un travail et en ferme un autre", () => { const s = begin<SaisonsState>(saisons, 4), c = CYCLE[s.ordre[0]!]!; expect(code(() => saisons.check(s, 0, { t: c.ferme }))).toBe("hors-saison"); expect(rendement(s.r, 0, 0, 0, 0).n).toBe(2 * rendement(s.r, 2, 0, 0, 0).n); });
  it("« capricieuses » : on ne voit que la saison suivante", () => { const v = saisons.view(begin<SaisonsState>(saisons, 4, { variant: "capricieuses" }), 0); expect(v.ordre[0]).toBeGreaterThanOrEqual(0); expect(v.ordre[1]).toBeGreaterThanOrEqual(0); expect(v.ordre.slice(2).every((x) => x === -1)).toBe(true); });
});
describe("La Révolution", () => {
  it("l'argument préféré pèse double ; la loi gêne pour de vrai", () => { const s = begin<RevolutionState>(revolution, 5), q = s.quartiers[0]!; const w = (gene: number, arg: number) => poidsArgument({ gene, acquis: [], fit: 2 }, q, arg, 1); expect(w(1, q.gout)).toBe(2 * w(1, (q.gout + 1) % 3)); expect(w(0, q.gout)).toBe(w(1, q.gout) / 2); s.gene = 2; s.dernier[0] = 1; expect(code(() => revolution.check(s, 0, { q: 0, arg: 1, force: 1 }))).toBe("jamais-deux-fois"); });
  it("trois quartiers convaincus : la loi tombe, et on vote la suivante sans question", () => { const s = begin<RevolutionState>(revolution, 5); s.gene = 1; s.quartiers.forEach((x) => { x.but = 0.5; }); const o = revolution.resolve(s, [0, 1, 2].map((i) => mv(i, { q: i, arg: s.quartiers[i]!.gout, force: 1 })), r()); expect(kinds(o.events)).toContain("loi-tombe"); expect(o.state.vote).toHaveLength(2); const n = o.state.vote![0]!; expect(revolution.demand(o.state, 0, { nouvelle: n })).toBeNull(); expect(revolution.resolve(o.state, [mv(0, { nouvelle: n })], r()).state.acquis).toEqual([n]); });
});
describe("Le Monde vivant", () => {
  it("un champ sans eau sèche ; le sable entre deux forêts reverdit ; le vent épargne l'abrité", () => { const sol = Array.from({ length: 20 }, () => 5); sol[0] = CHAMP; expect(evolue(sol, false)[0]).toBe(SABLE); sol[1] = EAU; expect(evolue(sol, false)[0]).toBe(CHAMP); expect(evolue(sol, true)[0]).toBe(SABLE); sol[5] = VILLAGE; expect(evolue(sol, true)[0]).toBe(CHAMP); sol[11] = SABLE; sol[10] = FORET; sol[12] = FORET; expect(evolue(sol, false)[11]).toBe(FORET); });
  it("l'équilibre doit durer une manche de plus, sauf à la dernière ; un raté de tous ne le valide pas", () => {
    const s = { ...begin<VivantState>(vivant, 4), sol: [0, 0, 0, 1, 1, 2, 2, 2, 1, 1, 3, 3, 3, 1, 1, 4, 4, 4, 5, 5], but: [4, 3, 3] as [number, number, number], rounds: 9 } as VivantState, go = (x: VivantState, ok: boolean) => vivant.resolve(x, [mv(0, { at: 15, p: 3 }, ok)], r());
    const a = go(s, true); expect(a.outcome).toBeNull(); expect(kinds(a.events)).toContain("tient"); expect(vivant.view(a.state, 0).tient).toBe(true); expect(go(a.state, false).outcome).toBeNull(); expect(vivant.resolve(a.state, [mv(0, { at: 16, p: 3 }, true)], r()).outcome?.won).toBe(true); expect(go({ ...s, round: 9 }, true).outcome?.won).toBe(true);
  });
  it("si personne ne réussit, le monde attend ; la vue annonce la suite", () => { const s = begin<VivantState>(vivant, 4), o = vivant.resolve(s, [mv(0, { at: s.sol.indexOf(SABLE), p: 0 }, false)], r()); expect(o.state.sol).toEqual(s.sol); expect(kinds(o.events)).toContain("monde-attend"); const v = vivant.view(s, 0); for (const x of v.suite) expect(x.en).not.toBe(s.sol[x.at]); });
});
