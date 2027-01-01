/** Six sur le Terrain : la règle propre de chacun des quinze modes, ses secrets, ses fins, et la règle du raté. */
import { describe, expect, it } from "vitest";
import { ARCADE_KEYS, GENERATORS, Rng, RuleError, engineOf, generate, grade, holdBack, isGeneratorKey, six, type Engine, type Enonce, type Move, type Passe } from "../src/index";
import { VAUT_PASSE, arrete, decrit, etapes, restent, utiles, valeur } from "../src/univers/six-sur-le-terrain/client";
import { coachDe } from "../src/univers/six-sur-le-terrain/coach";
import { vaguesPour } from "../src/univers/six-sur-le-terrain/synchro";
import { TOPICS, enonces } from "./univers-sim";

type Any = Record<string, unknown>;
const E = (m: six.SixMode) => engineOf(six.SIX, m)!;
const start = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object; bots?: boolean; passe?: Passe; enonces?: Enonce[] } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: !!o.bots && i > 0, skill: 0.7, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, enonces: o.enonces ?? enonces(99), ...(o.passe ? { passe: o.passe } : {}) }) as Any;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const go = (e: Engine, s: unknown, ...moves: Move<unknown>[]) => { const r = e.resolve(s, moves.map((m) => ({ ...m, choice: e.check(s, m.seat, m.choice) })), new Rng(9)); return { s: r.state as Any, ev: r.events, out: r.outcome, k: r.events.map((x) => x.k) }; };
const V = <T>(e: Engine, s: unknown, i: number | null = 0) => e.view(s, i) as T;
const no = (e: Engine, s: unknown, i: number, ...bad: unknown[]) => { for (const b of bad) expect(() => e.check(s, i, b), JSON.stringify(b)).toThrow(RuleError); };
const J = (x: unknown) => JSON.parse(JSON.stringify(x)) as Any;

describe.each(Object.entries(six.SIX_ENGINES))("%s", (_, e) => {
  const n = 7, turn = (s: unknown, r: Rng) => Array.from({ length: n }, (_x, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, e.bot(s, i, r))));
  /** L'état sans ce qui n'appartient qu'à `i`. */
  const others = (s: unknown, i: number) => JSON.parse(JSON.stringify(s, (_k, v: unknown) => (Array.isArray(v) && v.length === n ? v.map((x: unknown, at) => (at === i ? "" : x)) : v))) as Any;
  it.each([...e.variants])("%s : rater ou se taire revient au même pour les autres, et ne rapporte rien", (variant) => {
    let seen = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const r = new Rng(seed); let s = start(e, n, { seed, variant });
      for (let t = 0; t < 40; t++) {
        const all = turn(s, r);
        for (const m of all) {
          if (!e.demand(s, m.seat, m.choice)) continue; seen++;
          const bad = e.resolve(s, all.map((x) => (x === m ? { ...x, score: 0.5, strength: 0.5 } : x)), new Rng(4)), none = e.resolve(s, all.map((x) => (x === m ? { ...x, choice: null, score: 0, strength: 0 } : x)), new Rng(4));
          expect(others(bad.state, m.seat)).toEqual(others(none.state, m.seat));
          expect((J(bad.state).apport as number[])[m.seat]).toBeLessThanOrEqual((J(none.state).apport as number[])[m.seat]!);
          const known = new Set(none.events.map((x) => JSON.stringify(x))); for (const x of bad.events) if (!known.has(JSON.stringify(x))) { expect(x.s, x.k).toBe(m.seat); expect(["rate", "entre"]).toContain(x.k); }
        }
        const o = e.resolve(s, all, r); s = o.state as Any; if (o.outcome) break;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("tout le monde rate : aucun point, nulle part, et personne ne gagne", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 6; seed++) {
      const r = new Rng(seed); let s = start(e, 6, { seed, variant }), out = null; const debut = J(s);
      for (let t = 0; t < 60 && !out; t++) { const o = e.resolve(s, Array.from({ length: 6 }, (_x, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, e.demand(s, i, c) ? 0.5 : 1); }), r); s = o.state as Any; out = o.outcome; for (const k of ["score", "hauteur", "nous"]) if (k in debut) expect(s[k]).toEqual(debut[k]); }
      expect(out!.results.every((x) => !x.won && x.stars === 0)).toBe(true);
    }
  });
  it("des guerriers infaillibles ne font rien gagner à l'élève qui rate toujours", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 8; seed++) {
      const size = Math.min(e.seats.max, 6), r = new Rng(seed); let s = start(e, size, { seed, variant, bots: true }), out = null; const who = Array.from({ length: size }, (_x, i) => ({ student: !i, real: !i, team: e.teams ? i % 2 : 0 }));
      for (let t = 0; t < 60 && !out; t++) { const o = e.resolve(s, holdBack(e, s, Array.from({ length: size }, (_x, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, i || !e.demand(s, i, c) ? 1 : 0); }), who).moves, r); s = o.state as Any; out = o.outcome; }
      const me = out!.results.find((x) => x.seat === 0)!; expect(me.won).toBe(false); expect(me.stars).toBe(0);
    }
  });
  it("la vue ne trahit rien, et un spectateur n'a pas de main", () => {
    for (const variant of e.variants) { let s = start(e, 6, { variant }); for (let t = 0; t < 3; t++) { for (const i of [0, 1, null]) { const v = JSON.stringify(e.view(s, i)); expect(v).not.toMatch(/"(eleves|skill|graine|pool)":/); expect(v).not.toMatch(/"t\d"/); } s = e.resolve(s, Array.from({ length: 6 }, (_x, i) => i).map((i) => mv(i, e.check(s, i, e.bot(s, i, new Rng(i + 1))))), new Rng(2)).state as Any; } }
  });
  it("un camp sans élève attend son capitaine, comme celui d'un élève attend l'élève", () => {
    if (!e.teams) return;
    for (let seed = 1; seed <= 5; seed++) { const r = new Rng(seed); let s = start(e, 6, { seed, bots: true }); for (let t = 0; t < 5; t++) { const all = Array.from({ length: 6 }, (_x, i) => i).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, i === 1 && e.demand(s, i, c) ? 0 : 1); }), o = e.resolve(s, all, r); if (e.demand(s, 1, all[1]!.choice)) for (const x of o.events) if (x.s !== undefined && x.s % 2 === 1) expect(["rate", "poste", "couvre", "entre", "sol", "conseil", "bon-conseil", "reste"]).toContain(x.k); s = o.state as Any; if (o.outcome) break; } }
  });
});

