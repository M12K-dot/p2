/** Le Bureau des Ombres, neuf autres modes : la règle propre de chacun, ses secrets, ses fins. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { RuleError, engineOf, type Engine, type Move } from "../src/univers";
import { CHAPTERS, PROOFS, ROADS, SPOTS } from "../src/univers/bureau-des-ombres/affaire";
import { plainOf, type CodeState, type CodeView } from "../src/univers/bureau-des-ombres/code";
import type { ConfidentielState, ConfidentielView } from "../src/univers/bureau-des-ombres/confidentiel";
import { near, type CourseState, type CourseView } from "../src/univers/bureau-des-ombres/course";
import type { DernierState, DernierView } from "../src/univers/bureau-des-ombres/dernier";
import type { DossierState, DossierView } from "../src/univers/bureau-des-ombres/dossier";
import { FLAWS, type FauxState, type FauxView } from "../src/univers/bureau-des-ombres/faux";
import { holds, impossible, type ImpossibleState, type ImpossibleView } from "../src/univers/bureau-des-ombres/impossible";
import { agrees, type InfiltreState, type InfiltreView } from "../src/univers/bureau-des-ombres/infiltre";
import { NATURE, type PresseState, type PresseView } from "../src/univers/bureau-des-ombres/presse";
import { TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("bureau-des-ombres", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; week?: number } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: o.week ?? 1 }) as S;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const go = <S>(e: Engine, s: S, moves: Move<unknown>[]) => { const r = e.resolve(s, moves.map((m) => ({ ...m, choice: e.check(s, m.seat, m.choice) })), new Rng(9)); return { ...r, state: r.state as S }; };
const V = <T>(e: Engine, s: unknown, seat: number | null = 0) => e.view(s, seat) as T;
const no = (e: Engine, s: unknown, seat: number, ...bad: unknown[]) => { for (const b of bad) expect(() => e.check(s, seat, b), JSON.stringify(b)).toThrow(RuleError); };

describe("Les Informations confidentielles", () => {
  const e = E("les-informations-confidentielles");
  it("les fiches réunies ne laissent qu'une réponse par question, et personne ne les a toutes", () => {
    for (let seed = 1; seed < 60; seed++) for (const n of [2, 4, 12]) { const s = start<ConfidentielState>(e, n, { seed }); s.truth.forEach((t, d) => { const out = new Set(s.hands.flat().filter((f) => f.d === d).map((f) => f.v)); expect([...out].sort()).toEqual([0, 1, 2, 3, 4].filter((v) => v !== t)); }); for (const h of s.hands) { expect(h.length).toBeGreaterThanOrEqual(3); expect(new Set(h.map((f) => `${f.d}${f.v}`)).size).toBe(h.length); } }
  });
  it("une fiche reste secrète jusqu'à ce qu'on la déclasse ; une confidence ne va qu'à qui demande", () => {
    const s = start<ConfidentielState>(e, 4), d = s.hands[0]![0]!.d, n = s.hands[0]!.filter((f) => f.d === d).length; expect(V<ConfidentielView>(e, s, 1).known).toEqual([]); expect(V<ConfidentielView>(e, s, null)).toMatchObject({ mine: [], known: [], truth: null });
    const r = go(e, s, [mv(0, { share: d })]).state; for (const i of [1, 2, 3]) expect(V<ConfidentielView>(e, r, i).known.length).toBeLessThanOrEqual(n); no(e, r, 0, { share: d }, { ask: 0, d: 0 }, { ask: 1, d: 9 });
    const q = go(e, s, [mv(1, { ask: 0, d })]), mine = V<ConfidentielView>(e, q.state, 1).known; expect(mine.every((k) => k.from === 0 && k.d === d)).toBe(true); expect(V<ConfidentielView>(e, q.state, 2).known).toEqual([]); expect(q.events.every((x) => x.to?.join() === "1")).toBe(true);
    expect(go(e, s, [mv(0, { share: d }, 0)]).state.known.flat()).toEqual([]);
  });
  it("cloisons : seuls les voisins lisent, mais ils peuvent faire suivre", () => { const s = start<ConfidentielState>(e, 5, { variant: "cloisons" }), d = s.hands[0]![0]!.d, r = go(e, s, [mv(0, { share: d })]); expect([...new Set(r.events.flatMap((x) => x.to ?? []))].sort()).toEqual([0, 1, 4]); expect(r.state.known[2]).toEqual([]); expect(() => e.check(r.state, 0, { share: d })).not.toThrow(); });
  it("plus de la moitié de bonnes solutions, sinon le dossier reste éparpillé", () => {
    let s = start<ConfidentielState>(e, 4); while (s.round <= s.rounds) s = go(e, s, []).state; const bad = s.truth.map((t) => (t + 1) % 5); no(e, s, 0, { share: 0 }, { solve: [0] });
    const end = (k: number) => go(e, s, [0, 1, 2, 3].map((i) => mv(i, { solve: i < k ? s.truth : bad }))).outcome!; expect(end(2).won).toBe(false); expect(end(3).results.map((x) => [x.won, x.stars])).toEqual([[true, 2], [true, 2], [true, 2], [true, 1]]); expect(end(4).results[0]!.stars).toBe(3);
  });
});

describe("Le Faux coupable", () => {
  const e = E("le-faux-coupable");
  it("chaque étape a des phrases solides et des erreurs, et un rapport n'a qu'une erreur", () => {
    for (const row of FLAWS) { expect(row.filter((x) => x === null)).toHaveLength(3); } expect(new Set(FLAWS.flat().filter((x) => x !== null)).size).toBe(5);
    for (let seed = 1; seed < 80; seed++) { const s = start<FauxState>(e, 1, { seed }); for (const p of s.reports) { expect(p.lines.map((l, k) => FLAWS[k]![l]).filter((x) => x !== null)).toEqual([p.kind]); } expect(new Set(s.reports.map((p) => p.kind)).size).toBe(3); }
  });
  it("examiner dit si une étape tient ; rien d'autre ne trahit l'erreur", () => {
    const s = start<FauxState>(e, 2), rep = s.reports[0]!, v = V<FauxView>(e, s); expect(v.truth).toBeNull(); expect(JSON.stringify(v)).not.toMatch(/"bad"|"kind":\d/); const ok = (rep.bad + 1) % 6, r = go(e, s, [mv(0, { examine: rep.bad }), mv(1, { examine: ok })]).state;
    expect(V<FauxView>(e, r, 0).notes[rep.bad]).toBe(false); expect(V<FauxView>(e, r, 1).notes[ok]).toBe(true); expect(V<FauxView>(e, r, 1).notes[rep.bad]).toBeNull(); no(e, r, 0, { examine: rep.bad }, { denounce: 7, kind: 0 });
  });
  it("il faut la bonne étape et le bon genre ; trois mauvaises étapes ruinent la crédibilité", () => {
    let s = start<FauxState>(e, 2); const rep = s.reports[0]!, near = go(e, s, [mv(0, { denounce: rep.bad, kind: (rep.kind + 1) % 5 })]).state; expect(near.desks[0]).toMatchObject({ at: 0, trust: 3 }); expect(near.desks[0]!.notes[rep.bad]).toBe(false);
    s = go(e, s, [mv(0, { denounce: rep.bad, kind: rep.kind })]).state; expect(s.desks[0]).toMatchObject({ at: 1, trust: 3 }); let t = start<FauxState>(e, 1); for (const k of [0, 1, 2, 3, 4, 5].filter((x) => x !== t.reports[0]!.bad).slice(0, 3)) { const r = go(e, t, [mv(0, { denounce: k, kind: 0 })]); t = r.state; if (r.outcome) expect(r.outcome.reason).toBe("innocent-accuse"); } expect(t.desks[0]!.out).toBe(true);
  });
  it("à l'œil : pas d'examen, une crédibilité de plus ; corriger tous les rapports gagne", () => { let s = start<FauxState>(e, 1, { variant: "a-l-oeil" }), out = null; no(e, s, 0, { examine: 0 }); expect(s.desks[0]!.trust).toBe(4); for (const p of s.reports) { const r = go(e, s, [mv(0, { denounce: p.bad, kind: p.kind })]); s = r.state; out = r.outcome; } expect(out!.results[0]).toMatchObject({ won: true, stars: 3 }); });
});

describe("Le Dossier incomplet", () => {
  const e = E("le-dossier-incomplet");
  it("les pages se suivent, chaque trou a une seule bonne feuille, chaque faux ne cloche que par un détail", () => {
    for (let seed = 1; seed < 120; seed++) { const s = start<DossierState>(e, 1, { seed, short: seed % 2 === 0 }); s.pages.slice(1).forEach((p, i) => expect(p.a).toEqual(s.pages[i]!.b)); s.key.forEach((k, i) => expect(s.loose[k]).toEqual(s.pages[s.holes[i]!])); expect(new Set(s.loose.map((p) => JSON.stringify(p))).size).toBe(s.loose.length);
      for (const [i, p] of s.loose.entries()) if (!s.key.includes(i)) expect(Math.min(...s.pages.map((q) => [...q.a, ...q.b].filter((x, k) => x !== [...p.a, ...p.b][k]).length))).toBe(1); }
  });
  it("une page tient ou casse, et l'on apprend quel détail ; les trous ne sont pas envoyés", () => {
    const s = start<DossierState>(e, 2), v = V<DossierView>(e, s), bad = s.loose.findIndex((_, i) => !s.key.includes(i)); expect(v.pages.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0)).toEqual(s.holes); expect(v.key).toBeNull();
    const r = go(e, s, [mv(0, { slot: 0, page: s.key[0] }), mv(1, { slot: 0, page: bad })]); expect(V<DossierView>(e, r.state, 0).holes[0]!.put).toBe(s.key[0]); expect(V<DossierView>(e, r.state, 1).tried).toHaveLength(1); expect([0, 1, 2]).toContain(r.events.find((x) => x.k === "page-casse")!.n); no(e, r.state, 0, { slot: 0, page: 1 }, { slot: 1, page: s.key[0] }); no(e, r.state, 1, { slot: 0, page: bad });
  });
  it("brûlé : un détail manque sur chaque page restante, jamais rendu avant la fin ; relier tout gagne", () => {
    let s = start<DossierState>(e, 1, { variant: "brule" }), out = null; const v = V<DossierView>(e, s); for (const p of v.pages) if (p) expect([...p.a, ...p.b].filter((x) => x === null)).toHaveLength(1);
    for (const [slot, page] of s.key.entries()) { const r = go(e, s, [mv(0, { slot, page })]); s = r.state; out = r.outcome; } expect(out!.results[0]).toMatchObject({ won: true, stars: 3 });
  });
});

describe("La Course aux preuves", () => {
  const e = E("la-course-aux-preuves");
  it("tous les lieux se rejoignent, et on ne marche que d'un lieu à son voisin", () => {
    const seen = new Set([0]); for (const x of seen) for (const y of near(x)) seen.add(y); expect(seen.size).toBe(SPOTS.length); expect(new Set(ROADS.map((r) => [...r].sort().join())).size).toBe(ROADS.length);
    const s = start<CourseState>(e, 2), far = SPOTS.findIndex((_, i) => i !== s.at[0] && !near(s.at[0]!).includes(i)); no(e, s, 0, { go: far }, { go: 99 }); expect(() => e.check(s, 0, { go: s.at[0] })).not.toThrow();
  });
  it("fouiller rapporte une preuve ; au même endroit, la meilleure réponse passe devant ; les scellés tiennent une manche", () => {
    const s = start<CourseState>(e, 4); s.at = [2, 2, 0, 0]; s.stock = SPOTS.map((_, i) => (i === 2 ? [1] : [])); const r = go(e, s, [mv(0, { go: 2 }, 0.7), mv(1, { go: 2 }, 1)]); expect(r.state.held.map((h) => h[1])).toEqual([0, 1]); expect(r.events.some((x) => x.k === "deja-vide" && x.s === 0)).toBe(true);
    s.stock[2] = [1, 3]; const t = go(e, s, [mv(0, { seal: true })]).state; expect(V<CourseView>(e, t, 1).spots[2]!.shut).toBe(0); const u = go(e, t, [mv(1, { go: 2 })]); expect(u.events.some((x) => x.k === "sous-scelles")).toBe(true); expect(u.state.held[1]).toEqual([0, 0, 0, 0, 0]); expect(go(e, u.state, [mv(1, { go: 2 })]).state.held[1].reduce((a, b) => a + b)).toBe(1);
  });
  it("une série complète vaut sa prime, et l'agence la plus riche gagne", () => { const s = start<CourseState>(e, 2); s.round = s.rounds; s.held = [[1, 1, 1, 1, 0], [2, 2, 2, 0, 0]]; s.stock[s.at[0]!] = [4]; const r = go(e, s, [mv(0, { go: s.at[0] })]); expect(r.events.some((x) => x.k === "serie")).toBe(true); expect(V<CourseView>(e, r.state).sides.map((x) => x.score)).toEqual([16, 12]); expect(r.outcome!.reason).toBe("course-0"); expect(PROOFS).toBe(5); });
  it("nuit : on ne voit que chez soi et chez ses voisins", () => { const s = start<CourseState>(e, 2, { variant: "nuit" }), v = V<CourseView>(e, s); expect(v.spots.map((x, i) => (x.stock ? i : -1)).filter((i) => i >= 0)).toEqual([s.at[0]!, ...near(s.at[0]!)].sort((a, b) => a - b)); expect(V<CourseView>(e, s, null).spots.every((x) => x.stock === null)).toBe(true); });
});

describe("Le Code secret", () => {
  const e = E("le-code-secret");
  it("le navigateur ne reçoit que des nombres et les lettres gagnées, dans les deux langues", () => {
    for (let seed = 1; seed < 40; seed++) { const s = start<CodeState>(e, 2, { seed }), v = V<CodeView>(e, s); for (const l of ["fr", "en"] as const) { expect(v.signs[l].every((x) => x === null || x.c === null)).toBe(true); expect(v.keys.reduce((n, k) => n + k.gives[l], 0)).toBe(plainOf(s.sheets[l].text).length); expect(v.keys.every((k) => k.gives[l] > 0)).toBe(true); } expect(v.plain).toBeNull(); expect(JSON.stringify(v)).not.toContain(s.sheets.fr.text); }
    const s = start<CodeState>(e, 2), r = go(e, s, [mv(0, { key: 1 })]).state, n = V<CodeView>(e, s).keys[1]!.gives.fr; expect(V<CodeView>(e, r).signs.fr.filter((x) => x?.c).length).toBe(n); expect(V<CodeView>(e, r, 1).signs.fr.some((x) => x?.c)).toBe(false); no(e, r, 0, { key: 1 }, { key: 9 }, { solve: "" }, { solve: "a".repeat(200) });
  });
  it("on déchiffre dans l'une ou l'autre langue, sans se soucier des accents ; trois erreurs effacent l'encre", () => {
    const s = start<CodeState>(e, 3), ok = go(e, s, [mv(0, { solve: s.sheets.fr.text.toLowerCase().replace(/e/g, "é") }), mv(1, { solve: s.sheets.en.text }), mv(2, { solve: "le chat" })]); expect(ok.state.desks.map((d) => d.done)).toEqual([1, 1, null]); expect(V<CodeView>(e, ok.state, 2).wrong).toEqual(["le chat"]); expect(V<CodeView>(e, ok.state, 2).signs.fr.some((x) => x?.c)).toBe(false);
    let t = ok.state, r = go(e, t, [mv(2, { solve: "non non" })]); t = r.state; r = go(e, t, [mv(2, { solve: "toujours pas" })]); expect(r.outcome!.results.map((x) => [x.won, x.stars])).toEqual([[true, 3], [true, 3], [false, 0]]);
  });
  it("sans espaces : la découpe des mots n'est pas donnée ; à la dernière manche, il faut écrire", () => { const s = start<CodeState>(e, 1, { variant: "sans-espaces" }); expect(V<CodeView>(e, s).signs.fr).not.toContain(null); s.round = s.rounds; no(e, s, 0, { key: 0 }); });
});

describe("L'Infiltré", () => {
  const e = E("l-infiltre");
  it("les loyaux disent vrai, l'infiltré penche vers son leurre, et personne d'autre ne le sait", () => {
    let lies = 0; for (let seed = 1; seed < 60; seed++) { const s = start<InfiltreState>(e, 5, { seed }), [a, b] = [0, 1, 2, 3, 4].filter((i) => i !== s.spy) as [number, number], r = go(e, s, [mv(a, { consult: b }), mv(b, { consult: s.spy }), mv(s.spy, { lure: s.lure })]); expect(agrees(r.state.tips[a]![0]!, s.den)).toBe(true); expect(agrees(r.state.tips[b]![0]!, s.lure)).toBe(true); lies += Number(!agrees(r.state.tips[b]![0]!, s.den));
      const v = V<InfiltreView>(e, r.state, a); expect([v.mine, v.secret, v.den, v.spy, v.lure]).toEqual(["loyal", null, null, null, null]); expect(V<InfiltreView>(e, r.state, null)).toMatchObject({ mine: null, secret: null, tips: [] }); expect(V<InfiltreView>(e, s, s.spy).secret).toEqual({ den: s.den, lure: s.lure }); expect(r.events.filter((x) => x.k.startsWith("leurre")).every((x) => x.to?.join() === String(s.spy))).toBe(true); }
    expect(lies).toBe(59);
  });
  it("s'il se trouble, il laisse échapper la vérité", () => { const s = start<InfiltreState>(e, 5), a = (s.spy + 1) % 5, r = go(e, s, [mv(a, { consult: s.spy }), mv(s.spy, { lure: s.lure }, 0)]).state; expect(agrees(r.tips[a]![0]!, s.den)).toBe(true); no(e, s, s.spy, { consult: a }, { lure: s.den }); no(e, s, a, { consult: a }, { lure: 3 }); });
  it("l'équipe fouille la case la plus montrée ; en cas d'égalité, l'infiltré file", () => {
    let s = start<InfiltreState>(e, 5, { short: true }); while (s.round <= s.rounds) s = go(e, s, []).state; const loyal = [0, 1, 2, 3, 4].filter((i) => i !== s.spy), miss = [0, 1, 2, 3].map((k) => (s.den + 1 + k) % 25); expect(e.active(s, s.spy)).toBe(false);
    const end = (cells: number[]) => go(e, s, loyal.map((i, k) => mv(i, { cell: cells[k], face: s.spy }))).outcome!; const a = end([s.den, s.den, miss[0]!, miss[1]!]); expect(a.won).toBe(true); expect(a.results[s.spy]!.won).toBe(false); expect(a.results[loyal[0]!]!.stars).toBe(3); expect(a.results[loyal[2]!]!.stars).toBe(1); const b = end([s.den, s.den, miss[0]!, miss[0]!]); expect(b.won).toBe(false); expect(b.results[s.spy]!.won).toBe(true); no(e, s, loyal[0]!, { cell: 3, face: loyal[0] }, { cell: 40, face: s.spy });
  });
});

describe("La Conférence de presse", () => {
  const e = E("la-conference-de-presse");
  it("autant de phrases de chaque sorte, aucune répétée dans une partie, et leur nature n'est montrée qu'après", () => {
    expect([0, 1, 2].map((n) => NATURE.filter((x) => x === n).length)).toEqual([15, 15, 15]); for (let seed = 1; seed < 40; seed++) for (const variant of e.variants) { const s = start<PresseState>(e, 1, { seed, variant }), all = s.program.flat(); expect(new Set(all).size).toBe(all.length); expect(JSON.stringify(V(e, s))).not.toContain("nature"); }
    const s = start<PresseState>(e, 2), sort = s.program[0]!.map((l) => NATURE[l]), r = go(e, s, [mv(0, { mic: 0, sort }), mv(1, { mic: 1, sort }, 0)]).state; expect(V<PresseView>(e, r).past).toHaveLength(3); expect(V<PresseView>(e, r).trust).toBe(9); expect(V<PresseView>(e, r, 1)).toMatchObject({ past: [], trust: 6 });
  });
  it("mal classer coûte plus que bien classer ne rapporte ; vérifier ne risque rien ; la salle peut se vider", () => {
    let s = start<PresseState>(e, 2); const wrong = () => s.program[s.round - 1]!.map((l) => (NATURE[l]! + 1) % 3); s = go(e, s, [mv(0, { mic: 0, sort: wrong() }), mv(1, { mic: 0, sort: [3, 3, 3] })]).state; expect(s.desks.map((d) => [d.trust, d.out])).toEqual([[0, true], [6, false]]); expect(e.active(s, 0)).toBe(false); no(e, s, 1, { mic: 0, sort: [0, 1] }, { mic: 4, sort: [0, 1, 2] }, { mic: 0, sort: [0, 1, 4] });
    let t = start<PresseState>(e, 1), out = null; while (!out) { const r = go(e, t, [mv(0, { mic: 0, sort: t.program[t.round - 1]!.map((l) => NATURE[l]) })]); t = r.state; out = r.outcome; } expect(out.results[0]).toMatchObject({ won: true, stars: 3 });
  });
});

describe("Le Dernier détective", () => {
  const e = E("le-dernier-detective");
  it("une mauvaise accusation élimine ; l'éliminé continue, et ses indices servent à tous", () => {
    const s = start<DernierState>(e, 4), wrong = s.suspects.findIndex((_, i) => i !== s.culprit), a = go(e, s, [mv(0, { accuse: wrong }), mv(1, { piste: 0 })]).state; expect(a.desks[0]!.alive).toBe(false); expect(V<DernierView>(e, a, 1).clues).toHaveLength(1); expect(V<DernierView>(e, a, 2).clues).toHaveLength(0); expect(e.active(a, 0)).toBe(true); no(e, a, 0, { accuse: 1 }); no(e, a, 1, { piste: 0 });
    const b = go(e, a, [mv(0, { piste: 1 })]).state; for (const i of [1, 2, 3, null]) expect(V<DernierView>(e, b, i).shared).toHaveLength(1); expect(b.desks[0]!.points).toBeGreaterThan(0);
  });
  it("l'affaire suivante a un suspect de plus et un tableau neuf ; deux retards éliminent", () => {
    let s = start<DernierState>(e, 3); const n = s.suspects.length; s = go(e, s, [mv(0, { accuse: s.culprit })]).state; expect(s.desks[0]!.done).toBe(true); while (s.affair === 1) s = go(e, s, []).state; expect(s.suspects).toHaveLength(n + 1); expect(s.last).not.toBeNull(); expect(s.desks.map((d) => [d.late, d.done])).toEqual([[0, false], [1, false], [1, false]]);
    let out = null; s = go(e, s, [mv(0, { accuse: s.culprit })]).state; while (!out) { const r = go(e, s, []); s = r.state; out = r.outcome; } expect(out.results.map((x) => x.won)).toEqual([true, false, false]); expect(out.reason).toBe("dernier-debout");
  });
  it("si tout le monde tombe, personne ne gagne", () => { const s = start<DernierState>(e, 2), wrong = s.suspects.findIndex((_, i) => i !== s.culprit), r = go(e, s, [mv(0, { accuse: wrong }), mv(1, { accuse: wrong })]); expect(r.outcome).toMatchObject({ won: false, reason: "tous-tombes" }); });
});

describe("Le Cas impossible", () => {
  const e = E("le-cas-impossible");
  const every = (n: number): number[][] => (n === 1 ? [[0]] : every(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
  it("les indices sont vrais et ne laissent qu'un tableau, à chaque chapitre", () => {
    for (let week = 0; week < 8; week++) for (let seed = 1; seed <= 4; seed++) { const s = start<ImpossibleState>(e, 1, { seed, week, short: seed === 4 }), p = every(s.who.length); let n = 0; for (const a of p) for (const b of p) for (const c of s.grid.length === 3 ? p : [null]) if (s.clues.every((l) => holds(c ? [a, b, c] : [a, b], l))) n++; expect(n).toBe(1); expect(s.clues.every((l) => holds(s.grid, l))).toBe(true); expect(s.rounds).toBeGreaterThan(s.clues.length); }
  });
  it("la saison garde ses personnes quatre semaines, puis change ; un sceau par chapitre", () => { const at = (week: number, seed = 1) => start<ImpossibleState>(e, 1, { week, seed }); expect(CHAPTERS).toBe(4); expect(at(9).who).toEqual(at(10, 7).who); expect(at(9).chapter).toBe(1); expect(at(12).season).toBe(3); expect(new Set([0, 4, 8, 12, 16].map((w) => at(w + 1).who.join())).size).toBeGreaterThan(3); expect(impossible.trophy!(at(9))).toBe("cas-2-1"); });
  it("un indice ouvert est lu par toute la table ; un tableau faux dit combien de cases sont justes", () => {
    const s = start<ImpossibleState>(e, 2), r = go(e, s, [mv(0, { open: 0 })]).state; for (const i of [0, 1]) expect(V<ImpossibleView>(e, r, i).clues.filter((c) => c.link)).toHaveLength(1); expect(V<ImpossibleView>(e, r).grid).toBeNull(); no(e, r, 1, { open: 0 }, { solve: s.grid.map((x) => x.map(() => 0)) }, { solve: [] });
    const bad = s.grid.map((x, c) => (c ? x : [x[1]!, x[0]!, ...x.slice(2)])), cells = s.grid.length * s.who.length; const f = go(e, r, [mv(1, { solve: bad })]); expect(f.events.find((x) => x.k === "tableau-faux")).toMatchObject({ n: cells - 2, t: cells, to: [1] }); const g = go(e, f.state, [mv(0, { solve: s.grid }), mv(1, { solve: bad })]); expect(g.outcome!.results.map((x) => x.won)).toEqual([true, false]);
  });
});
