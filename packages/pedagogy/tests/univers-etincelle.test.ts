import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, type EnergieView, type Engine, type ExpeditionView, type InventionsView, type LaboratoireView, type Move, type RenaissanceView, type RessourcesView } from "../src/univers";
import { EXPERIENCES, type LaboratoireState } from "../src/univers/age-de-l-etincelle/laboratoire";
import { HEXES, beside, type RessourcesState } from "../src/univers/age-de-l-etincelle/ressources";
import type { RenaissanceState } from "../src/univers/age-de-l-etincelle/renaissance";
import type { ExpeditionState } from "../src/univers/age-de-l-etincelle/expedition";
import type { EnergieState } from "../src/univers/age-de-l-etincelle/energie";
import { beats, type InventionsState } from "../src/univers/age-de-l-etincelle/inventions";
import { TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("age-de-l-etincelle", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object } = {}) =>
  e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 }) as S;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const step = <S>(e: Engine, s: S, moves: Move<unknown>[]) => e.resolve(s, moves, new Rng(9)) as { state: S; events: ReturnType<Engine["resolve"]>["events"]; outcome: ReturnType<Engine["resolve"]>["outcome"] };
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);

describe("La Renaissance", () => {
  const e = E("la-renaissance"), v = (s: unknown) => e.view(s, 0) as RenaissanceView;
  it("part de rien ; on ne bâtit qu'avec les matériaux de l'ouvrage", () => {
    const s = start<RenaissanceState>(e, 4); expect(v(s).stock).toEqual([0, 0, 0]); expect(v(s).works.some((w) => w.done)).toBe(false);
    expect(() => e.check(s, 0, { batir: true })).toThrow("manque-materiaux");
    s.stock = [9, 9, 9]; expect(e.check(s, 0, { batir: true })).toEqual({ batir: true });
  });
  it("un ouvrage fini prend ses matériaux et donne sa force au village", () => {
    const s = start<RenaissanceState>(e, 4); s.works[0]!.done = s.works[1]!.done = true; s.stock = [9, 9, 9]; const w = s.works[2]!, h = v(s).harvest;
    const r = step(e, s, [0, 1, 2, 3].map((i) => mv(i, { batir: true })));
    expect(r.events).toContainEqual({ k: "ouvrage", t: 2 }); expect(r.state.stock).toEqual([9, 9, 9].map((x, i) => x - w.cost[i]!)); expect(v(r.state).harvest).toBe(h + 1);
  });
  it("la nuit coûte plus de braise tant qu'il n'y a pas d'abri", () => {
    const s = start<RenaissanceState>(e, 4); s.round = 3; const open = v(s).loss; s.works[1]!.done = true; expect(v(s).loss).toBeLessThan(open);
  });
  it("la braise éteinte perd ; le phare fini gagne", () => {
    const s = start<RenaissanceState>(e, 4); s.flame = 0.5; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "braise-eteinte" });
    const t = start<RenaissanceState>(e, 4); t.works.forEach((w, i) => { w.done = i < 4; }); t.stock = [20, 20, 20];
    expect(step(e, t, [0, 1, 2, 3].map((i) => mv(i, { batir: true }))).outcome).toMatchObject({ won: true, reason: "phare-allume" });
  });
});