describe("Les Six Rôles", () => {
  const e = E("les-six-roles"); type W = six.RolesView;
  const poses = () => go(e, start(e, 12), ...Array.from({ length: 12 }, (_, i) => mv(i, { poste: Math.floor(i / 2) }))).s;
  it("six postes par équipe, une façon de répondre chacun ; une place prise laisse la suivante", () => {
    const s = poses(); expect(s.poste).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    const d = go(e, start(e, 12), ...Array.from({ length: 12 }, (_, i) => mv(i, { poste: 2 }))).s.poste as number[]; for (const t of [0, 1]) expect(d.filter((_, i) => i % 2 === t).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    for (let seed = 1; seed < 30; seed++) { const v = V<W>(e, start(e, 12, { seed })); expect(v.postes.map((p) => p.forme).slice(0, 5)).toEqual(["calculer", "ranger", "ordonner", "regler", "construire"]); }
  });
  it("le service passe si le libéro rate, pas s'il réussit ; oser l'emporte sur un libéro prudent", () => { const s = poses(); expect(go(e, s, mv(0, { ose: false })).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, { ose: false }), mv(3, { ose: false })).s.score).toEqual([0, 0]); expect(go(e, s, mv(0, { ose: true }), mv(3, { ose: false })).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, { ose: false }), mv(3, { ose: false }, 0)).s.score).toEqual([1, 0]); });
  it("l'attaque additionne pointu et passeur contre central et receveur ; le bloc ne marque que sur une attaque réussie", () => { const s = poses(); expect(go(e, s, mv(10, { ose: false })).s.score).toEqual([2, 0]); expect(go(e, s, mv(10, { ose: false }), mv(7, { ose: false })).s.score).toEqual([0, 1]); expect(go(e, s, mv(10, { ose: false }), mv(4, { ose: false }), mv(7, { ose: false })).s.score).toEqual([2, 0]); expect(go(e, s, mv(10, { ose: false }, 0), mv(7, { ose: false }), mv(9, { ose: false })).s.score).toEqual([0, 0]); });
  it("le pointu a toujours une question plus dure, et oser la durcit encore ; on rechoisit à la mi-temps", () => { let s = poses(); expect([e.demand(s, 0, { ose: false })!.difficulty, e.demand(s, 10, { ose: false })!.difficulty, e.demand(s, 10, { ose: true })!.difficulty]).toEqual([1, 2, 3]); const mi = V<W>(e, s).mi; while (V<W>(e, s).round < mi) s = go(e, s).s; expect(V<W>(e, s).phase).toBe("postes"); no(e, s, 0, { ose: true }); });
});

describe("La Passe décisive", () => {
  const e = E("la-passe-decisive"); type W = six.PasseView;
  const jeu = () => go(e, start(e, 4), mv(0, { coeur: 1 }), mv(1, { coeur: 2 })).s;
  it("ma réponse juste envoie le sujet et la hauteur ; ratée, l'autre joue un ballon de secours", () => {
    const s = jeu(), r = go(e, s, mv(0, { sujet: 1, hauteur: 1 }), mv(1, { sujet: 0, hauteur: 0 }, 0)), v = V<W>(e, r.s, 1), sent = V<W>(e, s, 0).menu[1]!;
    expect(v.recu).toMatchObject({ topic: sent.topic, hauteur: 1, vaut: VAUT_PASSE[1] + Number(sent.coeur) }); expect(V<W>(e, r.s, 0).recu).toMatchObject({ hauteur: null, vaut: 1 }); expect(e.demand(r.s, 1, { sujet: 0, hauteur: 0 })!.difficulty).toBe(2);
    const f = go(e, r.s, mv(1, { sujet: 0, hauteur: 0 })); expect((f.s.points as number[])[0]).toBe(1 + v.recu!.vaut);
  });
  it("sur le sujet de frappe de l'autre, la passe vaut un de plus", () => { for (let seed = 1; seed < 40; seed++) { const s = e.resolve(start(e, 2, { seed }), [mv(1, { coeur: 3 })], new Rng(seed)).state as Any, k = V<W>(e, s, 0).menu.findIndex((m) => m.coeur); if (k < 0) continue; expect(V<W>(e, go(e, s, mv(0, { sujet: k, hauteur: 0 })).s, 1).recu).toMatchObject({ coeur: true, vaut: 3 }); return; } throw new Error("jamais proposé"); });
  it("l'éclair demande un partenaire en rythme ; le sujet de frappe ne se dit qu'à la paire", () => { const a = start(e, 4), r = go(e, a, mv(0, { coeur: 1 })); expect(r.ev[0]!.to).toEqual([0, 1]); no(e, r.s, 0, { sujet: 0, hauteur: 2 }); const b = go(e, r.s, mv(1, { sujet: 0, hauteur: 0 })).s; expect(e.check(b, 0, { sujet: 0, hauteur: 2 })).toBeTruthy(); no(e, b, 1, { sujet: 0, hauteur: 2 }); expect(JSON.stringify(V(e, r.s, 2))).not.toContain("coeurs"); });
  it("filet haut : plus de passe haute", () => no(e, go(e, start(e, 2, { variant: "filet-haut" })).s, 0, { sujet: 0, hauteur: 0 }));
});

