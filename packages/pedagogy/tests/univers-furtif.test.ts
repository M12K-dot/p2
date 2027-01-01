/** Les neuf derniers modes de La Classe Furtive : leur règle propre, et la même loi partout, une réponse ratée ne fait rien. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { CHAMPIONS, FITS, PLACES, RuleError, STREETS, engineOf, holdBack, worth, type BatailleView, type ElitesView, type Engine, type ExamenView, type IleView, type Move, type ProfesseurView, type SurvivantView, type TraitreView, type TraqueView, type CasiersView } from "../src/univers";
import { blocks, streetsOf, zoneOf, type TraqueState } from "../src/univers/furtif/traque";
import type { ProfesseurState } from "../src/univers/furtif/professeur";
import type { IleState } from "../src/univers/furtif/ile";
import type { TraitreState } from "../src/univers/furtif/traitre";
import type { ConseilState } from "../src/univers/furtif/conseil";
import type { VolState } from "../src/univers/furtif/vol";
import type { BatailleState } from "../src/univers/furtif/bataille";
import { noteOf } from "../src/univers/furtif/examen";
import { TOPICS } from "./univers-sim";

const NEW = ["la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"] as const;
const E = (m: string) => engineOf("classe-furtive", m)!;
/** `pupils` : sièges tenus par des élèves ; les autres sont des guerriers de l'arène. */
const start = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object; pupils?: number[] } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: !(o.pupils ?? [0, 1, 2, 3, 4, 5, 6, 7]).includes(i), skill: 0.7, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 });
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const step = (e: Engine, s: unknown, moves: Move<unknown>[], seed = 9) => e.resolve(s, moves, new Rng(seed));
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);
const v = <T>(e: Engine, s: unknown, i: number | null = 0) => e.view(s, i) as T;
const points = (e: Engine, s: unknown): number[] => { const w = e.view(s, null) as { agents?: { points?: number; total?: number | null }[]; climbs?: { points: number }[]; points?: number[] | null }; return Array.isArray(w.points) ? w.points : (w.climbs ?? w.agents ?? []).map((a) => ("points" in a ? a.points! : ("total" in a ? a.total! : 0))); };

describe.each(NEW)("%s : une réponse ratée ne fait rien", (mode) => {
  const e = E(mode);
  it("l'élève rate à chaque manche, avec des guerriers infaillibles : son camp n'avance jamais, il ne marque rien, il ne gagne pas", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const n = Math.max(e.seats.min, e.seats.fill), r = new Rng(seed), who = Array.from({ length: n }, (_, i) => ({ student: i === 0, real: i === 0, team: e.teams ? i % 2 : 0 }));
      let s = start(e, n, { seed, pupils: [0] }), out = null;
      const first = points(e, s);
      for (let t = 0; t < 99 && !out; t++) {
        const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, i === 0 && e.demand(s, i, c) ? 0 : 1); }), kept = holdBack(e, s, moves, who), res = e.resolve(s, kept.moves, r);
        // aucun geste réussi ne porte le nom de l'élève
        const mine = res.events.filter((x) => x.s === 0 && !["rate", "tache", "chute", "cape-tombe", "voix", "champion", "repousse", "demasque", "innocent"].includes(x.k)); expect(mine, `${mode} graine ${seed}`).toEqual([]);
        s = res.state; out = res.outcome;
        // les points d'un vol ne partent que parce qu'un autre a réussi ; ailleurs, rien ne bouge
        if (mode !== "vol-des-notes" && mode !== "eleve-traitre") expect(points(e, s)[0]).toBe(first[0]);
      }
      const me = out!.results[0]!; expect(me.won, `${mode} graine ${seed}`).toBe(false); expect(me.stars).toBeLessThanOrEqual(1);
    }
  });
  it("deux élèves, l'un juste, l'autre faux : seul le premier agit", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const n = Math.max(e.seats.min, 4), s = start(e, n, { seed }), r = new Rng(seed), a = e.check(s, 0, e.bot(s, 0, r)), b = e.check(s, 1, e.bot(s, 1, r));
      const both = step(e, s, [mv(0, a), mv(1, b, 0)], seed), acted = new Set(both.events.flatMap((x) => (x.s !== undefined && !["rate", "tache", "champion"].includes(x.k) ? [x.s] : []))); expect(acted.has(1), `${mode} ${seed}`).toBe(false);
      if (mode !== "eleve-traitre") expect(both.events.some((x) => x.s === 1 && ["rate", "tache"].includes(x.k))).toBe(true);
    }
  });
});

