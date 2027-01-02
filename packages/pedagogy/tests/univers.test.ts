import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { ENGINES, MISSIONS, RuleError, SHAPES, UNIVERSES, drawTopics, engineOf, holdBack, type CampsView, type CibleView, type ClassesView, type DefensesView, type Engine, type InfiltrationView, type MissionView, type Move } from "../src/univers";
import { route, type InfiltrationState } from "../src/univers/infiltration";
import { nextTo, steps } from "../src/univers/mission";
import { FACTS, TOPICS, avecPaquet, enonces, matiere, play } from "./univers-sim";

const E = (m: string) => engineOf("classe-furtive", m)!;
const seats = (n: number, teams = false) => Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0, team: teams ? i % 2 : 0 }));
const start = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object } = {}) =>
  e.setup({ seed: o.seed ?? 5, seats: seats(n, e.teams === 2), ...matiere(e, { seed: o.seed ?? 5, seats: n, short: o.short, rules: o.rules }), rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, facts: FACTS, ...avecPaquet(e, { seed: o.seed ?? 5, seats: n, difficulty: 2, short: o.short, rules: o.rules }), ...(e.enonces ? { enonces: enonces(99) } : {}) });
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const step = (e: Engine, s: unknown, moves: Move<unknown>[]) => e.resolve(s, moves, new Rng(9));
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);

describe("catalogue", () => {
  it("15 univers, 225 modes, codes uniques, chaque moteur rattaché à une fiche", () => {
    expect(UNIVERSES).toHaveLength(15);
    expect(UNIVERSES.map((u) => u.modes.length)).toEqual([15, 18, 12, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15]);
    for (const u of UNIVERSES) expect(new Set(u.modes.map((m) => m.code)).size).toBe(u.modes.length);
    const all = new Set(UNIVERSES.flatMap((u) => u.modes.map((m) => `${u.code}/${m.code}`)));
    for (const k of Object.keys(ENGINES)) expect(all.has(k), k).toBe(true);
  });
  it("aucun terme propre à une œuvre", () => {
    expect(JSON.stringify(UNIVERSES)).not.toMatch(/ch[uū]nin|genjutsu|shibuya|sukuna|black flash|shokugeki|egoist|wild card|naruto|kaisen|kakegurui|hyakkaou|momobami/i);
  });
  it("les sujets tirés alternent les matières", () => {
    for (let i = 1; i < 60; i++) { const t = drawTopics(TOPICS, 5, new Rng(i)); expect(t).toHaveLength(5); expect(new Set(t.map((x) => x.subject)).size).toBe(5); }
    expect(drawTopics(TOPICS.slice(0, 1), 9, new Rng(1))).toHaveLength(9);
    expect(() => drawTopics([], 3, new Rng(1))).toThrow(RuleError);
  });
});