describe("La Combinaison", () => {
  const e = E("la-combinaison"); type W = six.CombinaisonView;
  it("l'ordre fait la valeur", () => { expect(valeur([1, 2, 4])).toBe(14); expect(valeur([0, 2, 4])).toBe(13); expect(valeur([4, 2, 1])).toBe(5); expect(etapes([0, 1, 4])).toEqual([3, 1, 6]); const all: number[] = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 5; c++) if (new Set([a, b, c]).size === 3) all.push(valeur([a, b, c])); expect(Math.max(...all)).toBe(14); expect(all.filter((x) => x >= 10).length).toBeGreaterThan(5); });
  it("un raté laisse la suite intacte ; au troisième geste elle part, et une suite déjà vue vaut moitié", () => {
    let s = start(e, 2); for (const g of [1, 2]) s = go(e, s, mv(0, { geste: g })).s; s = go(e, s, mv(0, { geste: 4 }, 0)).s; expect(V<W>(e, s).chaine).toEqual([1, 2]); no(e, s, 0, { geste: 1 }); s = go(e, s, mv(0, { geste: 4 })).s; expect(s.score).toEqual([14, 0]); expect(V<W>(e, s).chaine).toEqual([]); for (const g of [1, 2, 4]) s = go(e, s, mv(0, { geste: g })).s; expect(s.score).toEqual([21, 0]);
    const f = start(e, 2, { variant: "sans-repeter" }); f.jouees = [["124"], []]; f.chaine = [[1, 2], []]; expect(go(e, f, mv(0, { geste: 4 })).s.score).toEqual([0, 0]);
  });
  it("écho : deux équipiers, le même geste, au même échange", () => { const s = start(e, 4); expect(go(e, s, mv(0, { geste: 0 }), mv(2, { geste: 0 })).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, { geste: 0 }), mv(2, { geste: 0 }, 0)).s.score).toEqual([0, 0]); expect(go(e, s, mv(0, { geste: 0 }), mv(1, { geste: 0 })).s.score).toEqual([0, 0]); });
  it("à la dernière balle, une suite en cours compte ses gestes", () => { const s = start(e, 2); s.round = s.rounds; s.chaine = [[1, 2], []]; expect(go(e, s).s.score).toEqual([2, 0]); });
});

describe("Le Match multidisciplinaire", () => {
  const e = E("le-match-multidisciplinaire"); type W = six.MatieresView;
  const pose = (n = 12) => go(e, start(e, n), ...Array.from({ length: n }, (_, i) => mv(i, { matiere: Math.floor(i / 2) % 5 }))).s;
  it("une matière par zone, chacun la sienne, et ses questions n'en sortent pas", () => { const s = pose(), v = V<W>(e, s); expect(new Set(v.zones.map((z) => z.subject)).size).toBe(v.zones.length); for (let i = 0; i < 12; i++) expect(TOPICS.find((t) => t.id === e.demand(s, i, { garde: true })!.topic)!.subject).toBe(v.zones[v.tient[i]!]!.subject); });
  it("une attaque marque, sauf si la zone est gardée et que le gardien réussit ; un gardien ne relève qu'un ballon", () => { const s = pose(), z = V<W>(e, s).tient[1]!; expect(go(e, s, mv(0, { vise: z })).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, { vise: z }), mv(1, { garde: true })).s.score).toEqual([0, 1]); expect(go(e, s, mv(0, { vise: z }), mv(1, { garde: true }, 0)).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, { vise: z }), mv(2, { vise: z }), mv(1, { garde: true })).s.score).toEqual([1, 1]); expect(go(e, s, mv(0, { vise: z }, 0), mv(1, { garde: true })).s.score).toEqual([0, 0]); });
  it("une zone que personne ne couvre vaut double", () => { const s = pose(4), v = V<W>(e, s), libre = v.orphelines[1][0]!; expect(v.orphelines[1].length).toBe(3); expect(go(e, s, mv(0, { vise: libre })).s.score).toEqual([2, 0]); });
  it("une classe d'une seule matière joue par chapitres", () => { const s = e.setup({ seed: 2, seats: [0, 1].map((team) => ({ bot: false, skill: 0, team })), topics: TOPICS.slice(0, 2), rules: e.rules.parse({}), difficulty: 1, variant: "classique", short: true, week: 1 }); expect(V<W>(e, s).zones).toHaveLength(3); expect(V<W>(e, s).zones.every((z) => z.label)).toBe(true); });
});

describe("Le Remplacement", () => {
  const e = E("le-remplacement"); type W = six.RemplacementView;
  it("une balle vaut le souffle qui reste ; assis, on récupère ; à bout de souffle, la question durcit", () => { let s = start(e, 2); s.forts = []; for (const k of [1, 2, 3]) { s = go(e, s, mv(0, { joue: 0 })).s; expect(s.score).toEqual([[3], [5], [6]][k - 1]!.concat(0)); } expect(V<W>(e, s).banc.map((j) => j.souffle)).toEqual([0, 3, 3]); expect(V<W>(e, s).banc[0]).toMatchObject({ vaut: 1, dur: true }); expect(e.demand(s, 0, { joue: 0 })!.difficulty).toBe(2); });
  it("les changements sont comptés ; un raté ne coûte que le souffle du joueur, comme un silence", () => { let s = start(e, 2); s.forts = []; for (const k of [1, 0, 1, 0]) s = go(e, s, mv(0, { joue: k })).s; expect(V<W>(e, s).reste).toBe(0); no(e, s, 0, { joue: 1 }, { joue: 3 }); expect(e.check(s, 0, { joue: 0 })).toBeTruthy(); const a = go(e, s, mv(0, { joue: 0 }, 0)).s, b = go(e, s).s; expect(a.banc).toEqual(b.banc); });
  it("les temps forts sont annoncés, écartés, et doublent la balle", () => { for (let seed = 1; seed < 60; seed++) { const v = V<W>(e, start(e, 2, { seed })); expect(v.forts).toHaveLength(3); expect(v.forts[0]).toBeGreaterThan(1); v.forts.slice(1).forEach((x, k) => expect(x - v.forts[k]!).toBeGreaterThan(1)); } const s = start(e, 2); s.round = (s.forts as number[])[0]; expect(go(e, s, mv(0, { joue: 1 })).s.score).toEqual([6, 0]); });
});