describe("La Traque", () => {
  const e = E("la-traque"), W = (s: unknown) => v<TraqueView>(e, s);
  it("un quartier d'un seul tenant, et chaque rue a au moins deux issues", () => {
    expect(STREETS.every(([a, b]) => a < b)).toBe(true); PLACES.forEach((_, i) => { expect(streetsOf(i).length).toBeGreaterThanOrEqual(2); expect(blocks(0, i)).toBeLessThanOrEqual(3); });
  });
  it("sa place ne sort jamais du serveur avant la fin ; la zone montrée la contient toujours", () => {
    for (let seed = 1; seed <= 40; seed++) { let s = start(e, 4, { seed }) as TraqueState; const r = new Rng(seed);
      for (let t = 0; t < 20; t++) { expect(zoneOf(s)).toContain(s.path.at(-1)); expect(W(s).path).toBeNull(); expect(JSON.stringify(W(s))).not.toContain('"path":['); const res = e.resolve(s, [0, 1, 2, 3].map((i) => mv(i, e.check(s, i, e.bot(s, i, r)), r.next() < 0.7 ? 1 : 0)), r); s = res.state as TraqueState; if (res.outcome) { expect(W(s).path!.length).toBeGreaterThan(3); break; } } }
  });
  it("pister montre l'âge et la direction de la trace ; le voir dit où il file ; écouter donne la distance", () => {
    const s = start(e, 1) as TraqueState; s.agents[0]!.at = 4; s.path = [2, 1, 5, 6]; // gare, marché, stade, cinéma
    const t = step(e, s, [mv(0, { go: 1 })]); expect(t.events).toContainEqual({ k: "trace", s: 0, t: 1, o: 5, n: 2 });
    const l = step(e, s, [mv(0, { listen: true })]); expect(l.events).toContainEqual({ k: "ecoute", s: 0, t: 4, n: blocks(4, 6) }); expect(W(l.state).zone.length).toBeLessThan(13);
    s.agents[0]!.at = 5; const see = step(e, s, [mv(0, { go: 6 })]), next = (see.state as TraqueState).path.at(-1)!; expect(kinds(see.events)).toContain("vu"); expect(W(see.state).known).toEqual({ at: next, round: 2 }); expect(W(see.state).zone).toEqual([next]);
    expect(() => e.check(s, 0, { go: 12 })).toThrow("trop-loin");
  });
  it("le filet prend là où il est ou là où il va ; la dernière roue finit la partie", () => {
    const s = start(e, 1, { rules: { wheels: 2 } }) as TraqueState; s.agents[0]!.at = 5; s.path = [2, 1, 5, 6];
    const one = step(e, s, [mv(0, { net: 6 })]); expect(kinds(one.events)).toEqual(["filet", "bond"]); expect(W(one.state).wheels).toBe(1); expect(W(one.state).known).not.toBeNull();
    s.wheels = 1; const two = step(e, s, [mv(0, { net: 6 })]); expect(two.outcome).toMatchObject({ won: true, reason: "traque-prise" });
    s.path = [6, 9, 12, 8]; expect(kinds(step(e, s, [mv(0, { net: 1 })]).events)).toContain("filet-vide");
  });
});