describe.each(Object.entries(ENGINES))("%s", (_key, e) => {
  it("se termine toujours, seul et au complet, dans chaque variante ; même graine, même partie", () => {
    for (const variant of e.variants) for (const n of [e.seats.min, e.seats.fill, Math.min(9, e.seats.max)]) for (let seed = 1; seed <= 25; seed++) {
      const a = play(e, { seed, seats: Math.max(n, e.teams ? 2 : 1), skill: 0.7, variant, short: seed % 2 === 0 });
      expect(a.outcome.results.map((r) => r.seat).sort((x, y) => x - y)).toEqual(Array.from({ length: Math.max(n, e.teams ? 2 : 1) }, (_, i) => i));
      for (const r of a.outcome.results) { expect(r.rank).toBeGreaterThanOrEqual(1); expect(r.stars > 0 && !r.won ? r.stars : 1).toBe(1); expect(Number.isFinite(r.score) && r.score >= 0).toBe(true); }
      if (seed === 3) expect(play(e, { seed, seats: Math.max(n, e.teams ? 2 : 1), skill: 0.7, variant, short: false }).outcome).toEqual(a.outcome);
    }
  });
  it("se gagne en répondant bien, et jamais en répondant toujours faux", () => {
    const n = Math.max(e.seats.fill, e.teams ? 2 : 1), won = (skill: number) => Array.from({ length: 30 }, (_, i) => play(e, { seed: i + 1, seats: n, skill })).filter((p) => p.outcome.results.some((r) => r.won && r.score > 0)).length;
    expect(won(0.97)).toBeGreaterThanOrEqual(24);
    const zero = Array.from({ length: 12 }, (_, i) => {
      let s = start(e, n, { seed: i + 1 }), out = null as ReturnType<Engine["resolve"]>["outcome"]; const r = new Rng(i + 1);
      for (let t = 0; t < 99 && !out; t++) { const res = e.resolve(s, Array.from({ length: n }, (_, k) => k).filter((k) => e.active(s, k)).map((k) => mv(k, e.check(s, k, e.bot(s, k, r)), 0)), r); s = res.state; out = res.outcome; }
      return out!;
    });
    for (const o of zero) expect(o.results.every((r) => r.stars <= 1)).toBe(true);
  });
  it("un joueur absent ne bloque rien ; un choix fabriqué est refusé", () => {
    let s = start(e, 4), out = null; const r = new Rng(3);
    for (let t = 0; t < 99 && !out; t++) { const res = e.resolve(s, [{ seat: 0, choice: null, score: 0, strength: 0 }], r); s = res.state; out = res.outcome; }
    expect(out).not.toBeNull();
    const s0 = start(e, 4);
    if (e !== E("classe-contre-classe")) for (const bad of [null, {}, { at: 99 }, { at: -1 }, { to: 1.5 }, { act: "tricher", on: 1 }, { camp: 7 }]) expect(() => e.check(s0, 0, bad), JSON.stringify(bad)).toThrow(RuleError);
  });
  it("l'état tient dans la base : il survit à un aller et retour en JSON", () => {
    const s = start(e, 4), back = JSON.parse(JSON.stringify(s)), r1 = new Rng(4), r2 = new Rng(4);
    const m = (x: unknown, r: Rng) => [0, 1, 2, 3].map((i) => mv(i, e.check(x, i, e.bot(x, i, r))));
    expect(e.resolve(back, m(back, r1), r1)).toEqual(e.resolve(s, m(s, r2), r2));
  });
});