describe("Le Service décisif", () => {
  const e = E("le-service-decisif"); type W = six.ServiceView; const c = (zone: number, risque: number, garde = 5) => ({ zone, risque, garde });
  it("le flottant passe toujours, le coupé craint sa zone, le canon sa colonne", () => { expect([arrete(0, 2, 2), arrete(1, 2, 2), arrete(1, 2, 5), arrete(2, 2, 5), arrete(2, 2, 4)]).toEqual([false, true, false, true, false]); const s = start(e, 2); expect(go(e, s, mv(0, c(1, 0)), mv(1, c(0, 0, 1), 1)).s.score).toEqual([1, 1]); expect(go(e, s, mv(0, c(1, 1)), mv(1, c(0, 0, 1))).s.score).toEqual([0, 2]); expect(go(e, s, mv(0, c(1, 1)), mv(1, c(0, 0, 4))).s.score).toEqual([2, 1]); expect(go(e, s, mv(0, c(1, 2)), mv(1, c(0, 0, 4))).s.score).toEqual([0, 2]); });
  it("une garde ne compte que si son joueur réussit, et n'arrête qu'un ballon", () => { const s = start(e, 4); expect(go(e, s, mv(0, c(1, 2)), mv(1, c(0, 0, 1), 0)).s.score).toEqual([4, 0]); expect(go(e, s, mv(0, c(1, 1)), mv(2, c(1, 1)), mv(1, c(0, 0, 1))).s.score).toEqual([2, 2]); });
  it("on voit où ont servi ceux d'en face, seulement leurs services réussis", () => { let s = start(e, 2); s = go(e, s, mv(1, c(3, 1)), mv(0, c(0, 0))).s; s = go(e, s, mv(1, c(4, 2), 0)).s; expect(V<W>(e, s).face).toEqual([{ seat: 1, traces: [{ zone: 3, risque: 1 }] }]); expect(V<W>(e, { ...s, variant: "sans-traces" }).face[0]!.traces).toEqual([]); });
});

describe("Le Blocage", () => {
  const e = E("le-blocage"); type W = six.BlocageView;
  it("deviner juste et réussir contre l'attaque ; l'un ou l'autre seulement, elle passe", () => { const s = start(e, 2); expect(go(e, s, mv(0, { carte: 0, bloc: 1 }), mv(1, { carte: 2, bloc: 0 })).s.score).toEqual([0, 4]); expect(go(e, s, mv(0, { carte: 0, bloc: 1 }), mv(1, { carte: 2, bloc: 0 }, 0)).s.score).toEqual([3, 0]); expect(go(e, s, mv(0, { carte: 0, bloc: 1 }, 0), mv(1, { carte: 2, bloc: 0 })).s.score).toEqual([0, 2]); });
  it("une carte réussie se repose un échange ; ratée, elle reste en main ; on ne devine pas une carte au repos", () => { const s = go(e, start(e, 2), mv(0, { carte: 0, bloc: 1 }), mv(1, { carte: 1, bloc: 1 }, 0)).s; no(e, s, 0, { carte: 0, bloc: 0 }); no(e, s, 1, { carte: 0, bloc: 0 }); expect(V<W>(e, s, 1).main.every((x) => !x.repos)).toBe(true); const t = go(e, s, mv(0, { carte: 1, bloc: 0 })).s; expect(V<W>(e, t).main.map((x) => x.repos)).toEqual([false, true, false]); });
  it("la main d'en face se voit, pas ce qu'il joue maintenant", () => { const s = start(e, 2); expect(V<W>(e, s).sienne.map((x) => x.topic)).toEqual(V<W>(e, s, 1).main.map((x) => x.topic)); expect(e.shares).toBeUndefined(); });
});

describe("La Réception", () => {
  const e = E("la-reception"); type W = six.ReceptionView; const A = { attaque: true };
  const lance = () => go(e, start(e, 4), mv(1, A)).s;
  it("rien ne tombe sans une attaque réussie ; un ballon met deux échanges à toucher le sol", () => { expect(V<W>(e, go(e, start(e, 4), mv(0, A, 0), mv(1, A, 0)).s).balles).toEqual([]); let s = lance(); expect(V<W>(e, s).balles).toMatchObject([{ cote: 0, haut: 2, de: 1 }]); s = go(e, s).s; expect(s.score).toEqual([0, 0]); const r = go(e, s); expect(r.s.score).toEqual([0, 2]); expect(r.ev).toContainEqual({ k: "sol", s: 1, t: 1, n: 2 }); });
  it("relevé tout de suite : un point ; rattrapé au dernier instant : deux, sur une question plus facile", () => { const s = lance(); expect(go(e, s, mv(0, { sauve: 1 })).s.score).toEqual([1, 0]); const bas = go(e, s, mv(0, { sauve: 1 }, 0)).s; expect(go(e, bas, mv(2, { sauve: 1 })).s.score).toEqual([2, 0]); const dur = { ...bas, base: 2 }; expect(e.demand(dur, 0, { sauve: 1 })!.difficulty).toBe(1); expect(e.demand(dur, 0, A)!.difficulty).toBe(2); });
  it("on ne relève que de son côté, et deux plongeons sur le même ballon ne comptent qu'une fois", () => { const s = lance(); no(e, s, 1, { sauve: 1 }, { sauve: 9 }); expect(go(e, s, mv(0, { sauve: 1 }), mv(2, { sauve: 1 })).s.score).toEqual([1, 0]); });
});