describe("Protection du Professeur", () => {
  const e = E("protection-du-professeur"), W = (s: unknown) => v<ProfesseurView>(e, s), foe = (id: number, kind: number, lane: number, far = 3, hp = 1) => ({ id, kind, lane, hp, max: hp, far });
  const set = (foes: ReturnType<typeof foe>[]) => { const s = start(e, 4) as ProfesseurState; s.foes = foes; s.coming = []; return s; };
  it("les machines avancent seules ; celle qui arrive prend un cœur, l'enclume deux", () => {
    const r = step(e, set([foe(1, 0, 0, 2), foe(2, 2, 1, 1), foe(3, 1, 2, 3)]), []); expect(W(r.state).hearts).toBe(2); expect(kinds(r.events).filter((k) => k === "mord")).toHaveLength(2); expect(W(r.state).foes.find((f) => f.id === 3)!.far).toBe(2);
  });
  it("le tir touche la plus proche, une salve porte plus, et le surplus continue", () => {
    const s = set([foe(1, 1, 0, 2, 1), foe(2, 1, 0, 3, 2)]), r = step(e, s, [mv(0, { at: 0 }), mv(1, { at: 0 })]);
    expect(kinds(r.events)).toEqual(expect.arrayContaining(["salve", "casse"])); expect(W(r.state).foes.find((f) => f.id === 1)).toBeUndefined(); expect(W(r.state).foes.find((f) => f.id === 2)!.hp).toBeCloseTo(0.5);
  });
  it("la barricade arrête un pas, le thé rend un cœur, et rien de cela n'est permis pour rien", () => {
    const s = set([foe(1, 1, 3, 1)]); expect(() => e.check(s, 0, { tea: true })).toThrow("en-forme"); expect(() => e.check(s, 0, { at: 0 })).toThrow("entree-vide");
    const r = step(e, s, [mv(0, { bar: 3 })]); expect(W(r.state).hearts).toBe(5); expect(kinds(r.events)).toContain("bute"); expect(() => e.check(r.state, 0, { bar: 3 })).toThrow("deja-barre");
    s.hearts = 3; expect(W(step(e, s, [mv(0, { tea: true }), mv(1, { bar: 3 })]).state).hearts).toBe(4);
  });
  it("plus de cœur : la leçon est effacée ; la variante cache l'entrée des arrivées", () => {
    const s = set([foe(1, 2, 0, 1)]); s.hearts = 2; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "lecon-effacee" });
    expect(W(start(e, 4, { variant: "obscur" })).coming.every((c) => c.lane === null)).toBe(true);
  });
});

describe("Opération Île", () => {
  const e = E("operation-ile"), W = (s: unknown) => v<IleView>(e, s), out = (s: IleState) => { s.packing = false; s.round = 2; return s; };
  it("le sac d'abord, la place comptée ; puis la première étape", () => {
    const s = start(e, 8, { rules: { bag: 4 } }), r = step(e, s, Array.from({ length: 8 }, (_, i) => mv(i, { pack: i % 5 }))); expect(W(s).packing).toBe(true); expect(W(r.state).bag).toHaveLength(4); expect(kinds(r.events)).toContain("sac-plein"); expect(W(r.state).packing).toBe(false);
  });
  it("un outil fait pour l'étape vaut plusieurs pas et s'use ; raté, il reste au sac ; un outil inutile est refusé", () => {
    const s = out(start(e, 4) as IleState); s.bag = ["pagaie", "lampe"]; expect(FITS.recif[0]).toBe("pagaie");
    const r = step(e, s, [mv(0, { tool: 0 })]); expect(W(r.state).legs[0]!.done).toBe(2.5); expect(W(r.state).bag).toEqual(["lampe"]);
    expect(W(step(e, s, [mv(0, { tool: 0 }, 0)]).state).bag).toEqual(["pagaie", "lampe"]); expect(() => e.check(s, 0, { tool: 4 })).toThrow("outil-inutile"); expect(() => e.check(s, 0, { tool: 1 })).toThrow("pas-dans-le-sac");
  });
  it("les deux sentiers ouverts ensemble donnent un pas de plus ; fouiller trouve l'outil caché puis des vivres", () => {
    const s = out(start(e, 4) as IleState), done = (m: Move<unknown>[]) => W(step(e, s, m).state).legs[0]!.done;
    expect(done([mv(0, { path: 0 }), mv(1, { path: 0 })])).toBe(2); expect(done([mv(0, { path: 0 }), mv(1, { path: 1 })])).toBe(3);
    const r = step(e, s, [mv(0, { forage: true }), mv(1, { forage: true })]); expect(kinds(r.events)).toEqual(expect.arrayContaining(["cache", "vivres"]));
  });
  it("sans vivres on rentre ; le phare allumé, c'est gagné", () => {
    const s = out(start(e, 1) as IleState); s.food = 1; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "vivres-finis" });
    s.at = 4; s.legs[4]!.done = s.legs[4]!.need - 0.5; expect(step(e, s, [mv(0, { path: 0 })]).outcome).toMatchObject({ won: true, reason: "phare-allume" });
  });
});