/** Une manche telle que le serveur la joue : `good[i]` pour un élève, null pour un guerrier (qui, ici, répond toujours juste). */
const live = (e: Engine, s: unknown, good: (boolean | null)[], pick: (seat: number) => unknown, away: number[] = []) => {
  const who = good.map((g, i) => ({ student: g !== null, real: g !== null && !away.includes(i), team: e.teams ? i % 2 : 0 }));
  const kept = holdBack(e, s, good.map((g, i) => mv(i, away.includes(i) ? e.bot(s, i, new Rng(i + 1)) : pick(i), g === false && !away.includes(i) ? 0 : 1)), who), r = step(e, s, kept.moves);
  return { state: r.state, events: [...kept.events, ...r.events] };
};
/** Tout ce qu'un camp peut faire baisser ou avancer, mode par mode, vu du siège 0. */
const gains: Record<string, { pick: (seat: number) => unknown; world: (s: never) => unknown }> = {
  "la-cible": { pick: () => ({ at: 1 }), world: (s: { hp: number; points: { hp: number }[]; agents: { bounty: number }[] }) => [s.hp, s.points.map((p) => p.hp), s.agents.map((a) => a.bounty)] },
  "les-defenses": { pick: () => ({ at: 0 }), world: (s: { shields: { hp: number }[]; agents: { points: number }[] }) => [s.shields.map((x) => x.hp), s.agents.map((a) => a.points)] },
  "classe-contre-classe": { pick: () => ({ act: "attaque" }), world: (s: { sides: { wall: number; flags: number }[]; points: number[] }) => [s.sides[1]!.wall, s.sides[0]!.flags, s.points.filter((_, i) => i % 2 === 0)] },
  "les-deux-camps": { pick: () => ({ act: "peser" }), world: (s: { gauge: number; agents: { points: number }[] }) => [Math.max(0, s.gauge), s.agents.filter((_, i) => i % 2 === 0).map((a) => a.points)] },
  "la-mission-secrete": { pick: () => ({ to: 4 }), world: (s: { agents: { at: number; points: number; missions: { done: number }[] }[] }) => [s.agents[0]!.at, s.agents[0]!.points, s.agents[0]!.missions.map((m) => m.done)] },
  infiltration: { pick: () => ({ hide: true }), world: (s: { agents: unknown[]; clues: unknown[]; carrier: unknown }) => [s.agents.map((a) => (a as { at: number }).at), s.clues, s.carrier] },
} as never;
// les neuf derniers modes de La Classe Furtive ont ces essais, partie entière par partie entière, dans univers-furtif.test.ts
// les autres univers ont leur propre essai par mode, avec leur propre idée d'avancer
const AILLEURS = ["la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"].map((m) => `classe-furtive/${m}`);
describe.each(Object.entries(ENGINES).filter(([k]) => k.startsWith("classe-furtive/") && !AILLEURS.includes(k)))("%s : une réponse ratée", (key, e) => {
  const g = gains[key.split("/")[1]!]!, world = (s: unknown) => g.world(s as never);
  // les deux camps se choisissent d'abord : pairs à droite de la balance, impairs à gauche
  const open = (n: number) => { const s = start(e, n, { seed: 11 }); if (key.endsWith("la-mission-secrete")) (s as { agents: { at: number }[] }).agents.forEach((a) => { a.at = 1; }); return key.endsWith("les-deux-camps") ? step(e, s, Array.from({ length: n }, (_, i) => mv(i, { camp: i % 2 ? 0 : 1 }))).state : s; };
  const pick = (s: unknown) => (i: number) => (key.endsWith("infiltration") ? e.bot(s, i, new Rng(2)) : g.pick(i));
  it("l'élève rate : rien ne baisse et rien n'avance dans son camp, même avec des guerriers infaillibles", () => {
    const s = open(6), r = live(e, s, [false, null, null, null, null, null], pick(s));
    expect(world(r.state)).toEqual(world(s));
    if (!key.endsWith("la-mission-secrete")) expect(r.events[0]).toEqual({ k: "retenue", to: [0] });
    for (const x of r.events) if (x.s === 0) expect(["touche", "perce", "coeur", "assaut", "avance", "observe", "rallie"]).not.toContain(x.k);
  });
  it("l'élève absent, remplacé par un guerrier : rien n'avance à sa place", () => {
    const s = open(6); if (key.endsWith("la-mission-secrete")) return;
    expect(world(live(e, s, [true, null, null, null, null, null], pick(s), [0]).state)).toEqual(world(s));
  });
  it("deux élèves, l'un juste, l'autre faux : seul le premier agit, et ses guerriers le suivent", () => {
    const s = open(6), r = live(e, s, [true, null, false, null, null, null], pick(s)), acts = r.events.filter((x) => ["touche", "perce", "assaut", "avance"].includes(x.k)).map((x) => x.s);
    expect(world(r.state)).not.toEqual(world(s)); expect(kinds(r.events)).not.toContain("retenue"); expect(acts).not.toContain(2);
    if (acts.length) expect(acts).toContain(0);
  });
});
it.each([["la-cible", { toughness: 6.9 }], ["les-defenses", { toughness: 8 }]] as const)("%s, réglé comme en ligne : l'élève seul qui répond toujours juste gagne", (mode, rules) => {
  const e = E(mode); let won = 0;
  for (let g = 1; g <= 150; g++) {
    const r = new Rng(g * 31), skill = Array.from({ length: 4 }, () => 0.45 + r.next() * 0.47), who = skill.map((_, i) => ({ student: !i, real: !i, team: 0 }));
    let s = e.setup({ seed: g, seats: skill.map((k, i) => ({ bot: i > 0, skill: k, team: 0 })), topics: TOPICS, rules: e.rules.parse(rules), difficulty: 1, variant: "classique", short: g % 2 === 0, week: g });
    for (let t = 0; t < 40; t++) { const moves = skill.flatMap((k, i) => (e.active(s, i) ? [mv(i, e.bot(s, i, r), i && r.next() > k ? 0 : 1)] : [])), o = e.resolve(s, holdBack(e, s, moves, who).moves, r); s = o.state; if (o.outcome) { won += Number(o.outcome.won); break; } }
  }
  expect(won).toBeGreaterThanOrEqual(149);
});
it("un camp sans élève joue normalement ; un choix sans question n'est jamais retenu", () => {
  const e = E("classe-contre-classe"), s = start(e, 4), r = live(e, s, [false, null, null, null], () => ({ act: "attaque" }));
  expect((r.state as { sides: { wall: number }[] }).sides[0]!.wall).toBeLessThan(100);
  const c = E("les-deux-camps"), d = start(c, 4), who = [0, 1, 2, 3].map((i) => ({ student: i === 0, real: i === 0, team: 0 }));
  expect(holdBack(c, d, [0, 1, 2, 3].map((i) => mv(i, { camp: 0 }, i ? 1 : 0)), who).events).toEqual([]);
});