describe("La Synchronisation", () => {
  const e = E("la-synchronisation"); type W = six.SynchroView;
  it("une vague ne se lève que si assez de monde réussit au même tour", () => { const s = start(e, 6), v = V<W>(e, s).vagues; expect(v.map((x) => x.faut)).toEqual([2, 3, 5]); expect(go(e, s, mv(0, { vague: 0 })).s.hauteur).toBe(0); expect(go(e, s, mv(0, { vague: 0 }), mv(1, { vague: 0 })).s.hauteur).toBe(v[0]!.vaut); expect(go(e, s, mv(0, { vague: 0 }), mv(1, { vague: 1 })).s.hauteur).toBe(0); expect(go(e, s, mv(0, { vague: 0 }), mv(1, { vague: 0 }, 0)).s.hauteur).toBe(0); });
  it("plus la vague est grande, plus chacun y pèse ; la cadence ajoute, puis retombe", () => { for (const n of [6, 12, 30]) { const v = vaguesPour(n).map((x) => x.vaut / x.faut); expect(v[2]!).toBeGreaterThan(v[1]!); expect(v[1]!).toBeGreaterThan(v[0]!); } let s = start(e, 6); const deux = () => [mv(0, { vague: 0 }), mv(1, { vague: 0 })]; s = go(e, s, ...deux()).s; expect(V<W>(e, s).bonus).toBe(1); s = go(e, s, ...deux()).s; expect(s.hauteur).toBe(7); expect(V<W>(e, go(e, s).s).bonus).toBe(0); });
  it("seul dans la salle, les vagues se lèvent à un ; la hauteur atteinte arrête la partie", () => { const s = start(e, 1); expect(V<W>(e, s).vagues[0]!.faut).toBe(1); const t = start(e, 6); t.hauteur = (t.but as number) - 1; const r = go(e, t, mv(0, { vague: 0 }), mv(1, { vague: 0 })); expect(r.out).toMatchObject({ won: true, reason: "a-l-unisson" }); });
});