describe("Examen Impossible", () => {
  const e = E("examen-impossible"), W = (s: unknown) => v<ExamenView>(e, s);
  it("plus de parties que d'agents ; seul, sans se tromper, on n'y arrive pas", () => {
    expect(W(start(e, 4)).parts.length).toBe(6);
    let s = start(e, 4), o = null; for (let t = 0; t < 20 && !o; t++) { const w = W(s), k = w.agents[0]!.knows, part = k !== null && w.parts[k]!.cells < w.cells ? k : w.parts.findIndex((p) => p.cells < w.cells); const r = step(e, s, [mv(0, { part })]); s = r.state; o = r.outcome; } expect(o!.won).toBe(false);
  });
  it("s'y connaître remplit deux cases ; le second relit au lieu d'avancer ; le souffle double", () => {
    const s = start(e, 4), one = step(e, s, [mv(0, { part: 0 })]).state; expect(W(one).parts[0]!.cells).toBe(1);
    expect(W(step(e, one, [mv(0, { part: 0 })]).state).parts[0]!.cells).toBe(3); expect(W(step(e, one, [mv(1, { part: 0 })]).state).parts[0]!.cells).toBe(2);
    const two = step(e, s, [mv(0, { part: 1 }), mv(1, { part: 1 })]).state; expect(W(two).parts[1]).toMatchObject({ cells: 1, read: true });
    const h = step(e, s, [mv(1, { help: 0 })]).state; expect(() => e.check(h, 2, { help: 0 })).toThrow("deja-souffle"); expect(W(step(e, h, [mv(0, { part: 2 })]).state).parts[2]!.cells).toBe(2); expect(() => e.check(s, 0, { help: 0 })).toThrow("soi-meme");
  });
  it("la note sur vingt, et la partie blanche qui élimine", () => {
    expect(noteOf([{ cells: 4, read: true }, { cells: 4, read: true }], 4)).toBe(20); expect(noteOf([{ cells: 4, read: false }], 4)).toBe(16);
    const s = start(e, 1, { rules: { rounds: 4, extra: 2 } }) as { parts: { cells: number; read: boolean }[]; round: number }; s.round = 4; s.parts.forEach((p, i) => { if (i) { p.cells = 4; p.read = true; } }); expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "examen-blanc" });
  });
  it("surprise : deux parties échangent leur matière à la moitié", () => {
    let s = start(e, 4, { variant: "surprise" }); const w = W(s); let ev: string[] = []; for (let t = 0; t < w.swap; t++) { const r = step(e, s, []); s = r.state; ev = kinds(r.events); } expect(ev).toContain("change"); expect(W(s).parts.map((p) => p.topic).sort()).toEqual(w.parts.map((p) => p.topic).sort());
  });
});