describe("La Cible", () => {
  const e = E("la-cible"), v = (s: unknown) => e.view(s, 0) as CibleView;
  it("cinq points faibles, cinq sujets ; le ressort reste fermé tant que deux points tiennent", () => {
    const s = start(e, 4);
    expect(v(s).points).toHaveLength(5);
    expect(() => e.check(s, 0, { at: 4 })).toThrow("ressort-ferme");
    expect(e.demand(s, 0, { at: 2 })!.topic).toMatch(/^t\d$/);
  });
  it("deux tirs justes sur le même point font un tir groupé ; le point gardé amortit", () => {
    const s = start(e, 4) as { guard: number[]; points: { hp: number }[]; hp: number };
    const free = [0, 1, 2, 3].filter((x) => !s.guard.includes(x));
    const alone = step(e, s, [mv(0, { at: free[0] })]), both = step(e, s, [mv(0, { at: free[0] }), mv(1, { at: free[0] })]), guarded = step(e, s, [mv(0, { at: s.guard[0] })]);
    const lost = (r: { state: unknown }) => s.hp - (r.state as { hp: number }).hp;
    expect(lost(alone)).toBe(10); expect(lost(both)).toBe(28); expect(kinds(both.events)).toContain("groupe"); expect(lost(guarded)).toBe(5);
  });
  it("un tir raté coûte un abri tant que l'œil tient ; à zéro, une manche au sol, puis retour", () => {
    let s = start(e, 2, { rules: { cover: 1 } }), r = step(e, s, [mv(0, { at: 1 }, 0)]);
    expect(kinds(r.events)).toEqual(expect.arrayContaining(["riposte", "a-terre"]));
    s = r.state; expect(e.active(s, 0)).toBe(false); expect(e.active(s, 1)).toBe(true);
    r = step(e, s, [mv(1, { cover: true })]); expect(e.active(r.state, 0)).toBe(true);
  });
  it("la nuit, la garde ne se voit pas ; vie à zéro : partie gagnée, prime au dernier tireur", () => {
    expect(v(start(e, 2, { variant: "nuit" })).points.every((p) => p.guarded === null)).toBe(true);
    const s = start(e, 2) as { hp: number; guard: number[] }; s.hp = 4;
    const r = step(e, s, [mv(1, { at: [0, 1, 2, 3].find((x) => !s.guard.includes(x)) })]);
    expect(r.outcome).toMatchObject({ won: true, reason: "cible-neutralisee" }); expect(r.outcome!.results[1]!.score).toBe(22);
  });
});

describe("Les Défenses", () => {
  const e = E("les-defenses"), v = (s: unknown, i = 0) => e.view(s, i) as DefensesView;
  it("la forme du bouclier impose la façon de répondre, et change à chaque manche", () => {
    const s = start(e, 4), d = e.demand(s, 0, { at: 0 })!;
    expect(SHAPES).toContain(d.shape); expect(d.shape).toBe(v(s).shields[0]!.shape);
    const after = v(step(e, s, []).state);
    expect(after.shields.map((x) => x.shape)).not.toEqual(v(s).shields.map((x) => x.shape));
  });
  it("observer montre les prochaines formes à soi seul et renforce le coup suivant", () => {
    const a = step(e, start(e, 4), [mv(0, { study: true })]).state;
    expect(v(a).shields.every((x) => x.next !== null)).toBe(true); expect(v(a, 1).shields.every((x) => x.next === null)).toBe(true);
    const b = step(e, a, [mv(0, { at: 0 }), mv(1, { at: 1 })]).state;
    expect(v(b).shields[0]!.mine).toBe(15); expect(v(b, 1).shields[1]!.mine).toBe(10);
  });
  it("l'éclat va à qui a le plus abîmé le bouclier ; tous tombés, le cœur s'ouvre", () => {
    let s = start(e, 2, { short: true, rules: { shortShields: 2, toughness: 10 } });
    s = step(e, s, [mv(0, { at: 0 }), mv(1, { at: 1 })]).state;
    const r = step(e, s, [mv(0, { at: 0 }), mv(1, { at: 0 }, 0.6)]);
    expect(r.events).toContainEqual(expect.objectContaining({ k: "eclat", s: 0, t: 0 }));
    expect(() => e.check(r.state, 1, { at: 0 })).toThrow("deja-brise");
    s = step(e, r.state, [mv(1, { at: 1 })]).state;
    expect(v(s).core).toBe(true);
    const end = step(e, s, [mv(0, { core: true }), mv(1, { core: true }, 0)]);
    expect(end.outcome).toMatchObject({ won: true, reason: "coeur-atteint" }); expect(end.outcome!.results[0]).toMatchObject({ won: true, rank: 1 }); expect(end.outcome!.results[1]!.won).toBe(false);
  });
});