describe("Le Passe aveugle", () => {
  const e = E("le-passe-aveugle"); type W = six.AveugleView;
  it("le guide lit l'énoncé, l'autre jamais avant la fin de l'échange, et la bonne réponse ne part pas", () => {
    const s = start(e, 2), a = V<W>(e, s, 0); expect(a.lis!.texte).toBe("Énoncé 1"); expect(a.devant).toBeNull(); expect(JSON.stringify(V(e, s, 1))).not.toContain("Énoncé 1"); expect(JSON.stringify(a)).not.toContain('"bon"');
    const t = go(e, s, mv(0, { signes: [a.permis[0]] })).s, b = V<W>(e, t, 1); expect(b.devant!.reponses).toEqual(a.lis!.reponses); expect(JSON.stringify(b)).not.toMatch(/Énoncé 1|"bon"/); expect(b.recus).toEqual([a.permis[0]]); expect(V<W>(e, t, 0).recus).toBeNull();
    const f = go(e, t, mv(1, { frappe: 0 })).s, h = V<W>(e, f, 1).hier.find((x) => x.par === 1)!; expect(h).toMatchObject({ texte: "Énoncé 1", bon: 0, donne: 0 });
  });
  it("une voix ratée ne porte aucun signe ; un seul signe vaut un de plus", () => { const s = start(e, 2), p = V<W>(e, s, 0).permis; const a = go(e, s, mv(0, { signes: p.slice(0, 2) }, 0)).s; expect(V<W>(e, a, 1).recus).toBeNull(); expect(go(e, a, mv(1, { frappe: 0 })).s.points).toEqual([3]); expect(go(e, go(e, s, mv(0, { signes: p.slice(0, 1) })).s, mv(1, { frappe: 0 })).s.points).toEqual([4]); expect(go(e, go(e, s, mv(0, { signes: p.slice(0, 2) })).s, mv(1, { frappe: 0 })).s.points).toEqual([3]); });
  it("un guerrier ne marque pour la paire que si l'élève a touché juste au même tour", () => { const s = start(e, 2, { bots: true }); s.round = 2; expect(go(e, s, mv(0, { frappe: 0 }), mv(1, { frappe: 0 })).s.points).toEqual([0]); const r = go(e, s, mv(0, { frappe: 1 }), mv(1, { frappe: 0 })).s.points as number[]; expect(r[0]).toBe(6); });
  it("les signes disent vrai, et seulement ce qui sépare les réponses", () => { const l = ["12", "7", "40", "3,5"]; expect(decrit("grand", l)).toEqual([true, false, true, false]); expect(decrit("virgule", l)).toEqual([false, false, false, true]); expect(decrit("pair", l)).toEqual([true, false, true, false]); expect(utiles(["Oui", "Ici", "Une", "Amer"])).not.toContain("voyelle"); expect(restent(l, ["grand", "courte"])).toEqual([false, false, false, false]); no(e, start(e, 2), 0, { signes: [] }, { signes: ["voyelle", "courte", "longue"] }, { signes: ["bonjour"] }, { signes: "courte" }); no(e, start(e, 2, { variant: "un-seul-signe" }), 0, { signes: ["voyelle", "courte"] }); });
  it("de vrais exercices donnent des énoncés : la bonne réponse est bien la leur, et deux signes suffisent presque", () => {
    // des milliers d'exercices : on relève les fautes et on ne compare qu'une fois, sinon l'essai dure trop
    let n = 0, vus = 0; const fautes: string[] = [], faute = (g: string, seed: number, quoi: string) => fautes.push(`${g} ${seed} ${quoi}`);
    for (const g of [...Object.keys(GENERATORS), ...ARCADE_KEYS].filter(isGeneratorKey)) for (const seed of [1, 2]) {
      vus++; const i = generate(g, seed, 1), sp = i.spec;
      for (const x of six.enoncesDe(i, "t", "S", new Rng(seed))) {
        n++; if (x.reponses.length < 3 || new Set(x.reponses).size !== x.reponses.length) faute(g, seed, "réponses");
        if (sp.type === "MULTIPLE_CHOICE" && x.reponses[x.bon] !== sp.options.find((o) => o.id === sp.correct)!.label.replace(/\s+/g, " ").trim()) faute(g, seed, "choix");
        if (sp.type === "NUMERIC" && x.reponses.some((t, k) => { const z = grade(sp, t.replace("−", "-").replace(",", ".")); return (z.status === "graded" && z.correct) !== (k === x.bon); })) faute(g, seed, "nombre");
        const u = utiles(x.reponses).filter((y) => restent(x.reponses, [y])[x.bon]); if (!u.some((a) => u.some((b) => restent(x.reponses, [a, b]).filter(Boolean).length <= 2))) faute(g, seed, "signes");
      }
    }
    expect(fautes).toEqual([]);
    expect(vus).toBeGreaterThan(50); expect(n).toBeGreaterThan(40);
  }, 120_000);
  it("relier, ranger, mettre dans l'ordre : toutes les matières donnent des énoncés justes", () => {
    const base = generate("calcul-mental.fr.v1", 1, 1), faire = (spec: unknown, q: string, statement = "") => six.enoncesDe({ ...base, statement, question: q, layout: undefined, spec } as never, "t", "S", new Rng(3), false);
    const zone = (id: string, label: string, many = false) => ({ id, x: 0, y: 0, w: 9, h: 9, label, many }), c = (id: string, label: string) => ({ id, label }), P = { type: "PLACE", w: 100, h: 100, pic: [], reuse: false, why: {} };
    const juste = (l: ReturnType<typeof six.enoncesDe>) => l.map((x) => [x.texte, x.reponses[x.bon]]);
    const r = juste(faire({ ...P, spots: [zone("1", "Yaoundé"), zone("2", "Douala"), zone("3", "Garoua")], chips: [c("a", "capitale politique"), c("b", "grand port"), c("c", "Nord")], expected: { "1": "a", "2": "b", "3": "c" } }, "Relie chaque ville."));
    expect(r).toEqual([["Qu'est-ce qui va avec « Yaoundé » ?", "capitale politique"], ["Qu'est-ce qui va avec « Douala » ?", "grand port"], ["Qu'est-ce qui va avec « Garoua » ?", "Nord"]]);
    const t = juste(faire({ ...P, spots: [zone("1", "Fruits", true), zone("2", "Légumes verts", true), zone("3", "Des céréales", true)], chips: [c("a", "mangue"), c("b", "ndolé"), c("c", "maïs"), c("d", "papaye")], expected: { "1": "a,d", "2": "b", "3": "c" } }, "Range chaque aliment."));
    expect(Object.fromEntries(t)).toEqual({ "Qu'est-ce qui va avec « mangue » ?": "Fruits", "Qu'est-ce qui va avec « papaye » ?": "Fruits", "Qu'est-ce qui va avec « ndolé » ?": "Légumes verts", "Qu'est-ce qui va avec « maïs » ?": "Des céréales" });
    // deux paniers : trop facile, rien ; un dessin à légender : rien ; un début de phrase à suites multiples : rien
    expect(faire({ ...P, spots: [zone("1", "Vivant", true), zone("2", "Non vivant", true)], chips: [c("a", "chat"), c("b", "pierre")], expected: { "1": "a", "2": "b" } }, "Range.")).toEqual([]);
    expect(faire({ ...P, pic: [{}], spots: [zone("1", "x"), zone("2", "y"), zone("3", "z")], chips: [c("a", "un"), c("b", "deux mots"), c("c", "trois")], expected: { "1": "a", "2": "b", "3": "c" } }, "Légende.")).toEqual([]);
    expect(faire({ ...P, spots: [zone("1", "She"), zone("2", "The baby"), zone("3", "I")], chips: [c("a", "is reading."), c("b", "is crying loudly."), c("c", "am here.")], expected: { "1": "a", "2": "b", "3": "c" } }, "Relie.")).toEqual([]);
    // un texte à trous montre les autres trous remplis, et garde le sien
    const u = faire({ ...P, text: "Le {1} pompe le {2}.", spots: [zone("1", ""), zone("2", "")], chips: [c("a", "cœur"), c("b", "sang"), c("c", "estomac"), c("d", "poumon droit")], expected: { "1": "a", "2": "b" } }, "Complète.").find((x) => x.texte.startsWith("Le …"))!;
    expect(u.texte).toBe("Le … pompe le sang."); expect(u.reponses[u.bon]).toBe("cœur"); expect(u.reponses).not.toContain("sang");
    const o = faire({ type: "ORDER", items: [c("a", "la graine"), c("b", "une jeune pousse"), c("c", "l'arbre"), c("d", "fruits")], expected: ["a", "b", "c", "d"] }, "Remets dans l'ordre.");
    expect(juste(o)).toEqual([["Remets dans l'ordre. Lequel vient en premier ?", "la graine"]]);
  });
});