describe("Élève Traître", () => {
  const e = E("eleve-traitre"), W = (s: unknown, i: number | null) => v<TraitreView>(e, s, i), spy = (s: unknown) => (s as TraitreState).agents.findIndex((a) => a.traitor);
  it("un seul traître, lui seul le sait ; à deux, ils se connaissent", () => {
    const s = start(e, 6), t = spy(s); for (let i = 0; i < 6; i++) { expect(W(s, i).traitor).toBe(i === t); expect(W(s, i).agents.map((a, k) => a.traitor !== null && k !== i).some(Boolean)).toBe(false); } expect(W(s, null).agents.every((a) => a.traitor === null)).toBe(true);
    const d = start(e, 6, { variant: "duo" }) as TraitreState, both = d.agents.flatMap((a, i) => (a.traitor ? [i] : [])); expect(both).toHaveLength(2); expect(W(d, both[0]!).mates).toEqual([both[1]]);
  });
  it("le carnet dit combien, jamais qui ; seul le traître peut abîmer", () => {
    const s = start(e, 6), t = spy(s), a = (t + 1) % 6, r = step(e, s, [mv(t, { at: 1, sab: true }), mv(a, { at: 1 })]); expect(W(r.state, a).pages[0]!.shops[1]).toEqual({ who: [t, a].sort((x, y) => x - y), placed: 1, broken: 1 });
    expect(r.events.filter((x) => x.k === "sabote").every((x) => x.to?.length === 1 && x.to[0] === t)).toBe(true); expect(() => e.check(s, a, { at: 1, sab: true })).toThrow(RuleError);
  });
  it("surveiller montre à soi seul quelqu'un qui a posé une pièce", () => {
    const s = start(e, 6), t = spy(s), [a, b] = [0, 1, 2, 3, 4, 5].filter((i) => i !== t) as [number, number]; expect(step(e, s, [mv(a, { at: 0 }), mv(b, { watch: 0 })]).events).toContainEqual({ k: "vu-poser", s: b, o: a, t: 0, to: [b] });
  });
  it("le vote : démasqué, il rejoint la classe ; à tort, des pièces se perdent ; l'égalité ne désigne personne", () => {
    let s = start(e, 6, { short: true }), t = spy(s); for (let k = 0; k < 2; k++) s = step(e, s, [0, 1, 2, 3, 4, 5].filter((i) => i !== t).map((i) => mv(i, { at: i % 3 }))).state; expect(W(s, 0).vote).toBe(true);
    const other = (t + 1) % 6, not = (x: number) => [0, 1, 2, 3, 4, 5].filter((i) => i !== x), good = step(e, s, not(t).map((i) => mv(i, { vote: t }))); expect(good.events).toContainEqual({ k: "demasque", s: t, n: 5 }); expect(() => e.check(good.state, t, { at: 0, sab: true })).toThrow(RuleError); expect(() => e.check(good.state, t, { at: 0 })).not.toThrow();
    const bad = step(e, s, not(other).map((i) => mv(i, { vote: other }))); expect(kinds(bad.events)).toContain("innocent"); expect(W(bad.state, 0).total).toBeLessThan(W(s, 0).total); expect(kinds(step(e, s, [mv(0, { vote: 1 }), mv(1, { vote: 0 })]).events)).toContain("partage");
  });
  it("démasqué, il ne gagne avec la classe que s'il l'a aidée depuis", () => {
    for (const helps of [true, false]) {
      let s = start(e, 6, { short: true }), out = null as ReturnType<Engine["resolve"]>["outcome"]; const t = spy(s), all = [0, 1, 2, 3, 4, 5];
      for (let k = 1; k <= 6; k++) { const vote = v<TraitreView>(e, s).vote, r = step(e, s, all.map((i) => (vote ? mv(i, i !== t && k < 4 ? { vote: t } : { blank: true }) : mv(i, { at: i % 3 }, i === t && (k < 4 || !helps) ? 0 : 1)))); s = r.state; out = r.outcome; }
      expect(out!.reason).toBe("planeur-envole"); expect(out!.results[t]!.won).toBe(helps); expect(out!.results[(t + 1) % 6]!.won).toBe(true);
    }
  });
  it("un guerrier traître retient son geste avec les autres : rien ne le trahit", () => {
    for (let seed = 1; seed < 40; seed++) { const s = start(e, 6, { seed, pupils: [0] }), t = spy(s); if (t === 0) continue; const who = [0, 1, 2, 3, 4, 5].map((i) => ({ student: i === 0, real: i === 0, team: 0 })), k = holdBack(e, s, [mv(0, { at: 0 }, 0), ...[1, 2, 3, 4, 5].map((i) => mv(i, i === t ? { at: 1, sab: true } : { at: 1 }))], who); expect(k.moves.filter((m) => m.choice)).toHaveLength(1); }
  });
});

