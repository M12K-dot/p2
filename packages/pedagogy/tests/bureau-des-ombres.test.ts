/** Le Bureau des Ombres : la règle propre de chaque mode, ses secrets, ses fins. Le contrat commun est dans univers.test.ts. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { RuleError, engineOf, type Engine, type Move } from "../src/univers";
import { ASKS, LINES, PLACES, TRAITS, fits, left, lineup, possible, walk } from "../src/univers/bureau-des-ombres/affaire";
import type { AlibiState } from "../src/univers/bureau-des-ombres/alibi";
import type { CriminelState } from "../src/univers/bureau-des-ombres/criminel";
import type { GuerreState } from "../src/univers/bureau-des-ombres/guerre";
import type { ListeState } from "../src/univers/bureau-des-ombres/liste";
import type { TemoinState } from "../src/univers/bureau-des-ombres/temoin";
import type { TribunalState } from "../src/univers/bureau-des-ombres/tribunal";
import { TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("bureau-des-ombres", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 }) as S;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const go = <S>(e: Engine, s: S, moves: Move<unknown>[]) => { const r = e.resolve(s, moves.map((m) => ({ ...m, choice: m.choice === null ? null : e.check(s, m.seat, m.choice) })), new Rng(9)); return { ...r, state: r.state as S }; };
const V = <T>(e: Engine, s: unknown, seat: number | null = 0) => e.view(s, seat) as T;

describe("affaires", () => {
  it("les suspects sont tous différents, et suivre toutes les pistes ne laisse que le coupable", () => {
    for (let i = 1; i <= 200; i++) { const { suspects, culprit } = lineup(6 + (i % 7), new Rng(i)); const c = suspects[culprit]!; expect(new Set(suspects.map((s) => s.who)).size).toBe(suspects.length); expect(left(TRAITS.map((_, t) => ({ k: "est" as const, t, v: c.t[t]! })), suspects)).toEqual([culprit]); }
  });
  it("les questions au témoin séparent chaque lieu, chaque heure et chaque objet", () => {
    for (const d of [0, 1, 2]) for (let x = 0; x < 6; x++) expect(possible(ASKS.flatMap((a, q) => (a.d === d ? [{ q, yes: a.yes.includes(x) }] : [])), d)).toEqual([x]);
  });
  it("la marche est symétrique et compte au moins dix minutes", () => { for (const a of PLACES.keys()) for (const b of PLACES.keys()) { expect(walk(a, b)).toBe(walk(b, a)); expect(walk(a, b)).toBeGreaterThanOrEqual(a === b ? 0 : 10); } });
});

describe("La Liste des suspects", () => {
  const e = E("la-liste-des-suspects");
  it("une piste dit d'abord ce que le coupable n'a pas, puis ce qu'il a, puis se tait", () => {
    let s = start<ListeState>(e, 2); const c = s.suspects[s.culprit]!;
    for (const k of ["pas", "est"]) { const r = go(e, s, [mv(0, { open: 2, strike: [] }), mv(1, { open: 2, strike: [] }, 0)]); s = r.state; const v = V<{ clues: { k: string }[] }>(e, s); expect(v.clues.at(-1)!.k).toBe(k); expect(V<{ clues: unknown[] }>(e, s, 1).clues).toHaveLength(0); expect(r.events.find((x) => x.k === "indice")!.to).toEqual([0]); }
    for (const x of s.desks[0]!.clues) expect(fits(x, c)).toBe(true);
    expect(() => e.check(s, 0, { open: 2, strike: [] })).toThrow(RuleError);
  });
  it("rendre la bonne liste gagne, et plus tôt vaut mieux ; rayer le coupable perd, sans que rien ne le dise avant", () => {
    const s = start<ListeState>(e, 2), all = s.suspects.map((_, i) => i).filter((i) => i !== s.culprit), wrong = s.suspects.map((_, i) => i).filter((i) => i !== all[0]);
    const a = go(e, s, [mv(0, { close: true, strike: all }), mv(1, { open: 0, strike: wrong })]); expect(a.outcome).toBeNull(); expect(JSON.stringify(e.view(a.state, 1))).not.toMatch(/"culprit":\d/); expect(e.active(a.state, 0)).toBe(false);
    const b = go(e, a.state, [mv(1, { close: true, strike: wrong })]); expect(b.outcome!.results.map((r) => [r.won, r.stars])).toEqual([[true, 3], [false, 0]]);
  });
  it("on ne peut pas rayer tout le monde, ni un suspect qui n'existe pas", () => { const s = start<ListeState>(e, 1); for (const strike of [s.suspects.map((_, i) => i), [99], [-1], "tout", [1.5]]) expect(() => e.check(s, 0, { open: 0, strike })).toThrow(RuleError); });
  it("« archives » part d'une liste déjà raturée qu'on peut corriger", () => { const s = start<ListeState>(e, 1, { variant: "archives" }); expect(V<{ struck: number[]; clues: unknown[] }>(e, s).struck).toHaveLength(3); expect(go(e, s, [mv(0, { open: 0, strike: [] })]).state.desks[0]!.struck).toEqual([]); });
});

describe("Le Témoin mystère", () => {
  const e = E("le-temoin-mystere");
  it("dit vrai par oui ou par non, à celui qui demande ; se tait si la réponse est fausse", () => {
    const s = start<TemoinState>(e, 2), r = go(e, s, [mv(0, { ask: 4 }), mv(1, { ask: 4 }, 0.4)]); expect(r.state.desks[0]!.heard[0]!.yes).toBe(ASKS[4]!.yes.includes(s.truth[1]!)); expect(r.state.desks[1]!.heard).toEqual([]);
    expect(V<{ truth: unknown }>(e, r.state).truth).toBeNull(); expect(V<{ agents: { heard: number }[] }>(e, r.state, 1).agents[0]!.heard).toBe(1);
  });
  it("trois bonnes réponses gagnent ; deux sur trois ne suffisent pas", () => { const s = start<TemoinState>(e, 2), t = s.truth, r = go(e, s, [mv(0, { say: t }), mv(1, { say: [t[0], t[1], (t[2]! + 1) % 6] })]); expect(r.outcome!.results.map((x) => x.won)).toEqual([true, false]); expect(r.outcome!.results[1]!.score).toBeGreaterThan(0); });
  it("nerveux : il ment une fois, dans ses quatre premières réponses", () => {
    for (let seed = 1; seed < 30; seed++) { let s = start<TemoinState>(e, 1, { seed, variant: "nerveux" }); for (let i = 0; i < 6; i++) s = go(e, s, [mv(0, { ask: i })]).state; const lies = s.desks[0]!.heard.map((h, i) => (h.yes !== ASKS[h.q]!.yes.includes(s.truth[ASKS[h.q]!.d]!) ? i : -1)).filter((i) => i >= 0); expect(lies).toHaveLength(1); expect(lies[0]).toBeLessThan(4); }
  });
  it("partie courte : deux listes seulement, et pas de question sur la troisième", () => { const s = start<TemoinState>(e, 1, { short: true }); expect(s.dims).toHaveLength(2); const out = ASKS.findIndex((a) => !s.dims.includes(a.d)); expect(() => e.check(s, 0, { ask: out })).toThrow(RuleError); });
});

describe("L'Alibi parfait", () => {
  const e = E("l-alibi-parfait");
  it("une seule journée est impossible, horloge folle comprise", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 120; seed++) {
      const s = start<AlibiState>(e, 1, { seed, variant }), real = (l: { at: number; time: number }) => l.time - (s.clock?.at === l.at ? s.clock.late : 0);
      const bad = s.lines.flatMap((d, who) => Array.from({ length: LINES - 1 }, (_, leg) => ({ who, leg, slack: real(d[leg + 1]!) - real(d[leg]!) - walk(d[leg]!.at, d[leg + 1]!.at) }))).filter((x) => x.slack < 0);
      expect(bad.map(({ who, leg }) => ({ who, leg }))).toEqual([s.liar]); expect(bad[0]!.slack).toBeLessThanOrEqual(-5);
    }
  });
  it("les lignes scellées ne partent pas au navigateur ; une bonne réponse en ouvre une pour soi", () => {
    const s = start<AlibiState>(e, 2), v = V<{ people: { lines: unknown[] }[]; liar: unknown }>(e, s); expect(v.people.every((p) => p.lines[0] && p.lines[1] === null && p.lines[2] === null)).toBe(true); expect(v.liar).toBeNull();
    const r = go(e, s, [mv(0, { open: 1, line: 2 }), mv(1, { open: 1, line: 2 }, 0)]); expect(V<typeof v>(e, r.state).people[1]!.lines[2]).toEqual(s.lines[1]![2]); expect(V<typeof v>(e, r.state, 1).people[1]!.lines[2]).toBeNull(); expect(() => e.check(r.state, 0, { open: 1, line: 2 })).toThrow(RuleError); expect(() => e.check(r.state, 0, { open: 1, line: 0 })).toThrow(RuleError);
  });
  it("il faut le bon suspect et le bon trajet", () => { const s = start<AlibiState>(e, 2), r = go(e, s, [mv(0, { accuse: s.liar.who, leg: s.liar.leg }), mv(1, { accuse: s.liar.who, leg: 1 - s.liar.leg })]); expect(r.outcome!.results.map((x) => x.won)).toEqual([true, false]); });
});

describe("Le Criminel caché", () => {
  const e = E("le-criminel-cache"), solo = (s: CriminelState) => [0, 1, 2, 3, 4].filter((i) => i !== s.liar);
  it("les fiches des enquêteurs sont vraies quoi qu'ils envoient ; celles du criminel disent ce qu'il veut", () => {
    const s = start<CriminelState>(e, 5), lie = (s.truth[0]! + 1) % 3, r = go(e, s, [...solo(s).map((i) => mv(i, { piste: 0, v: lie })), mv(s.liar, { piste: 0, v: lie })]);
    for (const c of r.state.cards) expect(c.v).toBe(c.by === s.liar ? lie : s.truth[0]);
  });
  it("personne d'autre ne sait qui il est, ni par la vue, ni par les faits racontés", () => {
    const s = start<CriminelState>(e, 5), r = go(e, s, [mv(s.liar, { piste: 0, v: (s.truth[0]! + 1) % 3 })]), other = solo(s)[0]!; const v = V<{ mine: string; truth: unknown; liar: unknown }>(e, r.state, other);
    expect([v.mine, v.truth, v.liar]).toEqual(["enqueteur", null, null]); expect(V<typeof v>(e, r.state, null)).toMatchObject({ mine: null, truth: null, liar: null }); expect(V<typeof v>(e, r.state, s.liar).mine).toBe("criminel"); expect(JSON.stringify(r.events)).not.toMatch(/criminel|menteur/);
  });
  it("le conseil vérifie une fiche ; le vote final décide", () => {
    let s = start<CriminelState>(e, 5, { short: true }); const lie = (t: number) => (s.truth[t]! + 1) % 3, turn = () => [...solo(s).map((i) => mv(i, { piste: i % 5 })), mv(s.liar, { piste: 0, v: lie(0) })];
    while (s.phase === "enquete") s = go(e, s, turn()).state; expect(s.phase).toBe("conseil");
    const c = go(e, s, solo(s).map((i) => mv(i, { vote: s.liar }))); expect(c.events.some((x) => x.k === "fiche-fausse" && x.s === s.liar)).toBe(true); s = c.state;
    while (s.phase === "enquete") s = go(e, s, turn()).state; const won = go(e, s, solo(s).map((i) => mv(i, { vote: s.liar }))), tie = go(e, s, [mv(solo(s)[0]!, { vote: s.liar }), mv(s.liar, { vote: solo(s)[0]! })]);
    expect(won.outcome!.results.filter((x) => x.won).map((x) => x.seat)).toEqual(solo(s)); expect(tie.outcome!.results.filter((x) => x.won).map((x) => x.seat)).toEqual([s.liar]);
    expect(() => e.check(s, 0, { vote: 0 })).toThrow(RuleError);
  });
});

describe("Le Tribunal", () => {
  const e = E("le-tribunal"), who = (s: TribunalState, role: string) => s.seats.findIndex((x) => x.role === role);
  it("trois métiers, un dossier jamais équilibré, des pièces des deux côtés", () => {
    for (let seed = 1; seed < 80; seed++) { const s = start<TribunalState>(e, 5, { seed }), w = s.pieces.map((p) => p.w), t = w.reduce((a, b) => a + b, 0); expect(Math.abs(t)).toBeGreaterThanOrEqual(2); expect(w.some((x) => x > 0) && w.some((x) => x < 0)).toBe(true); expect(["accusation", "defense", "jury"].map((r) => s.seats.filter((x) => x.role === r).length)).toEqual([1, 1, 3]); }
  });
  it("une pièce plaidée est lue par tous, même contre son avocat ; une pièce examinée reste un secret", () => {
    const s = start<TribunalState>(e, 5), a = who(s, "accusation"), j = who(s, "jury"), bad = s.pieces.findIndex((p) => p.w < 0), other = s.pieces.findIndex((_, i) => i !== bad);
    const r = go(e, s, [mv(a, { act: "plaider", on: bad }), mv(j, { act: "examiner", on: other })]); type W = { pieces: { w: number | null }[]; scale: number };
    expect(r.events.some((x) => x.k === "se-retourne")).toBe(true); expect(r.state.seats[a]!.points).toBe(0); for (const i of [null, 0, 1, 2]) expect(V<W>(e, r.state, i).pieces[bad]!.w).toBe(s.pieces[bad]!.w);
    expect(V<W>(e, r.state, j).pieces[other]!.w).toBe(s.pieces[other]!.w); expect(V<W>(e, r.state, a).pieces[other]!.w).toBeNull(); expect(V<W>(e, r.state).scale).toBe(s.pieces[bad]!.w);
    expect(() => e.check(r.state, a, { act: "plaider", on: bad })).toThrow(RuleError); expect(() => e.check(s, j, { act: "plaider", on: 0 })).toThrow(RuleError); expect(() => e.check(s, a, { act: "examiner", on: 0 })).toThrow(RuleError);
  });
  it("le juré gagne s'il a raison, l'avocat si le jury le suit, et l'égalité acquitte", () => {
    let s = start<TribunalState>(e, 5, { short: true }); while (s.round <= s.rounds) s = go(e, s, []).state; const jury = s.seats.flatMap((x, i) => (x.role === "jury" ? [i] : [])), truth = s.pieces.reduce((n, p) => n + p.w, 0) > 0 ? 1 : 0; expect(e.active(s, who(s, "accusation"))).toBe(false);
    const r = go(e, s, [mv(jury[0]!, { verdict: 1 }), mv(jury[1]!, { verdict: 1 }), mv(jury[2]!, { verdict: 0 })]).outcome!; expect(r.results[who(s, "accusation")]!.won).toBe(true); expect(r.results[who(s, "defense")]!.won).toBe(false); expect(r.results[jury[0]!]!.won).toBe(truth === 1);
    const tie = go(e, s, [mv(jury[0]!, { verdict: 1 }), mv(jury[1]!, { verdict: 0 })]).outcome!; expect(tie.results[who(s, "defense")]!.won).toBe(true);
  });
});

describe("La Guerre des détectives", () => {
  const e = E("la-guerre-des-detectives");
  it("ce qu'une agence trouve reste chez elle, sauf écoute", () => {
    let s = start<GuerreState>(e, 4); const r = go(e, s, [mv(0, { piste: 0 }), mv(1, { tap: true })]); s = r.state; type W = { clues: unknown[]; sides: { clues: number }[] };
    expect(V<W>(e, s, 2).clues).toHaveLength(1); expect(V<W>(e, s, 1).clues).toHaveLength(0); expect(V<W>(e, s, null).clues).toHaveLength(0); expect(r.events.find((x) => x.k === "indice")!.to).toEqual([0, 2]); expect(r.events.some((x) => x.k === "ecoute-vide")).toBe(true);
    s = go(e, s, [mv(1, { tap: true })]).state; expect(V<W>(e, s, 3).clues).toEqual(V<W>(e, s, 0).clues);
  });
  it("une bonne arrestation boucle l'affaire et en ouvre une autre ; deux mauvaises la donnent à l'adversaire", () => {
    const s = start<GuerreState>(e, 4), a = go(e, s, [mv(0, { arrest: s.culprit })]); expect(a.outcome).toBeNull(); expect(a.state.sides.map((x) => x.won)).toEqual([1, 0]); expect(a.state.affair).toBe(2); expect(a.state.sides[1]!.clues).toEqual([]);
    const wrong = s.suspects.map((_, i) => i).filter((i) => i !== s.culprit); let b = go(e, s, [mv(1, { arrest: wrong[0] })]).state; expect(b.sides[1]!.warrants).toBe(1); expect(() => e.check(b, 1, { arrest: wrong[0] })).toThrow(RuleError); b = go(e, b, [mv(3, { arrest: wrong[1] })]).state; expect(b.sides.map((x) => x.won)).toEqual([1, 0]); expect(b.affair).toBe(2);
  });
  it("la première agence à trois affaires gagne", () => { let s = start<GuerreState>(e, 2), out = null; for (let i = 0; i < 3 && !out; i++) { const r = go(e, s, [mv(1, { arrest: s.culprit })]); s = r.state; out = r.outcome; } expect(out!.results.map((x) => x.won)).toEqual([false, true]); expect(out!.reason).toBe("agence-1"); });
});