describe("Le Coach", () => {
  const e = E("le-coach"); type W = six.CoachView;
  it("deux notes vraies ne laissent qu'un couloir ouvert possible, et seul le coach les lit", () => {
    for (let seed = 1; seed <= 300; seed++) { const s = start(e, 8, { seed }), c = coachDe(s as never, 0), v = V<W>(e, s, c), mur = (s.mur as number[][])[1]!; expect(v.role).toBe("coach"); const ok = (m: number[]) => v.notes.every((x) => (x.k === "pas" ? m[x.a] !== 0 : m[x.a]! < m[x.b]!)); expect(ok(mur)).toBe(true); const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].filter(ok); expect(new Set(perms.map((m) => m.indexOf(0))).size).toBe(1); const j = V<W>(e, s, (c + 2) % 8); expect(j.notes).toEqual([]); expect(JSON.stringify(j)).not.toContain('"mur"'); }
  });
  it("le coach ne répond pas ; sa confiance double la balle d'un joueur, jamais la sienne", () => { const s = start(e, 4); s.mur = [[0, 1, 2], [0, 1, 2]]; const c = coachDe(s as never, 0), j = 2 - c; expect(e.demand(s, c, { couloir: 0, confiance: j })).toBeNull(); no(e, s, c, { couloir: 0, confiance: c }, { couloir: 0, confiance: 1 }, { couloir: 0 }); expect(go(e, s, mv(c, { couloir: 0, confiance: j }), mv(j, { couloir: 1 })).s.score).toEqual([4, 0]); expect(go(e, s, mv(j, { couloir: 0 })).s.score).toEqual([3, 0]); expect(go(e, s, mv(c, { couloir: 0, confiance: j }), mv(j, { couloir: 0 }, 0)).s.score).toEqual([0, 0]); });
  it("chaque élève passe au banc ; un élève seul coache la deuxième moitié, et ses guerriers ne suivent qu'un bon conseil", () => {
    const s = start(e, 8); const vus = new Set<number>(); for (let k = 1; k <= 12; k++) vus.add(coachDe({ ...s, round: k } as never, 0)); expect([...vus].sort()).toEqual([0, 2, 4, 6]);
    const b = start(e, 8, { bots: true }); expect(coachDe(b as never, 0)).not.toBe(0); b.round = 12; b.mur = [[0, 1, 2], [0, 1, 2]]; expect(coachDe(b as never, 0)).toBe(0); const g = [mv(2, { couloir: 0 }), mv(4, { couloir: 1 })]; expect(go(e, b, mv(0, { couloir: 1, confiance: 2 }), ...g).s.score).toEqual([0, 0]); expect(go(e, b, mv(0, { couloir: 0, confiance: 2 }), ...g).s.score).toEqual([8, 0]); expect(go(e, b, ...g).s.score).toEqual([0, 0]);
  });
});

describe("La Rotation", () => {
  const e = E("la-rotation"); type W = six.RondeView; const g = (geste: string) => ({ geste });
  it("devant on frappe ou on bloque, derrière on relance ou on appuie", () => { const s = start(e, 12), v = V<W>(e, s); expect(v.place.filter((_, i) => i % 2 === 0)).toEqual([0, 1, 2, 3, 4, 5]); no(e, s, 0, g("frappe"), g("bloc")); no(e, s, 2, g("relance"), g("appui")); });
  it("qui gagne le point tourne, et lui seul ; nouveau poste, nouveau sujet", () => { const s = start(e, 12), r = go(e, s, mv(2, g("frappe"))); expect(r.s.score).toEqual([1, 0]); expect(V<W>(e, r.s, 0).mienne).toBe(1); expect(V<W>(e, r.s, 1).mienne).toBe(0); expect(e.demand(r.s, 0, g("frappe"))!.topic).not.toBe(e.demand(s, 0, g("relance"))!.topic); });
  it("un bloc retire deux ; un appui ne pousse qu'avec une frappe réussie ; l'égalité monte l'enjeu", () => { const s = start(e, 12); expect(go(e, s, mv(2, g("frappe")), mv(3, g("bloc"))).s.score).toEqual([0, 0]); expect(go(e, s, mv(0, g("appui")), mv(1, g("relance"))).s.score).toEqual([0, 1]); expect(go(e, s, mv(0, g("appui")), mv(2, g("frappe")), mv(3, g("frappe"))).s.score).toEqual([1, 0]); expect(go(e, s, mv(0, g("appui")), mv(2, g("frappe"), 0), mv(1, g("relance"))).s.score).toEqual([0, 1]); const t = go(e, s, mv(2, g("frappe")), mv(3, g("frappe"))).s; expect(t.enjeu).toBe(2); expect(go(e, t, mv(2, g("frappe"))).s.score).toEqual([2, 0]); expect(go(e, s).s.enjeu).toBe(1); });
});

describe("La Remontée", () => {
  const e = E("la-remontee"); type W = six.RemonteeView; const g = (geste: string) => ({ geste }), tous = (geste: string, n = 6) => Array.from({ length: n }, (_, i) => mv(i, g(geste)));
  it("on part mené", () => { const v = V<W>(e, start(e, 6)); expect(v.eux - v.nous).toBeGreaterThanOrEqual(5); expect(v.cible - v.eux).toBeGreaterThanOrEqual(4); });
  it("assez de bras : leur point n'existe pas et l'élan monte ; l'élan s'ajoute aux attaques qui suivent", () => { const s = start(e, 6, { rules: { favoris: 1 } }), a = go(e, s, ...tous("defense")).s; expect([a.eux, a.nous, a.elan]).toEqual([s.eux, s.nous, 1]); const b = go(e, a, ...tous("attaque", 2)).s; expect(b.nous).toBe((s.nous as number) + 2); expect(b.eux).toBe((s.eux as number) + 1); });
  it("quand nous ratons tous, seul leur propre succès leur donne le point", () => { const s = start(e, 6, { rules: { favoris: 1 } }); expect(go(e, s, ...tous("defense").map((m) => ({ ...m, score: 0 }))).k).toContain("leur-point"); let dehors = 0; for (let k = 1; k < 80; k++) dehors += Number(e.resolve(start(e, 6), [], new Rng(k)).events.some((x) => x.k === "dehors")); expect(dehors).toBeGreaterThan(4); });
  it("le temps mort fige leur attaque, une fois", () => { const s = start(e, 6, { rules: { favoris: 1 } }), a = go(e, s, mv(0, g("temps-mort"))).s; expect(a.eux).toBe(s.eux); no(e, a, 1, g("temps-mort")); });
  it("la dernière balle arrête tout", () => { const s = start(e, 6); s.nous = 24; expect(go(e, s, ...tous("attaque")).out).toMatchObject({ won: true, reason: "renverse" }); const t = start(e, 6, { rules: { favoris: 1 } }); t.eux = 24; expect(go(e, t).out).toMatchObject({ won: false, reason: "favoris" }); });
});