describe("Dernier Survivant", () => {
  const e = E("dernier-survivant"), W = (s: unknown) => v<SurvivantView>(e, s);
  it("une erreur coûte une touche à celui qui se trompe, et à lui seul ; la cape l'absorbe", () => {
    const s = start(e, 3), a = step(e, s, [mv(0, { risk: 1 }, 0), mv(1, { risk: 2 }), mv(2, { risk: 0 })]).state; expect(W(a).agents.map((x) => x.lives)).toEqual([2, 3, 3]); expect(W(a).agents[1]!.coat).toBe(true);
    const b = step(e, a, [mv(1, { risk: 1 }, 0)]); expect(W(b.state).agents[1]).toMatchObject({ lives: 3, coat: false }); expect(kinds(b.events)).toContain("cape-tombe");
  });
  it("l'encre durcit la question du rival, le souffle l'adoucit, la passerelle se resserre", () => {
    const s = start(e, 4, { rules: { squeeze: 2 } }), d = (x: unknown, i: number) => e.demand(x, i, { risk: 0 })!.difficulty; const a = step(e, s, [mv(0, { risk: 2, ink: 1 })]).state; expect(d(a, 1)).toBe(d(a, 2) + 1); expect(W(step(e, a, []).state).width).toBe(2);
    expect(() => e.check(s, 0, { risk: 2, ink: 0 })).toThrow("soi-meme");
  });
  it("tombé, on souffle encore ; ne jamais répondre ne sert pas à durer ; le dernier debout gagne", () => {
    let s = start(e, 3, { variant: "fil" }); s = step(e, s, [mv(0, { risk: 1 }), mv(1, { risk: 1 }, 0), mv(2, { risk: 1 })]).state; expect(W(s).agents[1]!.out).toBe(1); expect(e.check(s, 1, { aid: 0 })).toEqual({ aid: 0 }); expect(() => e.check(s, 1, { aid: 1 })).toThrow("agent-tombe");
    s = step(e, s, [mv(0, { risk: 1 }), mv(1, { aid: 0 })]).state; expect(W(s).agents[0]!.helped).toBe(true); const r = step(e, s, [mv(0, { risk: 1 })]); expect(kinds(r.events)).toContain("immobile"); expect(r.outcome).toMatchObject({ won: true, reason: "dernier-debout" }); expect(r.outcome!.results.map((x) => x.won)).toEqual([true, false, false]);
  });
});

describe("Conseil des Élites", () => {
  const e = E("conseil-des-elites"), W = (s: unknown, i = 0) => v<ElitesView>(e, s, i), at = (k: number, stance: string, more: object = {}) => { const s = start(e, 1) as ConseilState; Object.assign(s.climbs[0]!, { at: k, stance, ...more }); return s; };
  it("chaque botte a sa réponse : la garde arrête la finesse, l'élan se retourne, la patience prépare", () => {
    expect(worth("finesse", "garde", false)).toBe(0); expect(worth("force", "garde", false)).toBe(2); expect(worth("finesse", "elan", false)).toBe(2); expect(worth("force", "repos", true)).toBe(4); expect(worth("patience", "repos", true)).toBe(0);
    for (let seed = 1; seed < 30; seed++) { const r = step(e, at(0, "elan"), [mv(0, { play: "finesse" })], seed); expect(kinds(r.events)).toContain("contre"); expect(W(r.state).me!.his).toBe(0); }
  });
  it("les caractères : Miroir pare la botte répétée, Ortie cache sa posture, Basalte demande un point de plus, la Doyenne durcit", () => {
    const k = (c: string) => CHAMPIONS.findIndex((x) => x.code === c); expect(kinds(step(e, at(k("miroir"), "repos", { last: "force" }), [mv(0, { play: "force" })]).events)).toContain("copie"); expect(W(at(k("ortie"), "garde")).me!.stance).toBeNull(); expect(W(at(k("miroir"), "garde")).me!.stance).toBe("garde"); expect(W(at(0, "garde")).champions[0]!.goal).toBe(5);
    expect(e.demand(at(k("doyenne"), "garde"), 0, { play: "finesse" })!.difficulty).toBe(3); expect(e.demand(at(1, "garde"), 0, { play: "finesse" })!.difficulty).toBe(2);
  });
  it("repoussé, on recule de moitié sans être renvoyé ; le cinquième battu finit la partie", () => {
    let seen = false; for (let seed = 1; seed < 40 && !seen; seed++) { const r = step(e, at(1, "elan", { mine: 3, his: 3 }), [mv(0, { play: "force" }, 0)], seed); if (kinds(r.events).includes("repousse")) { seen = true; expect(W(r.state).me).toMatchObject({ at: 1, mine: 1, his: 0 }); expect(e.active(r.state, 0)).toBe(true); } } expect(seen).toBe(true);
    expect(step(e, at(4, "repos", { mine: 3 }), [mv(0, { play: "force" })]).outcome).toMatchObject({ won: true, reason: "conseil-battu" });
  });
  it("à plusieurs, chacun son échelle ; qui a fini attend les autres", () => {
    const s = start(e, 2) as ConseilState; Object.assign(s.climbs[0]!, { at: 4, mine: 3, stance: "repos" }); const r = step(e, s, [mv(0, { play: "force" }), mv(1, { play: "force" }, 0)]); expect(r.outcome).toBeNull(); expect(e.active(r.state, 0)).toBe(false); expect(e.active(r.state, 1)).toBe(true); expect(W(r.state, 1).me!.at).toBe(0);
  });
});

