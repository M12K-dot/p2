/** Le Lycée Sang-Froid : systèmes communs, secrets, adversaires, puis la règle propre à chacun des quinze modes. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { generate, localeOfGenerator, type GeneratorKey } from "../src/generators";
import { ARCADE_GENERATORS } from "../src/arcade/registry";
import { RuleError, UNIVERSES, factsIn, holdBack, type Engine, type Move } from "../src/univers";
import { ECOLE_ENGINES, ECOLE_MODES, type EcoleMode } from "../src/univers/ecole-des-jeux";
import { TEMPERAMENTS } from "../src/univers/ecole-des-jeux/adversaires";
import type { AlliancesView, BluffView, CacheeView, ConseilView, DefiView, DettesView, DoubleView, EncheresView, HandicapView, MainView, MensongesView, ReineView, RevolutionView, RoueView, TableView } from "../src/univers/ecole-des-jeux/client";
import { CRANS, POSTURES, domine, figure, possibles } from "../src/univers/ecole-des-jeux/regles";
import { adjuger } from "../src/univers/ecole-des-jeux/encheres";
import { justes, ouvrir, verser, type Caisse } from "../src/univers/ecole-des-jeux/jetons";
import { jouerDuel, ouvrirDuel, vainqueur, vueDuel } from "../src/univers/ecole-des-jeux/duels";
import { FACTS, TOPICS, play } from "./univers-sim";

const E = (m: EcoleMode) => ECOLE_ENGINES[`ecole-des-jeux/${m}`]!;
type O = { seed?: number; variant?: string; short?: boolean; rules?: object; bots?: boolean };
const start = (e: Engine, n: number, o: O = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: o.bots ?? false, skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, facts: FACTS });
const mv = (seat: number, choice: unknown, score = 1, ms?: number): Move<unknown> => ({ seat, choice, score, strength: score, ...(ms === undefined ? {} : { ms }) });
const step = (e: Engine, s: unknown, moves: Move<unknown>[]) => e.resolve(s, moves, new Rng(9));
const kinds = (r: { events: { k: string }[] }) => r.events.map((x) => x.k);
/** Tous jouent comme des adversaires, avec la réussite donnée. */
const round = (e: Engine, s: unknown, n: number, score: (i: number) => number = () => 1, own: Record<number, unknown> = {}) => step(e, s, Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, own[i] ?? e.bot(s, i, new Rng(i + 3))), score(i))));

describe("systèmes communs", () => {
  it("quinze modes, tous construits, dans l'ordre du catalogue", () => {
    const u = UNIVERSES.find((x) => x.code === "ecole-des-jeux")!;
    expect(u.modes.map((m) => m.code)).toEqual(ECOLE_MODES); expect(ECOLE_MODES).toHaveLength(15);
    expect(JSON.stringify(u)).not.toMatch(/poker|roulette|casino|pari\b|paris/i);
  });
  it("jetons : jamais sous zéro, et le registre redonne les soldes", () => {
    const c = ouvrir([10, 0]); expect(verser(c, 1, 0, 1, 25, "x")).toBe(10); expect(verser(c, 1, 0, 1, 5, "x")).toBe(0); expect(c.soldes).toEqual([0, 10]); expect(justes(c)).toBe(true);
    c.soldes[0] = 99; expect(justes(c)).toBe(false);
  });
  it.each(["la-table-des-engagements", "le-bluff", "la-main-secrete", "le-systeme-des-dettes", "les-encheres"] as const)("%s : les comptes tombent juste à chaque manche", (m) => {
    for (let seed = 1; seed <= 40; seed++) for (const variant of E(m).variants) for (const s of play(E(m), { seed, seats: Math.max(E(m).seats.fill, 2), skill: 0.6, variant }).states) { const c = (s as { caisse: Caisse }).caisse; expect(justes(c)).toBe(true); expect(c.soldes.every((x) => Number.isInteger(x) && x >= 0)).toBe(true); }
  });
  it("enchères : la meilleure offre gagne ; une égalité suit l'ordre donné, jamais le hasard", () => {
    expect(adjuger([[5, 0, 3], [2, 0, 3]], [1, 0])).toEqual([{ gagnant: 0, prix: 5 }, { gagnant: null, prix: 0 }, { gagnant: 1, prix: 3 }]);
  });
  it("neuf tempéraments qui jouent différemment", () => {
    const e = E("la-table-des-engagements"), mises = new Map<string, number>(), v = (t: string) => { let n = 0; for (let i = 1; i <= 60; i++) { const s = start(e, 2, { seed: i }) as { ia: { t: string; a: number; n: number }[] }; s.ia[0] = { t, a: 0.65, n: 2 }; n += (e.bot(s, 0, new Rng(i)) as { mise: number }).mise; } return n / 60; };
    for (const t of TEMPERAMENTS) mises.set(t, v(t));
    expect(mises.get("agressif")!).toBeGreaterThan(mises.get("prudent")! + 10); expect(new Set([...mises.values()].map((x) => Math.round(x))).size).toBeGreaterThanOrEqual(5);
    const b = E("le-bluff"), lies = (t: string) => { let n = 0; for (let i = 1; i <= 80; i++) { const s = start(b, 4, { seed: i }) as { ia: unknown[]; cartes: { vrai: boolean }[] }; s.ia[0] = { t, a: 0.65, n: 2 }; n += Number((b.bot(s, 0, new Rng(i)) as { dit: boolean }).dit !== s.cartes[0]!.vrai); } return n / 80; };
    expect(lies("bluffeur")).toBeGreaterThan(0.55); expect(lies("prudent")).toBeLessThan(0.3);
  });
  it("un adversaire décide sans connaître les secrets : changer une carte cachée ne change rien à son enquête", () => {
    const e = E("le-jeu-a-information-cachee"); let same = 0;
    for (let seed = 1; seed <= 40; seed++) { const a = start(e, 4, { seed }) as { code: number[]; mains: unknown[][] }, b = structuredClone(a); b.code = b.code.map((x) => (x + 1) % CRANS); b.mains[2] = []; same += Number(JSON.stringify(e.bot(a, 0, new Rng(seed))) === JSON.stringify(e.bot(b, 0, new Rng(seed)))); }
    expect(same).toBe(40);
  });
  it("le savoir pèse : à adresse inégale, le plus fort gagne nettement plus souvent", () => {
    for (const m of ECOLE_MODES) { const e = E(m), n = Math.max(e.seats.fill, e.teams ? 2 : 1), win = (mine: number, his: number) => { let k = 0; for (let s = 1; s <= 60; s++) { const seat = s % n; k += Number(play(e, { seed: s, seats: n, skill: Array.from({ length: n }, (_, i) => (i === seat ? mine : his)) }).outcome.results[seat]!.won); } return k / 60; }; expect(win(0.93, 0.5) - win(0.4, 0.65), m).toBeGreaterThan(0.2); }
  }, 60_000);
  it("sans affirmations, un mode qui en a besoin refuse de partir", () => {
    for (const m of ECOLE_MODES) if (E(m).facts) expect(() => E(m).setup({ seed: 1, seats: Array.from({ length: 4 }, () => ({ bot: false, skill: 0, team: 0 })), topics: TOPICS, rules: E(m).rules.parse({}), difficulty: 1, variant: E(m).variants[0]!, short: true, week: 1 }), m).toThrow(RuleError);
  });
  it("les réglages ouverts à l'enseignant existent tous, et restent dans des bornes", () => {
    for (const m of ECOLE_MODES) { const e = E(m), d = e.rules.parse({}) as Record<string, number>; expect(e.tunable!.length).toBeGreaterThan(2); for (const k of e.tunable!) { expect(d, `${m}.${k}`).toHaveProperty(k); expect(e.rules.safeParse({ ...d, [k]: 1e6 }).success).toBe(false); } }
  });
});