describe("Le Match de rivalité", () => {
  const e = E("le-match-de-rivalite"); type W = six.RivaliteView;
  it("le jeu le plus joué est lu, le moins joué surprend, un carnet plat ne dit rien", () => { const s = start(e, 2); expect(V<W>(e, s).vaut[0]).toEqual([2, 2, 2, 2]); const a = go(e, s, mv(0, { jeu: 1 })).s; expect(V<W>(e, a).vaut[0]).toEqual([3, 1, 3, 3]); expect(V<W>(e, a).vaut[1]).toEqual([2, 2, 2, 2]); expect(go(e, a, mv(0, { jeu: 1 }, 0)).s.carnet).toEqual(a.carnet); });
  it("trois manches au plus : deux gagnées suffisent", () => { let s = start(e, 2), out = null, n = 0; while (!out) { const r = go(e, s, mv(0, { jeu: n++ % 4 })); s = r.s; out = r.out; } expect(n).toBe(8); expect(out).toMatchObject({ won: true, reason: "deux-manches" }); expect(out.results.map((x) => x.won)).toEqual([true, false]); });
  it("le match d'avant reste dans le carnet, du bon côté, et le battu ouvre avec deux points", () => {
    const vieux = { carnet: [[6, 0, 0, 0], [0, 4, 0, 0]], avant: [[0, 0, 0, 0], [0, 0, 0, 0]] }, a = start(e, 2, { passe: { cle: [77, 4], matchs: [{ inverse: false, gagnant: 1, etat: vieux }, { inverse: false, gagnant: 0, etat: null }] } }), v = V<W>(e, a);
    expect(v.carnet).toEqual([[3, 0, 0, 0], [0, 2, 0, 0]]); expect(v.histoire).toEqual({ rencontres: 2, gagnees: [1, 1], derniere: 1 }); expect(v.points).toEqual([2, 0]); expect(v.vaut[0]).toEqual([1, 3, 3, 3]);
    const b = V<W>(e, start(e, 2, { passe: { cle: [4, 77], matchs: [{ inverse: true, gagnant: 0, etat: vieux }] } })); expect(b.carnet).toEqual([[0, 2, 0, 0], [3, 0, 0, 0]]); expect(b.nom).toEqual([...v.nom].reverse()); expect(b.points).toEqual([0, 2]);
    expect(V<W>(e, start(e, 2, { passe: { cle: [1, 2], matchs: [{ inverse: false, gagnant: null, etat: { carnet: "abîmé" } }] } })).carnet[0]).toEqual([0, 0, 0, 0]);
  });
  it("les deux équipes ont toujours deux noms différents", () => { for (let k = 0; k < 400; k++) { const [a, b] = V<W>(e, k % 3 ? start(e, 2, { passe: { cle: [k, k % 24], matchs: [] } }) : start(e, 2, { seed: k + 1 })).nom; expect(a).not.toBe(b); expect(Math.max(a, b)).toBeLessThan(12); } });
  it("carnet fermé : on ne lit plus rien avant la fin", () => expect(V<W>(e, go(e, start(e, 2, { variant: "carnet-ferme" }), mv(0, { jeu: 0 })).s).carnet[0]).toEqual([0, 0, 0, 0]));
});

describe("Le Championnat national", () => {
  const e = E("le-championnat-national"); type W = six.ChampionnatView; const c = (zone: number, elan = false) => ({ zone, elan });
  it("huit équipes, trois étapes, des rangs de un à huit sans trou", () => { for (let seed = 1; seed <= 20; seed++) { let s = start(e, 3, { seed }), out = null; const vus: number[] = []; while (!out) { vus.push(V<W>(e, s).etape); const r = go(e, s, mv(0, c(0)), mv(1, c(1), seed % 2), mv(2, c(2))); s = r.s; out = r.out; } expect(new Set(vus)).toEqual(new Set([0, 1, 2])); expect([...(s.rangs as number[])].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); expect(out.results[0]!.won).toBe((s.rangs as number[])[0]! <= 3); } });
  it("le mur donne un à trois points ; à deux sur la même zone, il déborde", () => { const s = start(e, 3), v = V<W>(e, s), ferme = v.zones.findIndex((z) => z.mur === 2), ouvert = v.zones.findIndex((z) => z.mur === 0); const pts = (...m: Move<unknown>[]) => (go(e, s, ...m).s.equipes as { points: number }[])[0]!.points; expect(pts(mv(0, c(ferme)))).toBe(1); expect(pts(mv(0, c(ouvert)))).toBe(3); expect(pts(mv(0, c(ferme)), mv(1, c(ferme)))).toBe(6); expect(pts(mv(0, c(ferme)), mv(1, c(ferme), 0))).toBe(1); });
  it("un élan double la balle ; ratée, l'élan reste", () => { const s = start(e, 3), z = V<W>(e, s).zones.findIndex((x) => x.mur === 0), a = go(e, s, mv(0, c(z, true))).s; expect((a.equipes as { points: number }[])[0]!.points).toBe(6); expect(V<W>(e, a).elans).toBe(2); expect(V<W>(e, go(e, s, mv(0, c(z, true), 0)).s).elans).toBe(3); expect(e.demand(s, 0, c(z, true))!.difficulty).toBe(2); s.elans = [0, 0, 0]; no(e, s, 0, c(z, true), { zone: z }); });
  it("plusieurs trios d'élèves partagent le même tableau", () => { let s = start(e, 24), out = null; for (let k = 0; k < 12; k++) { const r = go(e, s, ...Array.from({ length: 24 }, (_, i) => mv(i, c(i % 3), (i * 7 + k) % 5 ? 1 : 0))); s = r.s; out = r.out; } expect(out!.results.filter((x) => x.won)).toHaveLength(9); });
});