describe("Le Laboratoire", () => {
  const e = E("le-laboratoire"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as LaboratoireView;
  const card = (s: LaboratoireState, key: string) => v(s).cards.findIndex((c) => c.key === key);
  it("chaque expérience a un ordre possible, et l'ordre ne part pas vers l'écran", () => {
    for (const x of EXPERIENCES) { const done: string[] = []; while (done.length < x.steps.length) { const n = x.steps.find(([k, a]) => !done.includes(k) && a.every((b) => done.includes(b))); expect(n, x.code).toBeTruthy(); done.push(n![0]); } }
    const s = start<LaboratoireState>(e, 2, { variant: "carnet-brule" }); expect(v(s).mine!.known).toEqual([]); expect(JSON.stringify(v(s))).not.toMatch(/after|exp"?:\d/);
    // les cartes sont mélangées : sur vingt parties, l'ordre d'affichage n'est pas celui de la fiche
    expect(Array.from({ length: 20 }, (_, i) => start<LaboratoireState>(e, 1, { seed: i + 1 }).cards.join()).filter((c) => c === "0,1,2,3,4,5").length).toBeLessThan(3);
  });
  it("bonne réponse et bon moment : le geste est fait ; trop tôt : une fiole casse et on apprend pourquoi", () => {
    const s = start<LaboratoireState>(e, 2), x = EXPERIENCES[s.exp]!, first = card(s, x.steps.find(([, a]) => !a.length)![0]), late = card(s, x.steps[5]![0]);
    const ok = step(e, s, [mv(0, { pose: first })]); expect(v(ok.state).mine!.placed).toEqual([first]); expect(() => e.check(ok.state, 0, { pose: first })).toThrow("geste-fait");
    const bad = step(e, s, [mv(0, { pose: late })]); expect(v(bad.state).mine).toMatchObject({ placed: [], flasks: 2 }); expect(v(bad.state).mine!.known.some(([, b]) => b === late)).toBe(true);
    expect(bad.events.find((y) => y.k === "relation")!.to).toEqual([0]); expect(v(bad.state, 1).mine!.flasks).toBe(3);
    expect(v(step(e, s, [mv(0, { pose: first }, 0)]).state).mine!.placed).toEqual([]);
  });
  it("sans fiole, le montage recule de deux gestes ; le carnet donne une relation vraie", () => {
    const s = start<LaboratoireState>(e, 1), x = EXPERIENCES[s.exp]!, late = card(s, x.steps[5]![0]); s.benches[0]!.placed = [0, 1, 2, 3, 4, 5].filter((c) => c !== late && c !== card(s, x.steps[4]![0])).slice(0, 3); s.benches[0]!.flasks = 1;
    const r = step(e, s, [mv(0, { pose: late })]); expect(kinds(r.events)).toContain("recule"); expect(v(r.state).mine!.placed).toHaveLength(1);
    const t = start<LaboratoireState>(e, 1, { variant: "carnet-brule" }), l = step(e, t, [mv(0, { lire: true })]), [a, b] = v(l.state).mine!.known[0]!, keys = v(t).cards.map((c) => c.key);
    expect(EXPERIENCES[t.exp]!.steps.find(([k]) => k === keys[b])![1]).toContain(keys[a]);
  });
  it("six gestes : expérience réussie, et l'on ne joue plus", () => {
    let s = start<LaboratoireState>(e, 2); for (const [k] of EXPERIENCES[s.exp]!.steps) s = step(e, s, [mv(0, { pose: card(s, k) })]).state;
    expect(v(s).mine!.done).toBe(true); expect(e.active(s, 0)).toBe(false); expect(e.active(s, 1)).toBe(true);
  });
});

describe("La Course aux ressources", () => {
  const e = E("la-course-aux-ressources"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as RessourcesView;
  it("dix-neuf terrains, deux à quatre villages, chacun avec deux matières à sa porte", () => {
    expect(HEXES).toHaveLength(19); expect(beside(HEXES.findIndex(([q, r]) => !q && !r))).toHaveLength(6);
    for (const [n, want] of [[1, 2], [3, 3], [4, 4], [30, 4]] as const) for (let seed = 1; seed < 20; seed++) { const s = start<RessourcesState>(e, n, { seed }); expect(v(s).villages).toHaveLength(want); for (let i = 0; i < Math.min(n, want); i++) { const w = v(s, i); expect(new Set(w.reach.map((x) => w.hexes[x]!.kind)).size).toBeGreaterThanOrEqual(2); } }
  });
  it("on creuse à côté de chez soi ; creuser plante un fanion et ouvre les terrains voisins", () => {
    const s = start<RessourcesState>(e, 3), at = v(s).reach[0]!, far = HEXES.map((_, i) => i).find((i) => !v(s).reach.includes(i) && s.hexes[i]!.qty)!;
    expect(() => e.check(s, 0, { at: far })).toThrow("trop-loin-a-pied");
    const r = step(e, s, [mv(0, { at })]); expect(r.state.hexes[at]).toMatchObject({ qty: s.hexes[at]!.qty - 4, flags: [0] }); expect(v(r.state).reach.length).toBeGreaterThan(v(s).reach.length);
    expect(step(e, s, [mv(0, { at }, 0)]).state.hexes[at]!.qty).toBe(s.hexes[at]!.qty);
  });
  it("un gisement partagé ne donne jamais plus que ce qu'il a ; chez un voisin, il touche sa part", () => {
    const s = start<RessourcesState>(e, 2); s.hexes[9]!.qty = 5; s.hexes[9]!.flags = [1]; s.hexes[beside(9)[0]!]!.flags.push(0);
    const r = step(e, s, [mv(0, { at: 9 }), mv(1, { at: 9 })]), k = s.hexes[9]!.kind; expect(r.state.hexes[9]!.qty).toBe(0);
    expect(r.state.villages[0]!.stock[k]! + r.state.villages[1]!.stock[k]!).toBe(5 + 1); expect(kinds(r.events)).toEqual(expect.arrayContaining(["part", "epuise"]));
  });
  it("un village nombreux ne creuse pas plus vite ; le troc complète un lot ; les lots pèsent", () => {
    const s = start<RessourcesState>(e, 5), at = v(s).reach[0]!, both = step(e, s, [mv(0, { at }), mv(4, { at })]), solo = step(e, s, [mv(0, { at })]);
    expect(s.hexes[at]!.qty - both.state.hexes[at]!.qty).toBe(4); expect(s.hexes[at]!.qty - solo.state.hexes[at]!.qty).toBe(2);
    s.villages[0]!.stock = [4, 1, 1, 0, 0]; expect(v(s).troc).toContain(3); const t = step(e, s, [mv(0, { troc: 3 })]); expect(t.state.villages[0]!.stock).toEqual([2, 1, 1, 1, 0]); expect(v(t.state).villages[0]!.score).toBe(5 + 8);
  });
});

describe("La Grande Expédition", () => {
  const e = E("la-grande-expedition"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as ExpeditionView;
  const packed = (sac: number[], n = 2) => step(e, start<ExpeditionState>(e, n, { short: true }), [mv(0, { sac })]).state;
  it("le sac se remplit exactement, sans question ; sans choix, on part avec un sac ordinaire", () => {
    const s = start<ExpeditionState>(e, 2, { short: true }); expect(v(s).packing).toBe(true); expect(() => e.check(s, 0, { sac: [9, 9, 9, 9] })).toThrow("sac-incomplet"); expect(() => e.check(s, 0, { sac: [-1, 11, 0, 0] })).toThrow();
    expect(e.demand(s, 0, { sac: [10, 0, 0, 0] })).toBeNull(); const r = packed([7, 1, 1, 1]); expect(v(r).mine!.bag).toEqual([7, 1, 1, 1]); expect(v(r, 1).mine!.bag.reduce((a, b) => a + b)).toBe(10);
  });
  it("le bon objet double la trouvaille ; sans lui, un vivre de plus ; une erreur n'enlève rien", () => {
    const s = packed([7, 1, 1, 1]); s.map[0]![0]!.kind = 2; const worth = s.map[0]![0]!.worth, go = step(e, s, [mv(0, { vers: 0 })]).state;
    expect(go.walkers[0]).toMatchObject({ at: 0, row: 0, points: worth * 2, bag: [6, 0, 1, 1] }); s.walkers[0]!.bag[1] = 0; expect(step(e, s, [mv(0, { vers: 0 })]).state.walkers[0]).toMatchObject({ points: worth, bag: [5, 0, 1, 1] });
    expect(step(e, s, [mv(0, { vers: 0 }, 0)]).state.walkers[0]).toMatchObject({ at: -1, points: 0, bag: [7, 0, 1, 1] });
  });
  it("le premier arrivé marque tout, le suivant la moitié ; on ne saute pas deux rangées", () => {
    const s = packed([10, 0, 0, 0]); s.map[0]![0]!.kind = 0; const a = step(e, s, [mv(0, { vers: 0 })]).state, b = step(e, a, [mv(1, { vers: 0 })]).state;
    expect(b.walkers[1]!.points).toBe(Math.ceil(a.walkers[0]!.points / 2)); expect(v(a).map[0]![0]!.first).toBe(0); expect(() => e.check(a, 0, { vers: 2 })).toThrow("trop-loin-a-pied");
  });
  it("sans vivre on rentre ; la région atteinte gagne ; dans la brume on ne voit que l'étape suivante", () => {
    const s = packed([10, 0, 0, 0]); s.walkers[0]!.bag[0] = 0; expect(step(e, s, []).state.walkers[0]!.state).toBe("route"); expect(step(e, s, [mv(0, { vers: 0 }, 0)]).state.walkers[0]!.state).toBe("route"); expect(step(e, s, [mv(0, { vers: 0 })]).state.walkers[0]!.state).toBe("rentre");
    const t = packed([10, 0, 0, 0]); t.walkers[0]!.at = t.steps - 1; const r = step(e, t, [mv(0, { vers: 0 })]); expect(r.state.walkers[0]!.state).toBe("arrive"); t.walkers[1]!.state = "rentre"; expect(step(e, t, [mv(0, { vers: 0 })]).outcome).toMatchObject({ won: true, reason: "region-decouverte" });
    const fog = start<ExpeditionState>(e, 1, { variant: "brume" }); expect(v(fog).map[0]!.every((x) => x.kind !== null)).toBe(true); expect(v(fog).map[1]!.every((x) => x.kind === null && x.subject === "" && x.worth === null)).toBe(true);
  });
});

describe("La Crise énergétique", () => {
  const e = E("la-crise-energetique"), v = (s: unknown) => e.view(s, 0) as EnergieView;
  it("la météo décide de ce que donnent le moulin et les miroirs ; celle d'après est annoncée", () => {
    const s = start<EnergieState>(e, 4); s.sky[0] = 0; const sun = v(s).sources.map((x) => x.out); s.sky[0] = 1; const wind = v(s).sources.map((x) => x.out);
    expect(sun[1]!).toBeGreaterThan(sun[0]!); expect(wind[0]!).toBeGreaterThan(wind[1]!); expect(v(s).next).toBe(s.sky[1]);
  });
  it("ce qui manque éteint les quartiers, l'hôpital en dernier, et le moral baisse", () => {
    const s = start<EnergieState>(e, 4); s.stored = 2.2; const r = step(e, s, []); expect(v(r.state).quarters.map((q) => q.lit)).toEqual([false, false, false, false, true, true]); expect(r.state.moral).toBe(s.moral - 1 - 1 - 1 - 2);
  });
  it("le charbon enfume et se ferme au plafond ; le barrage vide son lac ; le surplus va aux jarres", () => {
    const s = start<EnergieState>(e, 4); s.smoke = 3; const r = step(e, s, [0, 1, 2, 3].map((i) => mv(i, { source: 3 }))); expect(r.state.smoke).toBe(4); expect(kinds(r.events)).toContain("etouffe"); expect(() => e.check(r.state, 0, { source: 3 })).toThrow("trop-de-fumee"); expect(r.state.stored).toBeGreaterThan(s.stored);
    const t = start<EnergieState>(e, 4); t.lake = 4; t.sky[0] = 0; const b = step(e, t, [mv(0, { source: 2 }), mv(1, { source: 2 })]); expect(b.state.lake).toBe(0); expect(() => e.check(b.state, 0, { source: 2 })).toThrow("lac-vide");
  });
  it("économiser réduit la demande d'un quartier ; sans moral la ville s'éteint", () => {
    const s = start<EnergieState>(e, 4); s.stored = 2.5; expect(step(e, s, [mv(0, { eco: 3 })]).state.quarters[3]!.lit).toBe(true); expect(step(e, s, []).state.quarters[3]!.lit).toBe(false);
    s.stored = 0; s.moral = 2; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "ville-dans-le-noir" }); s.moral = 12; s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: true, reason: "ville-eclairee" });
  });
});