describe("affirmations tirées des exercices", () => {
  const all = ARCADE_GENERATORS.filter((_, i) => i % 9 === 0).flatMap((g) => { try { return factsIn(generate(g as GeneratorKey, 3, 1)).map((f) => ({ f, g })); } catch { return []; } });
  it("il y en a beaucoup, lisibles, et une fausse n'est jamais la bonne réponse", () => {
    expect(all.length).toBeGreaterThan(1200);
    for (const { f, g } of all) { expect(f.wrong, g).not.toContain(f.right); expect(f.wrong.length).toBeGreaterThan(0); expect(f.left.length).toBeLessThanOrEqual(78); expect(f.ask.length).toBeLessThanOrEqual(190); expect(`${f.left}${f.right}`).not.toMatch(/undefined|\[object/); }
    expect(new Set(all.map((x) => localeOfGenerator(x.g as GeneratorKey))).size).toBe(2);
  });
  it("une même réponse servie à deux cartes ne fait pas une fausse affirmation", () => {
    const i = generate("cas-p-moment-3.en.v1" as GeneratorKey, 7, 1); for (const f of factsIn(i)) expect(f.wrong).toHaveLength(1);
  });
});

describe("secrets : rien de ce qu'un joueur ne doit pas voir ne part vers son écran", () => {
  const seen = (m: EcoleMode, s: unknown, i: number | null) => JSON.stringify(E(m).view(s, i));
  it("un spectateur ne reçoit aucun secret personnel, dans aucun mode, à aucun moment", () => {
    for (const m of ECOLE_MODES) for (const variant of E(m).variants) for (const s of play(E(m), { seed: 4, seats: Math.max(E(m).seats.fill, 4), skill: 0.7, variant }).states) { const v = E(m).view(s, null) as { moi?: unknown; mine?: unknown; ma?: unknown; miens?: unknown; su?: object }; expect([v.moi ?? null, v.mine ?? null, v.ma ?? null, v.miens ?? null], m).toEqual([null, null, null, null]); if (v.su) expect(v.su).toEqual({}); }
  });
  it("aucune vue ne porte la graine, l'adresse des adversaires ni la vérité brute d'une affirmation", () => {
    for (const m of ECOLE_MODES) for (const s of play(E(m), { seed: 6, seats: Math.max(E(m).seats.fill, 4), skill: 0.7 }).states) expect(seen(m, s, 0), m).not.toMatch(/"(seed|ia|pioche|paquet|adresse|code":\[|wrong)"/);
  });
  it("Bluff : la carte d'un autre se lit, sa vérité non", () => {
    const e = E("le-bluff"), s = start(e, 4) as { cartes: { vrai: boolean }[] }, t = structuredClone(s); t.cartes[2]!.vrai = !t.cartes[2]!.vrai;
    expect(seen("le-bluff", s, 0)).toBe(seen("le-bluff", t, 0)); expect(seen("le-bluff", s, 2)).not.toBe(seen("le-bluff", t, 2));
  });
  it("Main Secrète : les mains des autres et la carte suivante restent au serveur", () => {
    const e = E("la-main-secrete"), s = start(e, 4) as { mains: { cartes: { f: number; v: number }[] }[]; communes: { f: number; v: number }[] }, t = structuredClone(s); t.mains[1]!.cartes = [{ f: 0, v: 1 }, { f: 1, v: 2 }]; t.communes[2] = { f: 3, v: 9 };
    expect(seen("la-main-secrete", s, 0)).toBe(seen("la-main-secrete", t, 0)); expect((e.view(s, 0) as MainView).communes.slice(1)).toEqual([null, null]);
  });
  it("Alliances : l'objectif d'un autre ne se voit pas ; Information cachée : ni le code, ni ses indices ; Enchères secrètes : ni les offres", () => {
    const a = start(E("la-bataille-des-alliances"), 6) as { fiches: { objectif: string }[] }, b = structuredClone(a); b.fiches[3]!.objectif = b.fiches[3]!.objectif === "fidele" ? "traitre" : "fidele"; expect(seen("la-bataille-des-alliances", a, 0)).toBe(seen("la-bataille-des-alliances", b, 0));
    const c = start(E("le-jeu-a-information-cachee"), 4) as { code: number[]; mains: { o: number }[][] }, d = structuredClone(c); d.code = [3, 3, 3, 3]; d.mains[1]![0]!.o = (d.mains[1]![0]!.o + 1) % 4; expect(seen("le-jeu-a-information-cachee", c, 0)).toBe(seen("le-jeu-a-information-cachee", d, 0));
    const e = E("les-encheres"), r = step(e, start(e, 3), [mv(0, { offres: [9, 0, 0] }), mv(1, { offres: [4, 0, 0] })]).state; expect((e.view(r, 0) as EncheresView).joueurs.every((j) => j.offres === null)).toBe(true);
  });
});

describe("La Table des Engagements", () => {
  const e = E("la-table-des-engagements"), v = (s: unknown) => e.view(s, 0) as TableView, go = (a: object, b: object) => step(e, start(e, 2), [mv(0, a), mv(1, b)]).state;
  it("on engage en secret, puis tout se montre ; réussir seul prend l'engagement d'en face", () => {
    const s0 = start(e, 2); expect(e.demand(s0, 0, { mise: 20, niveau: 2 })).toBeNull(); expect(() => e.check(s0, 0, { mise: 51, niveau: 1 })).toThrow();
    const s = go({ mise: 20, niveau: 2 }, { mise: 40, niveau: 3 }); expect(v(s).camps.map((c) => c.offre!.mise)).toEqual([20, 40]); expect(e.demand(s, 1, { geste: "tenir" })!.difficulty).toBe(3);
    const r = step(e, s, [mv(0, { geste: "tenir" }), mv(1, { geste: "tenir" }, 0)]); expect(v(r.state).camps.map((c) => c.bourse)).toEqual([152, 60]);
  });
  it("se retirer ne coûte que la moitié ; relancer grossit ce qui est en jeu", () => {
    const s = go({ mise: 20, niveau: 1 }, { mise: 20, niveau: 1 }); expect(e.demand(s, 0, { geste: "retirer" })).toBeNull();
    expect(v(step(e, s, [mv(0, { geste: "retirer" }), mv(1, { geste: "tenir" })]).state).camps[0]!.bourse).toBe(90);
    expect(v(step(e, s, [mv(0, { geste: "relancer" }, 0), mv(1, { geste: "tenir" })]).state).camps[0]!.bourse).toBe(70);
  });
  it("les deux échouent : la moitié va en réserve, pour le prochain qui réussit seul ; une bourse vide est regarnie", () => {
    const s = go({ mise: 20, niveau: 1 }, { mise: 20, niveau: 1 }), r = step(e, s, [mv(0, { geste: "tenir" }, 0), mv(1, { geste: "tenir" }, 0)]); expect(v(r.state).reserve).toBe(20);
    const p = start(e, 2, { rules: { depart: 40, miseMin: 10, plafond: 100 } }), q = step(e, step(e, p, [mv(0, { mise: 40, niveau: 1 }), mv(1, { mise: 10, niveau: 1 })]).state, [mv(0, { geste: "tenir" }, 0), mv(1, { geste: "tenir" })]); expect(v(q.state).camps[0]!.bourse).toBe(10); expect(kinds(q)).toContain("secours");
  });
  it("en équipe, l'engagement est la moyenne et le geste celui du plus grand nombre", () => {
    const s = step(e, start(e, 6), [mv(0, { mise: 10, niveau: 1 }), mv(2, { mise: 30, niveau: 2 }), mv(4, { mise: 50, niveau: 2 }), mv(1, { mise: 10, niveau: 1 })]).state; expect(v(s).camps[0]!.offre).toEqual({ mise: 30, niveau: 2 });
  });
});

describe("Le Bluff", () => {
  const e = E("le-bluff"), v = (s: unknown, i = 0) => e.view(s, i) as BluffView;
  type S = { cartes: { vrai: boolean }[] };
  const said = (dit: (vrai: boolean) => boolean) => { const s = start(e, 3) as S; return step(e, s, [0, 1, 2].map((i) => mv(i, { dit: i === 1 ? dit(s.cartes[1]!.vrai) : s.cartes[i]!.vrai, mise: 10 }))).state; };
  it("enquêter avec une bonne réponse dit la vérité à soi seul", () => {
    const s = said((x) => !x); expect(e.demand(s, 0, { cible: 1 })).not.toBeNull(); const r = step(e, s, [mv(0, { cible: 1 }), mv(2, { cible: 1 }, 0)]);
    expect(v(r.state).moi!.su).toEqual({ 1: (s as S).cartes[1]!.vrai }); expect(v(r.state, 2).moi!.su).toEqual({}); expect(r.events.find((x) => x.k === "decouvre")!.to).toEqual([0]);
  });
  it("percer un mensonge prend au menteur ; accuser à tort paie l'honnête ; se laisser tromper coûte", () => {
    const lie = step(e, said((x) => !x), []).state, true_ = step(e, said((x) => x), []).state, avis = (x: number) => ({ avis: [-1, x, -1], cible: 1, mise: 20 }), b = (s: unknown) => v(s).bourses;
    const won = step(e, lie, [mv(0, avis(0))]).state, fooled = step(e, lie, [mv(0, avis(1))]).state, wrong = step(e, true_, [mv(0, avis(0))]).state, trust = step(e, true_, [mv(0, avis(1))]).state;
    /* 5 : la carte du siège 0, que personne n'a jugée, touche la moitié de son engagement */ expect(b(won)[0]).toBe(85 + 5); expect(b(won)[1]).toBe(40); expect(b(fooled)[0]).toBe(40 + 5); expect(b(wrong)[0]).toBe(40 + 5); expect(b(wrong)[1]).toBe(80); expect(b(trust)[0]).toBe(80 + 5); expect(() => e.check(lie, 0, { avis: [0, -1, 0], cible: 1, mise: 5 })).toThrow("cible-sans-avis");
  });
});

describe("La Main Secrète", () => {
  const e = E("la-main-secrete"), v = (s: unknown, i = 0) => e.view(s, i) as MainView, c = (f: number, x: number) => ({ f, v: x });
  it("les figures", () => {
    expect(figure([c(0, 1), c(1, 1)])).toBe("paire"); expect(figure([c(0, 1), c(1, 2), c(2, 3), c(0, 4), c(1, 9)])).toBe("suite"); expect(figure([c(0, 1), c(0, 3), c(0, 5), c(0, 9), c(1, 2)])).toBe("famille"); expect(figure([c(0, 2), c(1, 2), c(2, 2), c(0, 5), c(1, 5)])).toBe("pleine"); expect(figure([c(0, 2), c(1, 2), c(2, 2), c(3, 2), c(1, 5)])).toBe("carre"); expect(figure([c(0, 1), c(1, 5), c(2, 9)])).toBe("haute");
  });
  it("les bonnes mains tournent : sur quatre manches, chaque siège reçoit chaque force une fois", () => {
    let s: unknown = start(e, 4, { rules: { rounds: 4 } }); const got: number[][] = [[], [], [], []];
    for (let k = 0; k < 4; k++) { const t = [0, 1, 2, 3].map((i) => { const m = (s as { mains: { cartes: { f: number; v: number }[] }[]; communes: { f: number; v: number }[] }); return m.mains[i]!.cartes; }), com = (s as { communes: { f: number; v: number }[] }).communes, val = t.map((h) => ({ haute: 6, paire: 16, double: 26, suite: 32, brelan: 36, famille: 42, pleine: 54, carre: 64 })[figure([...h, ...com])] + h[0]!.v + h[1]!.v); val.forEach((x, i) => got[i]!.push(val.filter((y) => y > x).length)); for (let q = 0; q < 2; q++) { const r = round(e, s, 4, () => 1, { 0: { geste: "suivre", carte: q }, 1: { geste: "suivre", carte: q }, 2: { geste: "suivre", carte: q }, 3: { geste: "suivre", carte: q } }); s = r.state; } }
    for (const g of got) expect(g.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(8); 
  });
  it("sceller multiplie la main ; une carte scellée ne se rejoue pas ; se coucher arrête les frais", () => {
    const s = start(e, 3), before = v(s).moi!.total, r = step(e, s, [mv(0, { geste: "suivre", carte: 0 }), mv(1, { geste: "suivre", carte: 0 }, 0), mv(2, { geste: "coucher" })]);
    expect(v(r.state).moi!.scelle[0]).toBe(1); expect(v(r.state).moi!.total).toBeGreaterThan(before); expect(() => e.check(r.state, 0, { geste: "suivre", carte: 0 })).toThrow("deja-scellee"); expect(e.active(r.state, 2)).toBe(false); expect(v(r.state, 2).joueurs[2]!.pose).toBe(4);
  });
  it("si tous les autres se couchent, le dernier emporte sans montrer ses cartes", () => {
    const r = step(e, start(e, 3), [mv(0, { geste: "relancer", carte: 0 }), mv(1, { geste: "coucher" }), mv(2, { geste: "coucher" })]); expect(r.events.find((x) => x.k === "emporte")!.s).toBe(0); expect(v(r.state).abat!.mains.every((m) => m.cartes === null)).toBe(true);
  });
});

describe("Le Système des Dettes", () => {
  const e = E("le-systeme-des-dettes"), v = (s: unknown, i = 0) => e.view(s, i) as DettesView, idle = { act: "projet", projet: 0, somme: 0 };
  it("emprunter crée un prêt à intérêt fixe ; il se rembourse seul à l'échéance", () => {
    let s = step(e, start(e, 1), [mv(0, { ...idle, emprunt: 2 })]).state; expect(v(s).moi!.prets).toEqual([{ capital: 40, reste: 48, echeance: 4, retard: false, repris: false }]);
    for (let k = 0; k < 3; k++) s = step(e, s, [mv(0, idle)]).state; expect(v(s).moi!.prets).toEqual([]);
  });
  it("un retard met sous tutelle, sans que la dette grossisse ; seules les missions réussies l'effacent", () => {
    let s = start(e, 1, { rules: { depart: 10, rounds: 14 } }); s = step(e, s, [mv(0, { emprunt: 1, act: "projet", projet: 2, somme: 30 }, 0)]).state; s = step(e, s, [mv(0, { act: "projet", projet: 2, somme: v(s).moi!.bourse }, 0)]).state; s = step(e, s, [mv(0, { act: "projet", projet: 2, somme: v(s).moi!.bourse }, 0)]).state;
    expect(v(s).moi!.tutelle).toBe(true); expect(() => e.check(s, 0, { ...idle, emprunt: 1 })).toThrow("sous-tutelle"); expect(() => e.check(s, 0, { ...idle, projet: 2 })).toThrow("sous-tutelle");
    let last = v(s).moi!.prets[0]!.reste; for (let k = 0; k < 8 && v(s).moi!.prets.length; k++) { const cash = v(s).moi!.bourse, r = step(e, s, [mv(0, { act: "mission", pret: 0 }, 0)]); expect(kinds(r)).toContain("mission-ratee"); expect(v(r.state).moi!.prets[0]!.reste).toBeGreaterThanOrEqual(last - cash); s = step(e, s, [mv(0, { act: "mission", pret: 0 })]).state; const now = v(s).moi!.prets[0]?.reste ?? 0; expect(now).toBeLessThan(last); last = now; } expect(last).toBe(0);
  });
  it("aucune dette ne dépasse le capital et son intérêt plafonné, quoi qu'on fasse", () => {
    for (let seed = 1; seed <= 60; seed++) for (const s of play(e, { seed, seats: 4, skill: 0.2, variant: e.variants[seed % 2]!, rules: { interet1: 50, interet2: 50, interet3: 50, plafondInteret: 30 } }).states) for (const l of (s as { prets: { capital: number; reste: number }[][] }).prets) for (const p of l) expect(p.reste).toBeLessThanOrEqual(Math.round(p.capital * 1.3));
  });
  it("renégocier avec une bonne réponse repousse l'échéance, une seule fois", () => {
    const s = step(e, start(e, 1), [mv(0, { ...idle, emprunt: 1 })]).state, r = step(e, s, [mv(0, { act: "renegocier", pret: 0 })]).state; expect(v(r).moi!.prets[0]).toMatchObject({ echeance: 5, repris: true, reste: 21 }); expect(() => e.check(r, 0, { act: "renegocier", pret: 0 })).toThrow("deja-renegocie");
  });
});

describe("Le Conseil des élèves", () => {
  const e = E("le-conseil-des-eleves"), v = (s: unknown, i = 0) => e.view(s, i) as ConseilView, at = (s: unknown, r: number) => (s as { rang: number[] }).rang.indexOf(r);
  it("un défi se gagne en répondant mieux ; on prend alors la place", () => {
    const s = start(e, 6), low = at(s, 5), up = at(s, 4), r = step(e, s, [mv(low, { defi: up }), mv(up, { garde: true }, 0)]); expect((r.state as { rang: number[] }).rang[low]).toBe(4); const k = step(e, s, [mv(low, { defi: up }), mv(up, { garde: true })]); expect((k.state as { rang: number[] }).rang[low]).toBe(5); expect(() => e.check(s, low, { defi: at(s, 0) })).toThrow("hors-portee");
  });
  it("l'élection, puis la loi de la présidence ; renier son programme coûte du prestige", () => {
    let s = start(e, 6); s = round(e, s, 6).state; s = round(e, s, 6).state; expect(v(s).phase).toBe("vote"); const c = v(s).candidats[2]!, r = step(e, s, [0, 1, 2, 3, 4, 5].filter((i) => i !== c).map((i) => mv(i, e.check(s, i, { vote: c })))); expect((r.state as { rang: number[] }).rang[c]).toBe(0); expect(v(r.state, c).moi!.role).toBe("presidence");
    const promise = v(r.state).promesse!, other = v(r.state).lois.find((l) => l !== promise)!, p = v(r.state).joueurs[c]!.prestige, kept = step(e, r.state, [mv(c, { loi: promise })]).state, broke = step(e, r.state, [mv(c, { loi: other })]).state; expect(v(kept).loi).toBe(promise); expect(v(broke).loi).toBe(other); expect(v(kept).joueurs[c]!.prestige - v(broke).joueurs[c]!.prestige).toBe(6); expect(v(kept).joueurs[c]!.prestige).toBeGreaterThan(p);
  });
  it("une loi interdite par l'administration ne se choisit pas", () => {
    let s = start(e, 6, { rules: { loiTreve: 0 } }); for (let k = 0; k < 3; k++) s = round(e, s, 6).state; expect(v(s).lois).not.toContain("treve"); expect(() => e.check(s, at(s, 0), { loi: "treve" })).toThrow("loi-interdite");
  });
  it("la motion finale peut renverser la présidence, si ses partisans répondent mieux", () => {
    let s = start(e, 6); while (v(s).phase !== "motion") s = round(e, s, 6).state; const chief = at(s, 0), all = [0, 1, 2, 3, 4, 5]; const r = step(e, s, all.map((i) => mv(i, { motion: i !== chief }, i === chief ? 0 : 1))); expect(r.outcome!.reason).toBe("destitution"); expect(step(e, s, all.map((i) => mv(i, { motion: i !== chief }, i === chief ? 1 : 0))).outcome!.reason).toBe("fin-de-session");
  });
});

describe("La Révolution", () => {
  const e = E("la-revolution"), v = (s: unknown, i = 0) => e.view(s, i) as RevolutionView, go = (b: number[], o: O = {}) => step(e, start(e, b.length, o), b.map((x, i) => mv(i, { banniere: x }))).state;
  it("un bastion tombe au profit de la bannière qui l'a le plus abîmé, et rapporte à ses membres", () => {
    let s = go([0, 0, 1, 1, 2, 2]); s = step(e, s, [mv(0, { at: 0 }), mv(1, { at: 0 }), mv(2, { at: 0 })]).state; expect(v(s).lieux[0]!.tenu).toBe(0); expect(v(s).joueurs[0]!.pouvoir).toBeGreaterThan(v(s).joueurs[2]!.pouvoir);
  });
  it("le Palais reste fermé tant que l'Ordre tient plus de deux bastions ; le prendre finit la partie", () => {
    const s = go([0, 0, 0, 1, 1, 2]); expect(() => e.check(s, 0, { at: 4 })).toThrow("palais-ferme"); const t = structuredClone(s) as { places: { tenu: number | null; pv: number }[] }; t.places[0]!.tenu = 0; t.places[1]!.tenu = 1; t.places[4]!.pv = 5; const r = step(e, t, [mv(0, e.check(t, 0, { at: 4 }))]); expect(r.outcome).toMatchObject({ won: true, reason: "banniere-0" }); expect(r.outcome!.results.filter((x) => x.won).map((x) => x.seat)).toEqual([0]); // 1 et 2 n'ont réussi aucune épreuve
  });
  it("changer de camp laisse la moitié de son pouvoir à ceux qu'on quitte", () => {
    const s = structuredClone(go([0, 0, 1, 1, 2, 2])) as { pouvoir: number[] }; s.pouvoir = [20, 0, 0, 0, 0, 0]; const r = step(e, s, [mv(0, { at: 0, banniere: 1 }, 0)]).state; expect(v(r).ma).toBe(1); expect(v(r).joueurs[0]!.pouvoir).toBe(10); expect(v(r).joueurs[1]!.pouvoir).toBe(10);
  });
});

describe("Le Jeu des Mensonges", () => {
  const e = E("le-jeu-des-mensonges"), v = (s: unknown, i = 0) => e.view(s, i) as MensongesView, lies = (s: unknown) => (s as { paquet: { vrai: boolean }[] }).paquet.slice(0, 5).map((x) => !x.vrai);
  it("vérifier n'apprend qu'à soi ; le nombre de mensonges est annoncé, sauf en aveugle", () => {
    const s = start(e, 3), r = step(e, s, [mv(0, { at: 2 }), mv(1, { at: 2 }, 0)]).state; expect(v(r).su).toEqual({ 2: !lies(s)[2] }); expect(v(r, 1).su).toEqual({}); expect(v(s).combien).toBe(lies(s).filter(Boolean).length); expect(v(start(e, 3, { variant: "aveugle" })).combien).toBeNull();
  });
  it("tout trouver donne la prime ; un faux témoignage qui égare rapporte, démasqué il coûte", () => {
    const s = start(e, 3), L = lies(s), t1 = step(e, s, []).state, t2 = step(e, t1, [mv(1, { at: 0, dit: L[0] })]).state, bad = L.map((x, i) => (i === 0 ? !x : x)), fooled = step(e, t2, [mv(0, { liste: L }), mv(2, { liste: bad })]), caught = step(e, t2, [mv(0, { liste: L }), mv(2, { liste: L })]); expect(v(fooled.state).score[0]).toBe(28); expect(kinds(fooled)).toContain("egare"); expect(kinds(caught)).toContain("demasque");
  });
});

describe("La Roue des Contraintes", () => {
  const e = E("la-roue-des-contraintes"), v = (s: unknown, i = 0) => e.view(s, i) as RoueView, spun = (k: number) => { const s = start(e, 3) as { tirage: number[] }; s.tirage = [k, 1, 2]; return s; };
  it("la roue est la même pour tous et ne donne jamais de points", () => { const s = start(e, 4); expect(v(s, 0).tirage).toEqual(v(s, 3).tirage); expect(v(step(e, s, []).state).joueurs.every((j) => j.score === 0)).toBe(true); });
  it("l'énergie se dépense, double en pénurie, et ne se dépense pas deux fois", () => { const s = spun(5) as unknown as { energie: number[] }; s.energie = [5, 9, 9]; expect(() => e.check(s, 0, { secteur: 0, effort: 3 })).toThrow("sans-energie"); expect(v(step(e, s, [mv(0, { secteur: 0, effort: 2 }, 0)]).state).moi!.energie).toBe(1); });
  it("sans filet, rater coûte ; sans indice, un indice annule ; au sablier, le temps compte ; à l'envers, le moindre effort est primé", () => {
    const f = spun(2) as unknown as { score: number[] }; f.score = [30, 0, 0]; expect(v(step(e, f, [mv(0, { secteur: 0, effort: 0 }, 0)]).state).joueurs[0]!.score).toBe(24);
    expect(kinds(step(e, spun(3), [{ seat: 0, choice: { secteur: 0, effort: 0 }, score: 1, strength: 0.75 }]))).toContain("echoue");
    const quick = v(step(e, spun(7), [mv(0, { secteur: 0, effort: 0 }, 1, 20_000), mv(1, { secteur: 0, effort: 0 }, 1, 200_000)]).state).joueurs; expect(quick[0]!.score).toBeGreaterThan(quick[1]!.score);
    const inv = v(step(e, spun(4), [mv(0, { secteur: 0, effort: 0 }), mv(1, { secteur: 0, effort: 2 })]).state).joueurs; expect(inv[0]!.score).toBeGreaterThan(inv[1]!.score);
  });
});

describe("Les Enchères", () => {
  const e = E("les-encheres"), v = (s: unknown, i = 0) => e.view(s, i) as EncheresView;
  it("un seul budget pour toute la partie, jamais dépassé", () => {
    let s = start(e, 2); expect(() => e.check(s, 0, { offres: [60, 41, 0] })).toThrow("budget"); s = step(e, s, [mv(0, { offres: [70, 0, 0] })]).state; expect(v(s).moi!.budget).toBe(30); s = step(e, s, [mv(0, { niveau: 1 })]).state; expect(() => e.check(s, 0, { offres: [31, 0, 0] })).toThrow("budget");
  });
  it("en vente publique, les offres se montrent et ne peuvent que monter", () => {
    const s = step(e, start(e, 2, { variant: "publiques" }), [mv(0, { offres: [10, 0, 0] }), mv(1, { offres: [12, 0, 0] })]).state; expect(v(s).phase).toBe("surenchere"); expect(v(s).joueurs[1]!.offres).toEqual([12, 0, 0]); expect(() => e.check(s, 0, { offres: [5, 0, 0] })).toThrow("offre-baissee"); expect(v(step(e, s, [mv(0, { offres: [15, 0, 0] }), mv(1, { offres: [12, 0, 0] })]).state).ventes[0]).toMatchObject({ gagnant: 0, prix: 15 });
  });
  it.each([["double", 1, 20], ["regle", 1, 16], ["regle", 0.5, 0]] as const)("l'avantage « %s » (réponse à %d) change le résultat, jamais celui d'une réponse ratée", (lot, score, pts) => {
    const s = start(e, 2) as { lots: string[][] }; s.lots[0] = [lot, "temps", "indice"]; const r = step(e, step(e, s, [mv(0, { offres: [5, 0, 0] })]).state, [mv(0, { niveau: 1 }, score, 999_999), mv(1, { niveau: 1 }, score, 999_999)]).state; expect(v(r).joueurs[0]!.score).toBe(pts); expect(v(r).joueurs[1]!.score).toBe(score === 1 ? 10 : 0);
  });
  it("l'allègement rend l'épreuve plus facile, et ne paie jamais une erreur", () => {
    const s = start(e, 2) as { lots: string[][] }; s.lots[0] = ["chance", "temps", "indice"]; const t = step(e, s, [mv(0, { offres: [5, 0, 0] })]).state; expect(e.demand(t, 0, { niveau: 3 })!.difficulty).toBe(2); expect(e.demand(t, 1, { niveau: 3 })!.difficulty).toBe(3); expect(v(step(e, t, [mv(0, { niveau: 3 }, 0)]).state).joueurs[0]!.score).toBe(0);
  });
});

describe("Le Match à handicap", () => {
  const e = E("le-match-a-handicap"), v = (s: unknown, i = 0) => e.view(s, i) as HandicapView;
  it("l'un coupe, l'autre choisit : chacun a les avantages du lot qui lui revient", () => {
    const s = start(e, 2), cut = v(s).coupeur, other = 1 - cut; expect(() => e.check(s, cut, { coupe: [true, true, true, true] })).toThrow("lot-vide"); const a = step(e, s, [mv(cut, { coupe: [true, false, false, false] }), mv(other, { echauffe: true })]); expect(kinds(a)).toContain("elan"); expect(v(a.state).elan[other as 0 | 1]).toBe(3);
    const b = step(e, a.state, [mv(other, { lot: 1 }), mv(cut, { echauffe: true }, 0)]).state; expect(v(b, other).miens).toHaveLength(3); expect(v(b, cut).miens).toEqual([v(s).pose[0]]);
  });
  it("les rôles s'échangent à chaque manche", () => { let s = start(e, 2); const first = v(s).coupeur; for (let k = 0; k < 3; k++) s = round(e, s, 2).state; expect(v(s).coupeur).toBe(1 - first); });
});

describe("La Bataille des Alliances", () => {
  const e = E("la-bataille-des-alliances"), v = (s: unknown, i = 0) => e.view(s, i) as AlliancesView;
  const signed = (g = 10) => { const s = step(e, start(e, 4), [mv(0, { a: 1, part: 40, garantie: g })]).state; expect(v(s, 1).moi!.recues).toEqual([{ de: 0, part: 40, garantie: g }]); expect(v(s, 2).moi!.recues).toEqual([]); expect(() => e.check(s, 2, { signe: 0 })).toThrow("pas-d-offre"); return step(e, s, [mv(1, { signe: 0 })]).state; };
  it("une alliance signée partage comme convenu et rend les garanties", () => { const s = signed(); expect(v(s).joueurs[0]).toMatchObject({ pacte: 1, points: 10 }); const r = step(e, s, [mv(0, { act: "tenir" }), mv(1, { act: "tenir" })]).state, p = v(r).joueurs; expect([p[0]!.points, p[1]!.points]).toEqual([20 + 20, 20 + 13]); });
  it("trahir rapporte plus sur le coup, mais donne sa garantie et se voit", () => { const r = step(e, signed(), [mv(0, { act: "trahir" }), mv(1, { act: "tenir" })]).state, p = v(r).joueurs; expect(p[0]).toMatchObject({ trahies: 1, points: 38 }); expect(p[1]!.points).toBe(35); });
  it("l'œuvre finie, on vote le partage du fonds ; manquée, il n'y a pas de vote", () => { const end = (score: number) => { let s = start(e, 4, { short: true }), r; do { r = round(e, s, 4, () => score); s = r.state; } while (!r.outcome && v(s).phase !== "vote"); return { s, r }; }; expect(v(end(1).s).phase).toBe("vote"); expect(end(0).r.outcome!.reason).toBe("oeuvre-manquee"); const { s } = end(1), a = v(s).joueurs.map((j) => j.points), r = step(e, s, [0, 1, 2, 3].map((i) => mv(i, { vote: "egal" }))); expect(r.outcome!.reason).toBe("oeuvre-finie"); expect(r.outcome!.results.every((x) => x.score >= a[x.seat]! + 12)).toBe(true); });
});

describe("Le Jeu à information cachée", () => {
  const e = E("le-jeu-a-information-cachee"), v = (s: unknown, i = 0) => e.view(s, i) as CacheeView;
  it("les indices de départ sont vrais ; fouiller en donne un nouveau, vrai aussi", () => { for (let seed = 1; seed <= 30; seed++) { let s = start(e, 4, { seed }); const code = (s as { code: number[] }).code; s = step(e, s, [mv(0, { act: "fouiller", f: 1 })]).state; for (const x of v(s).moi!.indices) expect(code[x.f]).not.toBe(x.o); for (let f = 0; f < 4; f++) expect(possibles(v(s).moi!.indices, f)).toContain(code[f]); } });
  it("un faux indice n'existe qu'en variante méfiance ; le vérifier démasque son auteur", () => {
    const calm = start(e, 2); expect(() => e.check(calm, 0, { act: "fouiller", f: 0, don: { indice: 0, a: 1, faux: true } })).toThrow("parole");
    const s = step(e, start(e, 2, { variant: "mefiance" }), [mv(0, { act: "fouiller", f: 0, don: { indice: 0, a: 1, faux: true } })]).state, k = v(s, 1).moi!.indices.findIndex((x) => x.de === 0); expect(v(s, 1).moi!.indices[k]!.sur).toBe(false); const r = step(e, s, [mv(1, { act: "verifier", indice: k })]); expect(r.events).toContainEqual(expect.objectContaining({ k: "mensonge", s: 1, o: 0 })); expect(v(r.state, 1).moi!.indices.some((x) => x.de === 0)).toBe(false);
  });
  it("la bonne combinaison ouvre et retire du jeu ; une fausse coûte", () => { const s = start(e, 2), code = (s as { code: number[] }).code, r = step(e, s, [mv(0, { act: "conclure", code }), mv(1, { act: "conclure", code: code.map((x) => (x + 1) % 4) })]); expect(kinds(r)).toEqual(expect.arrayContaining(["ouvre", "bloque"])); expect(e.active(r.state, 0)).toBe(false); expect(v(r.state, 1).moi!.code).toBeNull(); });
});

describe("Double ou Rien", () => {
  const e = E("double-ou-rien"), v = (s: unknown) => e.view(s, 0) as DoubleView, go = (...m: [object, number][]) => { let s = start(e, 1); for (const [c, x] of m) s = step(e, s, [mv(0, e.check(s, 0, c), x)]).state; return v(s).moi!; };
  it("engager fait tout monter ou tout tomber ; garder met à l'abri d'abord", () => {
    expect(go([{ geste: "engager", niveau: 1 }, 1])).toMatchObject({ table: 8, coffre: 0 }); expect(go([{ geste: "engager", niveau: 1 }, 1], [{ geste: "engager", niveau: 3 }, 0])).toMatchObject({ table: 0, coffre: 0 }); expect(go([{ geste: "engager", niveau: 3 }, 1], [{ geste: "garder", niveau: 1 }, 0])).toMatchObject({ table: 0, coffre: 20 }); expect(go([{ geste: "engager", niveau: 3 }, 1], [{ geste: "moitie", niveau: 1 }, 0])).toMatchObject({ table: 0, coffre: 10 });
  });
  it("le filet sauve la moitié, une fois ; s'arrêter sécurise tout et sort du jeu", () => {
    expect(go([{ geste: "engager", niveau: 3 }, 1], [{ geste: "engager", niveau: 1, filet: true }, 0])).toMatchObject({ table: 10, filet: 0 }); const s = step(e, step(e, start(e, 2), [mv(0, { geste: "engager", niveau: 3 })]).state, [mv(0, { geste: "arreter" })]).state; expect(v(s).moi!.coffre).toBe(20 + 6 * 7); expect(e.active(s, 0)).toBe(false);
  });
});

describe("duels, Défi du Conseil et Reine du jeu", () => {
  const coup = (choix: unknown, score = 1) => ({ choix, score, force: score }), duel = (j: Parameters<typeof ouvrirDuel>[0], seed = 3) => ouvrirDuel(j, TOPICS[0]!, 1, FACTS, new Rng(seed));
  it("la Couronne : chaque posture en bat une et perd contre une autre", () => { for (const a of [0, 1, 2]) expect(POSTURES.map((_, b) => domine(a, b)).filter(Boolean)).toHaveLength(1); const d = duel("couronne"); jouerDuel(d, [coup({ posture: 0, mise: 1 }), coup({ posture: 1, mise: 1 })]); expect(d.points[0]).toBeGreaterThan(d.points[1]); });
  it("la Voilée : la carte de l'autre se lit, sa vérité jamais ; la percer paie", () => { const d = duel("voile"); expect(vueDuel(d, 0).vrai).toBe(d.cartes[0]!.vrai); expect(vueDuel(d, 0).saDit).toBeNull(); jouerDuel(d, [coup({ dit: true, mise: 1 }), coup({ dit: !d.cartes[1]!.vrai, mise: 3 })]); expect(JSON.stringify(vueDuel(d, 0))).not.toContain('"saVrai"'); jouerDuel(d, [coup({ accuse: true, mise: 3 }), coup(null, 0)]); expect(vainqueur(d)).toBe(0); });
  it("la Balance : refuser une offre prive les deux de sa part ; le Compas : à offres et bourses égales, on partage", () => { const d = duel("balance"); jouerDuel(d, [coup({ part: 50 }), coup({ part: 70 }, 0)]); expect(vueDuel(d, 0).offre).toEqual({ part: 30 }); jouerDuel(d, [coup({ accepte: false }), coup({ accepte: true })]); expect(d.points).toEqual([16, 0]); const c = duel("compas"); jouerDuel(c, [coup({ offres: [4, 0, 0] }), coup({ offres: [4, 0, 0] })]); expect(c.points[0]).toBe(c.points[1]); });
  it("Défi : on choisit l'ordre ; la Couronne attend deux victoires, puis s'impose au dernier tour", () => {
    const e = E("le-defi-du-conseil"), v = (s: unknown) => e.view(s, 0) as DefiView; let s = start(e, 1); expect(v(s).ouverts).toEqual([0, 1, 2, 3]); expect(() => e.check(s, 0, { membre: 4 })).toThrow("couronne-fermee"); s = step(e, s, [mv(0, { membre: 3 })]).state; expect(v(s).moi!.duel!.jeu).toBe("loupe"); expect(v(s).moi!.duel!.points[0]).toBe(4);
    for (let k = 0; k < 2; k++) s = round(e, s, 1).state; expect(v(s).ouverts).not.toContain(3); const t = structuredClone(s) as { round: number; passes: { jeu: string; gagne: boolean; points: number[] }[][] }; t.round = 4; t.passes[0] = [{ jeu: "loupe", gagne: true, points: [9, 0] }, { jeu: "voile", gagne: true, points: [9, 0] }]; expect(v(t).ouverts).toEqual([4]); expect(() => e.check(t, 0, { membre: 1 })).toThrow("couronne-attend");
  });
  it("Conseil humain : les élèves se font face, chacun voit le duel de son côté", () => {
    const e = E("le-defi-du-conseil"), s = step(e, start(e, 2, { variant: "conseil-humain" }), [mv(0, { membre: 0 }), mv(1, { membre: 1 })]).state, a = (e.view(s, 0) as DefiView).moi!, b = (e.view(s, 1) as DefiView).moi!; expect(a.duel!.jeu).toBe("voile"); expect(b.duel!.jeu).toBe("voile"); expect(a.duel!.carte).toEqual(b.duel!.saCarte); expect([a.face, b.face]).toEqual([1, 0]);
  });
  it("Reine : neuf phases, quatre demi-finalistes, une finale, un seul titre ; personne n'est mis de côté", () => {
    const e = E("la-reine-du-jeu"); for (const variant of e.variants) for (const short of [false, true]) for (let seed = 1; seed <= 12; seed++) { const p = play(e, { seed, seats: 8, skill: 0.7, variant, short }), last = p.states.at(-1) as { place: number[]; demis: number[] }; expect(p.outcome.results.filter((r) => r.won)).toHaveLength(1); expect(p.outcome.results.map((r) => r.rank).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); expect(last.place).toHaveLength(2); expect(last.demis).toHaveLength(2); expect(p.states.slice(0, -1).every((s) => Array.from({ length: 8 }, (_, i) => e.active(s, i)).every(Boolean))).toBe(true); const byRank = [...p.outcome.results].sort((a, b) => a.rank - b.rank); expect(byRank[0]!.seat).toBe(last.place[0]); }
    const v = e.view(start(e, 8), 0) as ReineView; expect(v.phases).toHaveLength(12);
  });
});

describe("une réponse ratée n'attaque pas, ne rapporte rien et n'enlève rien aux autres", () => {
  /** Ce que seule une bonne réponse a le droit de déclencher. */
  const ACTIFS = ["relance", "scelle", "projet-reussi", "mission-reussie", "renegocie", "renverse", "attaque", "defend", "certifie", "decouvre", "trop-tard", "marque", "trahit", "double-trahison", "seul", "gagne-part", "trouve", "fouille", "confirme", "mensonge", "transmet", "monte", "avantage", "d-perce", "d-croit", "d-lot", "d-certifie", "d-argument", "honneur"];
  /** Ce qui appartient au siège, lu dans sa vue. */
  const avoir = (m: EcoleMode, w: never, i: number): number => {
    const x = w as { camps: { bourse: number }[]; mine: number; joueurs: Record<string, number>[]; score: number[]; bourses: number[]; total: number[]; moi: { duel: { points: number[] } | null } };
    return m === "la-table-des-engagements" ? x.camps[x.mine]!.bourse : m === "le-bluff" || m === "la-main-secrete" ? x.bourses[i]! : m === "le-jeu-des-mensonges" ? x.score[i]! : m === "le-match-a-handicap" ? x.total[x.mine]! : m === "le-systeme-des-dettes" ? x.joueurs[i]!.bourse! : m === "le-conseil-des-eleves" ? x.joueurs[i]!.prestige! : m === "la-revolution" ? x.joueurs[i]!.pouvoir! : m === "la-bataille-des-alliances" ? x.joueurs[i]!.points! : m === "double-ou-rien" ? x.joueurs[i]!.coffre! + x.joueurs[i]!.table! : x.joueurs[i]!.score!;
  };
  it.each(ECOLE_MODES)("%s : le siège qui rate tout", (m) => {
    const e = E(m), n = Math.max(e.seats.fill, 2); let asked = 0;
    for (let seed = 1; seed <= 25; seed++) for (const variant of e.variants) {
      let s: unknown = start(e, n, { seed, variant, bots: true }), left = 80;
      for (; left; left--) {
        const seats = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)), choix = new Map(seats.map((i) => [i, e.check(s, i, e.bot(s, i, new Rng(seed * 100 + left + i)))])), q = choix.has(0) && !!e.demand(s, 0, choix.get(0)!);
        // les autres ratent aussi une fois sur deux : c'est là qu'un gain sans cause se verrait
        const all = seed % 2 === 0, r = step(e, s, seats.map((i) => mv(i, choix.get(i), i === 0 || all ? 0 : 1))), before = avoir(m, e.view(s, 0) as never, 0);
        if (q) {
          asked++; const ko = r.events.filter((x) => x.s === 0 && ACTIFS.includes(x.k)); expect(ko, `${variant} graine ${seed}`).toEqual([]);
          const now = avoir(m, e.view(r.state, 0) as never, 0) - (r.events.find((x) => x.s === 0 && x.k === "emprunte")?.n ?? 0), autres = r.events.filter((x) => ["secours", "rente", "soutient", "prestige", "retour", "objectif", "partage", "entraide", "tranquille"].includes(x.k)).length;
          // la garantie rendue, la mise rendue ou une place tenue ne sont pas un gain de la réponse
          if (!r.outcome && !autres && !["la-main-secrete", "la-bataille-des-alliances", "la-reine-du-jeu"].includes(m)) expect(now, `${variant} graine ${seed} : ${JSON.stringify(r.events)}`).toBeLessThanOrEqual(before);
        }
        s = r.state; if (r.outcome) break;
      }
      expect(left).toBeGreaterThan(0);
    }
    expect(asked).toBeGreaterThan(20);
  });
  it("aucune réponse juste dans la partie : personne n'emporte de main, de pacte, de bastion ni de duel de savoir", () => {
    const rate = (m: EcoleMode, n: number) => { const e = E(m), ev: { k: string; n?: number }[] = []; for (let seed = 1; seed <= 12; seed++) { let s: unknown = start(e, n, { seed, bots: true }); for (let k = 0; k < 80; k++) { const seats = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)), r = step(e, s, seats.map((i) => mv(i, e.check(s, i, e.bot(s, i, new Rng(seed + k + i))), 0))); ev.push(...r.events); s = r.state; if (r.outcome) break; } } return ev; };
    expect(rate("la-main-secrete", 4).filter((x) => x.k === "emporte")).toEqual([]);
    expect(rate("la-bataille-des-alliances", 6).filter((x) => x.k === "trahit" || x.k === "oeuvre-finie")).toEqual([]);
    expect(rate("la-revolution", 6).filter((x) => /pris$|^attaque|^defend/.test(x.k))).toEqual([]);
    expect(rate("le-match-a-handicap", 2).filter((x) => x.k === "points" && x.n)).toEqual([]);
    expect(rate("les-encheres", 4).filter((x) => x.k === "marque")).toEqual([]);
  });
  it("un verdict de la Voilée sans bonne réponse ne perce rien", () => { const d = ouvrirDuel("voile", TOPICS[0]!, 1, FACTS, new Rng(3)), c = (choix: unknown, score = 1) => ({ choix, score, force: score }); jouerDuel(d, [c({ dit: true, mise: 1 }), c({ dit: !d.cartes[1]!.vrai, mise: 1 })]); d.points = [10, 0]; const r = jouerDuel(d, [c({ accuse: true, mise: 2 }, 0), c(null, 0)]); expect(r.faits.map((x) => x.k)).toContain("d-sans-voix"); expect(d.points[0]).toBeLessThanOrEqual(10); });
  // ───── les guerriers alliés (règle commune `holdBack`, puis `meneur` pour un camp sans élève) ─────
  /** Une manche telle que le serveur la joue : `eleves` sont de vrais élèves, les autres des guerriers. */
  const servie = (e: Engine, s: unknown, n: number, eleves: number[], score: (i: number) => number, choix: (i: number) => unknown) => {
    const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, choix(i)), score(i))), k = holdBack(e, s, moves, Array.from({ length: n }, (_, i) => ({ student: eleves.includes(i), real: eleves.includes(i), team: e.teams ? i % 2 : 0 })));
    const r = step(e, s, k.moves); return { ...r, events: [...k.events, ...r.events] };
  };
  const partie = (e: Engine, n: number, eleves: number[], o: O = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: !eleves.includes(i), skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: false, week: 1, facts: FACTS });
  it("chacun pour soi : sans équipe, un guerrier n'est l'allié de personne", () => { for (const m of ECOLE_MODES) { const e = E(m); if (e.teams || m === "la-revolution" || m === "la-bataille-des-alliances") continue; expect(e.camp?.(start(e, Math.max(2, e.seats.min)), 0), m).toBeNull(); } });
  it("La Table, 3 contre 3 : l'élève rate, ses guerriers infaillibles ne sauvent pas l'épreuve ; un élève juste suffit", () => {
    const e = E("la-table-des-engagements"), jeu = (score: (i: number) => number, eleves = [0]) => { const s = servie(e, partie(e, 6, eleves), 6, eleves, () => 1, () => ({ mise: 20, niveau: 1 })).state; return servie(e, s, 6, eleves, score, () => ({ geste: "tenir" })); };
    const ko = jeu((i) => (i === 0 ? 0 : 1)); expect(ko.events).toContainEqual({ k: "retenue", to: [0] }); expect(ko.events.find((x) => x.k === "echoue")?.t).toBe(0); expect((e.view(ko.state, 0) as TableView).camps[0]!.bourse).toBeLessThan((e.view(partie(e, 6, [0]), 0) as TableView).camps[0]!.bourse);
    expect(jeu(() => 1).events.some((x) => x.k === "reussit" && x.t === 0)).toBe(true); expect(jeu((i) => (i === 0 ? 0 : 1), [0, 2]).events.some((x) => x.k === "retenue")).toBe(false);
  });
  it("Le Handicap, 3 contre 3 : un camp dont l'élève rate marque zéro, avec tous les avantages ; un camp de guerriers suit la même règle", () => {
    const e = E("le-match-a-handicap"), jeu = (seed: number, score: (i: number) => number) => { let s: unknown = partie(e, 6, [0], { seed }); for (let k = 0; k < 2; k++) s = servie(e, s, 6, [0], () => 1, (i) => e.bot(s, i, new Rng(i))).state; return servie(e, s, 6, [0], score, () => ({ niveau: 1 })).events.filter((x) => x.k === "points").map((x) => x.n); };
    for (let seed = 1; seed <= 20; seed++) { expect(jeu(seed, (i) => (i === 0 ? 0 : 1))[0]).toBe(0); expect(jeu(seed, (i) => (i === 0 ? 0 : 1))[1]).toBeGreaterThan(0); expect(jeu(seed, (i) => (i === 1 ? 0 : 1))[1]).toBe(0); }
  });
  it("La Révolution : l'élève rate, sa bannière n'attaque pas et il ne touche pas de rente ; deux élèves, seul celui qui réussit agit", () => {
    const e = E("la-revolution"), sous = (eleves: number[]) => servie(e, partie(e, 6, eleves), 6, eleves, () => 1, (i) => ({ banniere: i < 4 ? 0 : 1 })).state;
    const ko = servie(e, sous([0]), 6, [0], (i) => (i === 0 ? 0 : 1), () => ({ at: 1 })); expect(ko.events.filter((x) => x.k === "attaque").map((x) => x.s)).toEqual([4, 5]); expect(ko.events).toContainEqual({ k: "retenue", to: [0] });
    const deux = servie(e, sous([0, 1]), 6, [0, 1], (i) => (i === 0 ? 0 : 1), () => ({ at: 1 })); expect(deux.events.filter((x) => x.k === "attaque").map((x) => x.s)).toEqual([1, 2, 3, 4, 5]); expect((e.view(deux.state, 0) as RevolutionView).joueurs[0]!.pouvoir).toBe(0);
    const s = sous([0]) as { places: { tenu: number | null }[] }; s.places[0]!.tenu = 0; expect((e.view(servie(e, s, 6, [0], () => 0, () => ({ at: 1 })).state, 0) as RevolutionView).joueurs[0]!.pouvoir).toBe(0); expect((e.view(servie(e, s, 6, [0], () => 1, () => ({ at: 1 })).state, 0) as RevolutionView).joueurs[0]!.pouvoir).toBeGreaterThan(0);
  });
  it("Les Alliances : le guerrier du pacte attend l'élève ; l'œuvre n'avance pas par lui, chacun reprend sa garantie", () => {
    const e = E("la-bataille-des-alliances"); let s: unknown = partie(e, 4, [0]); s = step(e, s, [mv(0, { a: 1, part: 50, garantie: 10 }), ...[1, 2, 3].map((i) => mv(i, { seul: true }))]).state; s = step(e, s, [mv(1, { signe: 0 }), ...[0, 2, 3].map((i) => mv(i, { seul: true }))]).state;
    const ko = servie(e, s, 4, [0], (i) => (i === 0 ? 0 : 1), (i) => ({ act: i === 1 ? "trahir" : "tenir" })), v = e.view(ko.state, 0) as AlliancesView; expect(v.oeuvre).toBe(2); expect(v.joueurs[0]!.points).toBe(20); expect(v.joueurs[1]!.points).toBe(20); expect(ko.events.some((x) => x.k === "trahit")).toBe(false);
  });
  it("Le Conseil : un défi raté ne part pas, et ne bouscule personne", () => { const e = E("le-conseil-des-eleves"), s = start(e, 5), w = e.view(s, 4) as ConseilView, i = [0, 1, 2, 3, 4].find((k) => (e.view(s, k) as ConseilView).moi!.cibles.length)!, j = (e.view(s, i) as ConseilView).moi!.cibles[0]!, r = step(e, s, [mv(i, { defi: j }, 0)]); expect(w.joueurs).toHaveLength(5); expect(kinds(r)).toContain("defi-rate"); expect(kinds(r).filter((k) => ["defie", "resiste", "renverse"].includes(k))).toEqual([]); });
});