describe("Classe contre classe", () => {
  const e = E("classe-contre-classe"), v = (s: unknown) => e.view(s, 0) as ClassesView, A = { act: "attaque" }, P = { act: "protege" };
  it("la force est une moyenne : une petite équipe pèse autant qu'une grande", () => {
    const mk = (teams: number[]) => e.setup({ seed: 5, seats: teams.map((team) => ({ bot: false, skill: 0, team })), topics: TOPICS, rules: e.rules.parse({ sync: 1 }), difficulty: 1, variant: "classique", short: false, week: 1 });
    const s = mk([0, 1, 1, 1, 1]), r = step(e, s, [0, 1, 2, 3, 4].map((i) => mv(i, A)));
    expect(v(r.state).sides[0]!.wall).toBe(v(r.state).sides[1]!.wall);
  });
  it("protéger plus fort que l'attaque renvoie le coup ; le drapeau va au camp qui répond le mieux", () => {
    const r = step(e, start(e, 4), [mv(0, A), mv(2, A, 0), mv(1, P), mv(3, P)]), w = v(r.state);
    expect(kinds(r.events)).toEqual(expect.arrayContaining(["renvoi", "synchro", "drapeau"]));
    expect(w.sides[1]!.wall).toBe(100); expect(w.sides[0]!.wall).toBeLessThan(100); expect(w.flags[0]!.side).toBe(1);
  });
  it("en siège, les rôles sont imposés et s'échangent à la moitié", () => {
    let s = start(e, 2, { variant: "siege" }); expect(v(s).rounds % 2).toBe(0);
    expect(e.check(s, 0, P)).toEqual(A); expect(e.check(s, 1, A)).toEqual(P);
    for (let i = 0; i < v(s).rounds / 2; i++) s = step(e, s, []).state;
    expect(e.check(s, 0, A)).toEqual(P);
  });
  it("un mur à zéro arrête la partie ; sinon les drapeaux décident ; tout égal : égalité", () => {
    const s = start(e, 2) as { sides: { wall: number }[] }; s.sides[1]!.wall = 5;
    expect(step(e, s, [mv(0, A)]).outcome).toMatchObject({ won: true, reason: "mur-tombe" });
    let t = start(e, 2), out = null; while (!out) { const r = step(e, t, []); t = r.state; out = r.outcome; }
    expect(out).toMatchObject({ won: false, reason: "egalite" });
  });
});