describe("La Guerre des inventions", () => {
  const e = E("la-guerre-des-inventions"), v = (s: unknown) => e.view(s, 0) as InventionsView;
  const duel = (l: number[][] = [[0, 0, 0], [0, 0, 0]]) => { const s = start<InventionsState>(e, 4); s.round = 3; s.machines.forEach((m, t) => { m.levels = [...l[t]!]; }); return s; };
  it("deux ateliers, un duel ; on ne lance pas à l'atelier", () => {
    const s = start<InventionsState>(e, 4); expect(v(s).duel).toBe(false); expect(() => e.check(s, 0, { lancer: 1 })).toThrow(); expect(() => e.check(duel(), 0, { monter: 1 })).toThrow(); expect(v(duel()).duel).toBe(true);
    const r = step(e, s, [mv(0, { monter: 1 }), mv(2, { monter: 1 })]); expect(r.state.machines[0]!.levels[1]).toBeCloseTo(1.4); expect(r.state.machines[1]!.levels).toEqual([0, 0, 0]);
  });
  it("levier, engrenage, vapeur : chacun en bat un et craint l'autre", () => {
    for (const k of [0, 1, 2]) expect([0, 1, 2].filter((x) => beats(k, x))).toHaveLength(1);
    const r = step(e, duel(), [mv(0, { lancer: 0 }), mv(2, { lancer: 0 }), mv(1, { lancer: 1 }), mv(3, { lancer: 1 })]); expect(kinds(r.events)).toContain("domine"); expect(r.state.machines[0]!.hull).toBeGreaterThan(r.state.machines[1]!.hull);
  });
  it("le niveau renforce, le mécanisme lancé s'use, le blindage amortit", () => {
    const s = duel([[2, 0, 0], [0, 0, 0]]), a = step(e, s, [mv(0, { lancer: 0 }), mv(2, { lancer: 0 })]), b = step(e, s, [mv(0, { lancer: 0 }), mv(2, { lancer: 0 }), mv(1, { parer: true }), mv(3, { parer: true })]);
    expect(100 - a.state.machines[1]!.hull).toBe(38); expect(a.state.machines[0]!.levels[0]).toBe(1); expect(b.state.machines[1]!.hull).toBeGreaterThan(a.state.machines[1]!.hull);
  });
  it("coque à zéro : fini ; coques égales : la mieux montée ; tout égal : égalité", () => {
    const s = duel(); s.machines[1]!.hull = 1; expect(step(e, s, [mv(0, { lancer: 0 })]).outcome).toMatchObject({ won: true, reason: "machine-brisee" });
    const t = duel([[1, 0, 0], [0, 0, 0]]); t.round = t.rounds; expect(step(e, t, []).outcome).toMatchObject({ won: true, reason: "mieux-montee" }); const q = duel(); q.round = q.rounds; expect(step(e, q, []).outcome).toMatchObject({ won: false, reason: "egalite" });
  });
});