describe("Vol des Notes", () => {
  const e = E("vol-des-notes"), W = (s: unknown, i: number | null = 0) => v<CasiersView>(e, s, i);
  const rich = (s: VolState, i: number) => { s.agents[i]!.notes[0]!.value = 50; return s.agents[i]!.notes[0]!.id; };
  it("tout le monde part avec la même fortune, et le total ne change que par une écriture", () => {
    const s = start(e, 6) as VolState, sum = (x: unknown) => W(x, null).agents.reduce((n, a) => n + a.total!, 0); expect(new Set(W(s, null).agents.map((a) => a.total)).size).toBe(1); const id = rich(s, 1);
    const r = step(e, s, [mv(0, { from: 1, note: id })]); expect(r.events).toContainEqual(expect.objectContaining({ k: "vole", s: 0, o: 1, n: 50 })); expect(sum(r.state)).toBe(sum(s)); expect(sum(step(e, s, [mv(0, { write: 2 })]).state)).toBe(sum(s) + 8);
  });
  it("le cadenas, secret, arrête les mains pendant deux manches", () => {
    const s = start(e, 4) as VolState, id = rich(s, 1); const a = step(e, s, [mv(1, { lock: id }), mv(0, { from: 1, note: id })]); expect(kinds(a.events)).toContain("bloque"); expect(W(a.state, 1).agents[1]!.notes.find((n) => n.id === id)!.locked).toBe(true); expect(W(a.state, 0).agents[1]!.notes.some((n) => n.locked)).toBe(false); expect(a.events.find((x) => x.k === "cadenas")!.to).toEqual([1]);
    const b = step(e, a.state, [mv(2, { from: 1, note: id })]); expect(kinds(b.events)).toContain("bloque"); expect(kinds(step(e, b.state, [mv(2, { from: 1, note: id })]).events)).toContain("vole");
  });
  it("jamais deux fois de suite la même personne, jamais le plus pauvre", () => {
    const s = start(e, 4) as VolState, id = rich(s, 1); const a = step(e, s, [mv(0, { from: 1, note: id })]).state as VolState; expect(W(a).poorest).toEqual([1]); expect(() => e.check(a, 2, { from: 1, note: a.agents[1]!.notes[0]!.id })).toThrow("plus-pauvre"); a.agents[1]!.notes[0]!.value = 90; expect(() => e.check(a, 0, { from: 1, note: a.agents[1]!.notes[0]!.id })).toThrow("deja-vole");
  });
  it("deux mains sur la même note : la meilleure réponse l'emporte ; à trente, on a huit casiers à portée, qui tournent", () => {
    const s = start(e, 4) as VolState, id = rich(s, 1), r = step(e, s, [mv(0, { from: 1, note: id }, 0.7), mv(2, { from: 1, note: id }, 1)]); expect(r.events).toContainEqual(expect.objectContaining({ k: "vole", s: 2 })); expect(r.events).toContainEqual({ k: "trop-tard", s: 0, o: 1 });
    const big = start(e, 30), one = W(big).rivals, two = W(step(e, big, []).state).rivals; expect(one).toHaveLength(8); expect(new Set(one).size).toBe(8); expect(one).not.toContain(0); expect(two).not.toEqual(one);
  });
  it("carnets fermés : on ne voit que la valeur des siennes", () => { const w = W(start(e, 4, { variant: "carnets" })); expect(w.agents[1]!.total).toBeNull(); expect(w.agents[1]!.notes.every((n) => n.value === null && n.tier === 1)).toBe(true); expect(w.agents[0]!.total).toBe(35); });
});