describe("Les Deux Camps", () => {
  const e = E("les-deux-camps"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as CampsView;
  const chosen = (cs: number[]) => step(e, start(e, cs.length), cs.map((camp, i) => mv(i, { camp }))).state;
  it("le choix du camp n'a pas de question ; personne ne voit le camp des autres, spectateur compris", () => {
    expect(e.demand(start(e, 4), 0, { camp: 1 })).toBeNull();
    const s = chosen([0, 0, 1, 1]);
    expect(v(s).mine).toBe(0); expect(v(s).agents.map((a) => a.camp)).toEqual([0, null, null, null]); expect(v(s, null).agents.every((a) => a.camp === null)).toBe(true);
  });
  it("un camp vide reçoit des agents doubles, prévenus en privé", () => {
    const r = step(e, start(e, 4), [0, 1, 2, 3].map((i) => mv(i, { camp: 0 }))), d = r.events.filter((x) => x.k === "agent-double");
    expect(d).toHaveLength(1); expect(d[0]!.to).toEqual([d[0]!.s]);
    expect([0, 1, 2, 3].filter((i) => v(r.state, i).mine === 1)).toHaveLength(1);
  });
  it("un camp peu nombreux pèse autant ; observer n'informe que l'observateur", () => {
    const s = chosen([0, 1, 1, 1]), r = step(e, s, [0, 1, 2, 3].map((i) => mv(i, { act: "peser" })));
    expect(v(r.state).gauge).toBe(0);
    const o = step(e, s, [mv(0, { act: "observer", on: 2 })]);
    expect(v(o.state, 0).agents[2]!.camp).toBe(1); expect(v(o.state, 3).agents[2]!.camp).toBeNull();
    expect(o.events.find((x) => x.k === "observe")!.to).toEqual([0]);
  });
  it("rallier marche sur qui vient de se tromper ; viser son propre camp démasque", () => {
    const s = chosen([0, 0, 1, 1]), on = { act: "rallier", on: 2 };
    expect(v(step(e, s, [mv(0, on), mv(2, { act: "peser" }, 0)]).state, 2).mine).toBe(0);
    expect(v(step(e, s, [mv(0, on), mv(2, { act: "peser" })]).state, 2).mine).toBe(1);
    const bad = step(e, s, [mv(0, { act: "rallier", on: 1 })]);
    expect(kinds(bad.events)).toContain("demasque"); expect(v(bad.state, 3).agents[0]).toMatchObject({ camp: 0, shown: true });
  });
  it("rallié sans avoir jamais trouvé, on ne gagne pas avec le camp d'en face ; une bonne réponse suffit", () => {
    for (const good of [0, 1]) {
      let s: unknown = chosen([0, 0, 1, 1]), out = null; s = step(e, s, [mv(0, { act: "rallier", on: 2 }), mv(2, { act: "peser" }, 0)]).state; expect(v(s, 2).mine).toBe(0);
      while (!out) { const r = step(e, s, [mv(0, { act: "peser" }), mv(1, { act: "peser" }), mv(2, { act: "peser" }, good)]); s = r.state; out = r.outcome; }
      expect(out.results.map((r) => r.won)).toEqual([true, true, good === 1, false]);
    }
  });
  it("à la dernière manche les masques tombent", () => {
    let s = chosen([0, 0, 1, 1]); while (v(s).phase !== "final") s = step(e, s, []).state;
    expect(v(s, 3).agents.map((a) => a.camp)).toEqual([0, 0, 1, 1]); expect(v(s).sizes).toEqual([2, 2]);
    const r = step(e, s, [mv(2, { act: "peser" })]); expect(r.outcome).toMatchObject({ won: true, reason: "camp-1" });
  });
});

describe("La Mission Secrète", () => {
  const e = E("la-mission-secrete"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as MissionView;
  type S = { agents: { at: number; missions: { kind: string; rooms: number[]; on: number | null; need: number; done: number; marks: number[]; burned: boolean }[] }[]; council: boolean };
  it("le plan de l'annexe est d'un seul tenant ; on n'entre que dans une salle voisine", () => {
    for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) expect(steps(a, b)).toBeLessThanOrEqual(4);
    const s = start(e, 4) as S, at = s.agents[0]!.at, far = Array.from({ length: 9 }, (_, i) => i).find((x) => x !== at && !nextTo(at).includes(x))!;
    expect(() => e.check(s, 0, { to: far })).toThrow("trop-loin"); expect(e.check(s, 0, { to: at })).toEqual({ to: at });
  });
  it("chacun ne voit que sa mission ; le spectateur n'en voit aucune", () => {
    const s = start(e, 4) as S;
    expect(v(s, 1).missions[0]!.kind).toBe(s.agents[1]!.missions[0]!.kind); expect(v(s, null).missions).toEqual([]);
    expect(JSON.stringify(v(s, 1))).not.toContain('"agents":[{"at"');
  });
  it("une erreur dit à tous où l'on est ; une réussite laisse une trace sans nom", () => {
    const s = start(e, 4) as S; s.agents.forEach((a, i) => { a.at = [0, 8, 6, 2][i]!; });
    const r = step(e, s, [mv(0, { to: 0 }), mv(1, { to: 8 }, 0), mv(2, { to: 6 }), mv(3, { to: 2 })]);
    expect(v(r.state, 0).seen).toEqual([{ round: 1, who: 1, at: 8, loud: true }]); expect(v(r.state, 0).traces[0]!.rooms).toEqual([0, 2, 6]);
    expect(r.events.filter((x) => x.k === "trace").every((x) => x.s === undefined)).toBe(true);
  });
  it.each(MISSIONS)("mission « %s » : se remplit", (kind) => {
    const s = start(e, 4) as S, me = s.agents[0]!; me.at = 4; s.agents[1]!.at = 1; s.agents[2]!.at = 0; s.agents[3]!.at = 8;
    me.missions = [{ kind, rooms: kind === "fouille" ? [4, 1, 3] : kind === "coursier" ? [4, 1] : [], on: kind === "ombre" ? 1 : null, need: kind === "ombre" || kind === "coursier" ? 2 : 3, done: 0, marks: [], burned: false }];
    const path = { fouille: [4, 1, 4, 3], coursier: [4, 1], ombre: [1, 1], solitaire: [4, 4, 4], ronde: [1, 4, 7] }[kind];
    let cur = s as unknown;
    for (const to of path) { if ((cur as S).council) cur = step(e, cur, []).state; cur = step(e, cur, [mv(0, e.check(cur, 0, { to })), mv(1, { to: 1 })]).state; }
    expect(v(cur).missions[0]).toMatchObject({ done: v(cur).missions[0]!.need });
  });
  it("au conseil, une accusation juste grille la mission ; une fausse coûte des points", () => {
    const s = start(e, 3) as S; s.council = true; s.agents[1]!.missions[0]!.kind = "ronde"; s.agents[2]!.missions[0]!.kind = "ronde";
    expect(e.demand(s, 0, { accuse: 1, of: "ronde" })).toBeNull(); expect(() => e.check(s, 0, { accuse: 0, of: "ronde" })).toThrow("soi-meme");
    const r = step(e, s, [mv(0, { accuse: 1, of: "ronde" }), mv(1, { accuse: 2, of: "ombre" })]);
    expect(v(r.state).agents.map((a) => a.burned)).toEqual([false, true, false]); expect(kinds(r.events)).toEqual(["perce-a-jour", "fausse-piste"]);
  });
});

describe("Infiltration", () => {
  const e = E("infiltration"), v = (s: unknown) => e.view(s, 0) as InfiltrationView;
  it("chaque plan a un chemin vers le dossier, et assez de tours pour en revenir", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 200; seed++) {
      const s = start(e, 1, { seed, variant }) as InfiltrationState, way = route(s, s.start, s.file);
      expect(way.length).toBeGreaterThan(1); expect(s.rounds).toBeGreaterThan(2 * way.length); expect(s.guards.length).toBeGreaterThan(0);
      expect(s.guards.every((g) => !g.path.includes(s.start))).toBe(true);
    }
  });
  it("une erreur fait monter l'alerte et on n'avance pas ; une réussite ouvre la salle", () => {
    const s = start(e, 1), to = v(s).exits[0]!, bad = v(step(e, s, [mv(0, { to }, 0)]).state), ok = v(step(e, s, [mv(0, { to })]).state);
    expect(bad).toMatchObject({ at: v(s).at, alert: 1 }); expect(ok.at).toBe(to); expect(ok.visited).toContain(to);
  });
  it("le prochain pas du gardien est montré et tenu ; finir chez lui coûte deux crans ; caché, rien", () => {
    const s = start(e, 1) as InfiltrationState, next = v(s).guards[0]!.next;
    expect(v(step(e, s, []).state).guards[0]!.at).toBe(next);
    s.agents[0]!.at = next;
    expect(kinds(step(e, s, []).events)).toContain("repere"); expect(v(step(e, s, []).state).alert).toBe(2);
    expect(kinds(step(e, s, [mv(0, { hide: true })]).events)).toContain("cache");
  });
  it("un leurre immobilise le gardien ; il n'y en a que deux", () => {
    let s = start(e, 1); const at = v(s).guards[0]!.at;
    s = step(e, s, [mv(0, { decoy: 0 })]).state; expect(v(s)).toMatchObject({ decoys: 1 }); expect(v(s).guards[0]!.at).toBe(at);
    s = step(e, s, [mv(0, { decoy: 0 })]).state; expect(() => e.check(s, 0, { decoy: 0 })).toThrow("plus-de-leurre");
  });
  it("sortir avec le dossier gagne ; l'alerte au maximum perd", () => {
    const s = start(e, 1) as InfiltrationState, last = route(s, s.start, s.file)[0]!; s.carrier = 0; s.agents[0]!.at = last;
    expect(step(e, s, [mv(0, { to: s.start })]).outcome).toMatchObject({ won: true, reason: "dossier-sorti" });
    const t = start(e, 1) as InfiltrationState; t.alert = t.alertMax - 1;
    expect(step(e, t, [mv(0, { to: v(t).exits[0]! }, 0)]).outcome).toMatchObject({ won: false, reason: "lumieres" });
  });
});