describe("Bataille Générale", () => {
  const e = E("bataille-generale"), W = (s: unknown, i: number | null = 0) => v<BatailleView>(e, s, i), P = (at: number, act = "pousser") => ({ at, act });
  it("chaque front est à part ; la ligne avance vers le camp d'en face ; tenir l'arrête", () => {
    const s = start(e, 10, { pupils: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }), r = step(e, s, [mv(0, P(0)), mv(1, P(3)), mv(2, P(4)), mv(3, P(4, "tenir"))]); expect(W(r.state).fronts.map((f) => f.line)).toEqual([-1, 0, 0, 1, 0]);
  });
  it("une petite équipe pèse autant qu'une grande, et rallier renforce les siens au même endroit", () => {
    const mk = (teams: number[]) => e.setup({ seed: 5, seats: teams.map((team) => ({ bot: false, skill: 0, team })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: "plan", short: false, week: 1 }), s = mk([0, 1, 1, 1, 1]); expect(W(step(e, s, [mv(0, P(0)), ...[1, 2, 3, 4].map((i) => mv(i, P(0)))]).state).fronts[0]!.line).toBe(0);
    const t = mk([0, 0, 0, 0, 1, 1, 1, 1]), line = (m: Move<unknown>[]) => W(step(e, t, m).state).fronts[1]!.line!; expect(line([mv(0, P(1))])).toBe(-1); expect(line([mv(0, P(1)), mv(1, P(1, "rallier"))])).toBe(-2);
  });
  it("quatre fronts pris : la déferlante ; sinon on compte à la cloche", () => {
    const s = start(e, 2) as BatailleState; s.line = [-3, -3, -3, -2, 3]; expect(step(e, s, [mv(0, P(3))]).outcome).toMatchObject({ reason: "deferlante" }); s.round = s.rounds; const r = step(e, s, []); expect(r.outcome).toMatchObject({ reason: "fronts-pris" }); expect(r.outcome!.results.map((x) => x.won)).toEqual([true, false]);
  });
  it("brouillard : on ne voit que les fronts où son camp a envoyé quelqu'un, dans la vue comme dans le récit", () => {
    const s = start(e, 4, { variant: "brouillard" }), r = step(e, s, [mv(0, P(0)), mv(1, P(2))]), w = W(r.state); expect(w.fronts.map((f) => f.line !== null)).toEqual([true, false, false, false, false]); expect(W(r.state, 1).fronts[2]!.line).toBeGreaterThan(0); expect(r.events.filter((x) => x.t === 2 && (!x.to || x.to.includes(0)))).toEqual([]);
  });
});

describe("Élève Traître : un traître se trahit par ce qu'il fait", () => {
  const e = E("eleve-traitre");
  /** Voix des guerriers contre l'élève traître, et sa part de victoires, selon ce qu'il ose. */
  const measure = (sab: number) => {
    let on = 0, all = 0, won = 0, games = 0;
    for (let seed = 1; games < 250; seed++) {
      let s = start(e, 6, { seed, pupils: [0] }) as TraitreState, out = null; if (!s.agents[0]!.traitor) continue;
      const r = new Rng(seed), who = Array.from({ length: 6 }, (_, i) => ({ student: i === 0, real: i === 0, team: 0 })); games++;
      while (!out) {
        const vote = s.round % (s.work + 1) === 0, free = !s.agents[0]!.caught, moves = who.map((_, i) => { const c = e.check(s, i, !i && !vote && free ? { at: r.int(0, 2), ...(r.next() < sab ? { sab: true } : {}) } : e.bot(s, i, r)); return mv(i, c, e.demand(s, i, c) ? +(r.next() < (i ? 0.68 : 0.8)) : 1); });
        if (vote && free) { all += 5; on += moves.filter((m) => (m.choice as { vote?: number }).vote === 0).length; }
        const o = e.resolve(s, holdBack(e, s, moves, who).moves, r); s = o.state as TraitreState; out = o.outcome;
      }
      if (out.results[0]!.won) won++;
    }
    return { voix: on / all, gagne: won / games };
  };
  it("plus l'élève sabote, plus les guerriers le désignent ; et il garde ses chances", () => {
    const always = measure(1), half = measure(0.5), never = measure(0);
    expect(always.voix).toBeGreaterThan(0.7); expect(half.voix).toBeGreaterThan(0.35); expect(never.voix).toBeLessThan(0.25); expect(half.voix).toBeGreaterThan(never.voix + 0.15);
    expect(half.gagne).toBeGreaterThan(0.25); expect(half.gagne).toBeLessThan(0.6);
  });
});
