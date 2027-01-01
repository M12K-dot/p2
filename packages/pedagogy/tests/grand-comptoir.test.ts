/** Le Grand Comptoir : la règle propre de chacun des quinze modes, ses secrets, ses fins, et la règle du raté. */
import { describe, expect, it } from "vitest";
import { Rng, comptoir, engineOf, holdBack, RuleError, type Engine, type Move } from "../src/index";
import { CLAUSES, juste } from "../src/univers/grand-comptoir/client";
import { clause } from "../src/univers/grand-comptoir/clauses";
import { meilleur } from "../src/univers/grand-comptoir/allumettes";
import { TOPICS } from "./univers-sim";

type Any = Record<string, unknown>;
const E = (m: comptoir.ComptoirMode) => engineOf("grand-comptoir", m)!;
const start = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object; bots?: boolean } = {}) => e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: !!o.bots && i > 0, skill: 0.7, team: 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 }) as Any;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const go = (e: Engine, s: unknown, ...moves: Move<unknown>[]) => { const r = e.resolve(s, moves.map((m) => ({ ...m, choice: e.check(s, m.seat, m.choice) })), new Rng(9)); return { s: r.state as Any, ev: r.events, out: r.outcome, k: r.events.map((x) => x.k) }; };
const V = <T>(e: Engine, s: unknown, i: number | null = 0) => e.view(s, i) as T;
const no = (e: Engine, s: unknown, i: number, ...bad: unknown[]) => { for (const b of bad) expect(() => e.check(s, i, b), JSON.stringify(b)).toThrow(RuleError); };

describe.each(Object.entries(comptoir.COMPTOIR_ENGINES))("%s", (_, e) => {
  const n = 7, turn = (s: unknown, r: Rng) => Array.from({ length: n }, (_x, i) => i).filter((i) => e.active(s, i)).map((i) => mv(i, e.check(s, i, e.bot(s, i, r))));
  /** L'état sans ce qui n'appartient qu'à `i`, ni les notes prises sur les choix. */
  const others = (s: unknown, i: number) => JSON.parse(JSON.stringify(s, (k, v: unknown) => (k === "journal" ? undefined : Array.isArray(v) && v.length === n ? v.map((x: unknown, at) => (at === i ? "" : x)) : v))) as Any;
  it.each([...e.variants])("%s : un raté ne change rien pour les autres, et ne rapporte rien à qui rate", (variant) => {
    let seen = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const r = new Rng(seed); let s = start(e, n, { seed, variant, bots: true });
      for (let t = 0; t < 40; t++) {
        const all = turn(s, r);
        for (const m of all) {
          if (!e.demand(s, m.seat, m.choice)) continue; seen++;
          const bad = e.resolve(s, all.map((x) => (x === m ? { ...x, score: 0.3, strength: 0.3 } : x)), new Rng(4)), none = e.resolve(s, all.map((x) => (x === m ? { ...x, choice: null, score: 0, strength: 0 } : x)), new Rng(4));
          expect(others(bad.state, m.seat)).toEqual(others(none.state, m.seat));
          const mine = (o: typeof bad) => o.outcome?.results.find((x) => x.seat === m.seat)?.score ?? 0; expect(mine(bad)).toBeLessThanOrEqual(mine(none));
          // tout ce que la manche raconte de plus vient de lui, sans cible ni gain
          const known = new Set(none.events.map((x) => JSON.stringify(x))); for (const x of bad.events) if (!known.has(JSON.stringify(x))) expect(x.s, x.k).toBe(m.seat);
        }
        const o = e.resolve(s, all, r); s = o.state as Any; if (o.outcome) break;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("avec des guerriers infaillibles, l'élève qui rate toujours ne gagne jamais et ne marque rien de neuf", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 10; seed++) {
      const r = new Rng(seed); let s = start(e, 5, { seed, variant, bots: true }), out = null; const who = Array.from({ length: 5 }, (_x, i) => ({ student: !i, real: !i, team: 0 }));
      for (let t = 0; t < 60 && !out; t++) { const o = e.resolve(s, holdBack(e, s, Array.from({ length: 5 }, (_x, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, i || !e.demand(s, i, c) ? 1 : 0); }), who).moves, r); s = o.state as Any; out = o.outcome; }
      const me = out!.results.find((x) => x.seat === 0)!; expect(me.won).toBe(false); expect(me.stars).toBe(0);
    }
  });
  it("la vue ne trahit rien, et un spectateur n'a pas de main", () => {
    for (const variant of e.variants) { const s = start(e, 6, { variant }); for (const i of [0, null]) { const v = JSON.stringify(e.view(s, i)); expect(v).not.toMatch(/"(vrai|piege|dur|graine|eleve)":(?!null|\[)/); expect(v).not.toMatch(/"t\d"/); } }
  });
});

describe("Le Capital initial", () => {
  const e = E("le-capital-initial"); type W = comptoir.CapitalView;
  it("juste : la somme rapporte et l'étal monte ; faux : la moitié de la mise, et l'étal ne bouge pas", () => {
    const s = start(e, 2), r = go(e, s, mv(0, { etal: 1, place: 50 }), mv(1, { etal: 1, place: 50 }, 0)), a = V<W>(e, r.s, 0), b = V<W>(e, r.s, 1);
    expect(a.bourse).toBe(120); expect(a.etals[1]).toMatchObject({ niveau: 1, taux: 60 }); expect(b.bourse).toBe(75); expect(b.etals[1]!.niveau).toBe(0); expect(a.joueurs[1]!.bourse).toBe(75);
  });
  it("un étal haut pose une question plus dure ; sans le sou, on place encore la plus petite somme", () => { let s = start(e, 1); expect(e.demand(s, 0, { etal: 0, place: 10 })!.difficulty).toBe(1); for (let k = 0; k < 2; k++) s = go(e, s, mv(0, { etal: 0, place: 10 })).s; expect(e.demand(s, 0, { etal: 0, place: 10 })!.difficulty).toBe(2); s.bourse = [4]; no(e, s, 0, { etal: 0, place: 25 }, { etal: 4, place: 10 }, { etal: 0, place: 11 }); expect(go(e, s, mv(0, { etal: 0, place: 10 }, 0)).s.bourse).toEqual([0]); });
  it("en vogue : un étal, jamais le même deux fois de suite, paie plus", () => { let s = start(e, 1, { variant: "vogue" }), old = -1; for (let k = 0; k < 6; k++) { const v = V<W>(e, s).etals.findIndex((x) => x.vogue); expect(v).toBeGreaterThanOrEqual(0); expect(v).not.toBe(old); old = v; s = go(e, s).s; } });
});

describe("La Vente aux enchères", () => {
  const e = E("la-vente-aux-encheres"); type W = comptoir.VenteView;
  it("le cachet dit vrai, la difficulté reste secrète jusqu'à l'adjudication", () => { for (let seed = 1; seed < 60; seed++) { const s = start(e, 4, { seed }), v = V<W>(e, s), dur = (s.lot as { dur: number }).dur; expect(v.lot.dur).toBeNull(); expect(v.lot.de).toBeLessThanOrEqual(dur); expect(v.lot.a).toBeGreaterThanOrEqual(dur); expect(V<W>(e, go(e, s, mv(0, { mise: 3 })).s).lot.dur).toBe(dur); } });
  it("la plus forte mise l'emporte et se paie ; à égalité, chacun a sa caisse ; les autres ont une petite caisse", () => {
    const s = start(e, 4), r = go(e, s, mv(0, { mise: 30 }), mv(1, { mise: 30 }), mv(2, { mise: 10 }), mv(3, { mise: 0 })); expect(r.s.a).toEqual([true, true, false, false]); expect(r.s.bourse).toEqual([50, 50, 80, 80]);
    no(e, r.s, 0, { petite: 0 }, { mise: 3 }); no(e, r.s, 2, { ouvre: true, porteur: false }); const f = go(e, r.s, mv(0, { ouvre: true, porteur: false }), mv(1, { ouvre: true, porteur: true }, 0), mv(2, { petite: 1 })), val = V<W>(e, r.s).valeurs[(r.s.lot as { dur: number }).dur - 1]!; expect(f.s.bourse).toEqual([50 + val, 40, 92, 80]);
  });
  it("personne ne mise : pas de caisse, tout le monde ouvre la petite ; on ne mise pas plus que sa bourse", () => { const s = start(e, 3), r = go(e, s); expect(r.k).toContain("invendue"); expect(r.s.a).toEqual([false, false, false]); no(e, s, 0, { mise: 81 }, { mise: -1 }, { mise: 2.5 }); });
  it("le porteur baisse la question d'un cran, pas la valeur", () => { const s = start(e, 2); (s.lot as { dur: number }).dur = 3; const r = go(e, s, mv(0, { mise: 5 })).s; expect(e.demand(r, 0, { ouvre: true, porteur: true })!.difficulty).toBe(2); expect(e.demand(r, 0, { ouvre: true, porteur: false })!.difficulty).toBe(3); });
});

describe("La Dette", () => {
  const e = E("la-dette"); type W = comptoir.DetteView;
  it("avancer s'achète à crédit ; rater n'avance pas et n'endette pas", () => { const r = go(e, start(e, 2), mv(0, { pas: 3 }), mv(1, { pas: 3 }, 0)); expect(V<W>(e, r.s, 0)).toMatchObject({ ou: 3, dette: 36 }); expect(V<W>(e, r.s, 1)).toMatchObject({ ou: 0, dette: 0 }); });
  it("trop chargé, on ne fait plus que de petits pas, puis il faut rembourser", () => { const s = start(e, 1); for (const [d, p] of [[0, 3], [40, 2], [75, 1], [110, 0]] as const) { s.dette = [d]; expect(V<W>(e, s).permis).toBe(p); if (p < 3) no(e, s, 0, { pas: p + 1 }); } s.dette = [0]; no(e, s, 0, { rembourse: true }); });
  it("il faut être de l'autre côté sans rien devoir ; on ne joue plus ensuite", () => { const s = start(e, 2); s.ou = [10, 9]; s.dette = [20, 0]; const r = go(e, s, mv(0, { rembourse: true }), mv(1, { pas: 1 })); expect(e.active(r.s, 0)).toBe(false); expect(e.active(r.s, 1)).toBe(true); expect(V<W>(e, r.s, 1).permis).toBe(0); const f = go(e, r.s, mv(1, { rembourse: true })); expect(f.out!.results.map((x) => x.won)).toEqual([true, true]); expect(f.out!.reason).toBe("traversee"); });
  it("grand vent : une manche sur trois, un seul pas", () => { const s = start(e, 1, { variant: "vent" }); s.round = 3; expect(V<W>(e, s)).toMatchObject({ vent: true, permis: 1 }); });
});

describe("L'Investissement risqué", () => {
  const e = E("l-investissement-risque"); type W = comptoir.RisqueView;
  it("le trésor se partage entre ceux qui réussissent ; le navire attend son équipage et rend la mise", () => {
    const s = start(e, 6); s.vent = 0; const v = V<W>(e, s); expect(v.equipage).toBe(3); const r = go(e, s, mv(0, { bateau: 1 }), mv(1, { bateau: 1 }), mv(2, { bateau: 1 }, 0), mv(3, { bateau: 2 }), mv(4, { bateau: 2 }), mv(5, { bateau: 0 }));
    expect(r.s.bourse).toEqual([40 + v.tresor / 2, 40 + v.tresor / 2, 34, 40, 40, 40 + v.barge]); expect(r.k).toContain("reste-a-quai");
    const f = go(e, s, mv(0, { bateau: 2 }), mv(1, { bateau: 2 }), mv(2, { bateau: 2 }), mv(3, { bateau: 2 }, 0)); expect((f.s.bourse as number[]).slice(0, 4)).toEqual([78, 78, 78, 28]);
  });
  it("le vent se lit, sauf dans la brume, où les prix affichés n'en disent rien", () => { const a = V<W>(e, start(e, 4)); expect(a.vent).not.toBeNull(); for (let seed = 1; seed < 20; seed++) expect(V<W>(e, start(e, 4, { variant: "brume", seed }))).toMatchObject({ vent: null, barge: 14, navire: 38 }); });
});

describe("Le Marché fluctuant", () => {
  const e = E("le-marche-fluctuant"); type W = comptoir.MarcheView;
  it("ce qui se vend baisse, ce que personne ne vend monte, un raté ne bouge pas les cours", () => { const s = start(e, 3), c = [...(s.cours as number[])], r = go(e, s, mv(0, { t: 0, garde: false }), mv(1, { t: 0, garde: false }), mv(2, { t: 1, garde: false }, 0)).s.cours as number[]; expect(r[0]).toBe(c[0]! - 8); for (const t of [1, 2, 3, 4]) expect(r[t]).toBe(c[t]! + 4); });
  it("le dépôt part avec la vente suivante, au cours du jour, et a une limite", () => { let s = start(e, 1); for (let k = 0; k < 3; k++) s = go(e, s, mv(0, { t: 2, garde: true })).s; no(e, s, 0, { t: 2, garde: true }); const p = V<W>(e, s).etals[2]!.prix, r = go(e, s, mv(0, { t: 2, garde: false })); expect(r.s.bourse).toEqual([4 * p]); expect(V<W>(e, r.s).etals[2]!.stock).toBe(0); });
  it("la caravane s'annonce une manche d'avance ; à la dernière manche, on ne garde plus", () => { const s = start(e, 1, { variant: "caravanes" }), next = V<W>(e, s).suivante!, t = go(e, s).s; expect(V<W>(e, t).caravane).toBe(next); expect(V<W>(e, t).etals[next]!.prix).toBeGreaterThan(V<W>(e, t).etals[next]!.cours); t.round = t.rounds; no(e, t, 0, { t: 0, garde: true }); });
});

describe("Le Travail forcé", () => {
  const e = E("le-travail-force"); type W = comptoir.TravailView;
  it("une tâche remonte, un outil fait payer plus ensuite, un raté ne fait jamais redescendre", () => { const s = start(e, 2), a = go(e, s, mv(0, { tache: 1, pour: "outil" }), mv(1, { tache: 1, pour: "ardoise" }, 0)); expect(a.s.solde).toEqual([-90, -90]); const b = go(e, a.s, mv(0, { tache: 1, pour: "ardoise" }), mv(1, { tache: 1, pour: "ardoise" })); expect(b.s.solde).toEqual([-70, -76]); });
  it("dehors, on tend la corde au plus bas ; un guerrier ne remonte jamais un élève", () => {
    const s = start(e, 3, { bots: true }); s.solde = [-40, 5, -30]; no(e, s, 1, { tache: 0, pour: "ardoise" }); no(e, s, 0, { tache: 0, pour: "corde" }); expect(go(e, s, mv(1, { tache: 0, pour: "corde" })).s.solde).toEqual([-40, 5, -20]);
    const p = start(e, 3); p.solde = [-40, 5, -30]; expect(go(e, p, mv(1, { tache: 0, pour: "corde" })).s.solde).toEqual([-30, 5, -30]);
  });
  it("cordée : tous dehors ou personne ; les guerriers attendent un élève", () => { const s = start(e, 2, { variant: "cordee" }); s.solde = [-5, -200]; s.round = s.rounds; expect(go(e, s, mv(0, { tache: 0, pour: "ardoise" })).out!).toMatchObject({ won: false, reason: "cordee-au-fond" }); expect(e.camp!(s, 1)).toBe(0); expect(V<W>(e, s, 1).dehors).toBe(false); });
});

describe("La Banque", () => {
  const e = E("la-banque"); type W = comptoir.BanqueView;
  it("chacun tient le guichet une fois", () => { for (const short of [false, true]) { let s = start(e, 6, { short }); const seen = new Set<number>(); for (let k = 0; k < Number(s.rounds); k++) { V<W>(e, s).joueurs.forEach((j, i) => { if (j.banquier) seen.add(i); }); s = go(e, s).s; } expect(seen.size).toBe(6); } });
  it("un projet réussi paie l'intérêt à qui tient ses comptes ; un projet raté rend la somme et ne coûte rien", () => {
    const s = start(e, 4), a = go(e, s, mv(0, { taux: 1, plafond: 2 }), mv(1, { prepare: 0 }), mv(2, { prepare: 0 }, 0), mv(3, { prepare: 0 })).s, was = [...(a.bourse as number[])]; expect(V<W>(e, a, 1).offres).toEqual([{ seat: 0, taux: 25, plafond: 2, ouverte: true }]);
    const b = go(e, a, mv(0, { compte: 0 }), mv(1, { banque: 0, somme: 2 }), mv(2, { banque: 0, somme: 2 }, 0), mv(3, { banque: null })).s.bourse as number[]; expect(b.map((x, i) => x - was[i]!)).toEqual([15, 45, 0, 20]);
    const c = go(e, a, mv(0, { compte: 0 }, 0), mv(1, { banque: 0, somme: 2 })).s.bourse as number[]; expect([c[0]! - was[0]!, c[1]! - was[1]!]).toEqual([0, 60]);
  });
  it("on n'emprunte ni au-delà du plafond, ni à qui ne tient pas de guichet", () => { const a = go(e, start(e, 4), mv(0, { taux: 0, plafond: 0 })).s; no(e, a, 1, { banque: 0, somme: 1 }, { banque: 2, somme: 0 }, { banque: 9, somme: 0 }, { compte: 0 }); no(e, a, 0, { banque: 0, somme: 0 }); });
});

describe("Le Jeu des allumettes", () => {
  const e = E("le-jeu-des-allumettes"); type W = comptoir.AllumettesView;
  it("chacun a toujours une table où jouer, avec les mêmes rangées au départ", () => { let s = start(e, 4); for (let k = 0; k < 8; k++) { for (const i of [0, 1, 2, 3]) { const v = V<W>(e, s, i); expect(v.mienne!.rangs.some((x) => x > 0)).toBe(true); expect(v.face).toBe(i ^ 1); expect(v.mienne).toEqual(V<W>(e, s, i ^ 1).autre); if (!k) expect(v.mienne).toEqual(v.autre); } s = go(e, s, mv(0, e.bot(s, 0, new Rng(k + 1))), mv(1, e.bot(s, 1, new Rng(k + 9)), 0)).s; } });
  it("qui prend la dernière allume la lanterne ; un raté ne retire rien et passe la main", () => { const s = start(e, 2); for (const p of s.paires as { tables: { rangs: number[] }[] }[]) p.tables.forEach((t) => { t.rangs = [3]; }); no(e, s, 0, { rang: 0, prend: 4 }, { rang: 1, prend: 1 }, { rang: 0, prend: 0 }); const r = go(e, s, mv(0, { rang: 0, prend: 3 }), mv(1, { rang: 0, prend: 2 }, 0)); expect(V<W>(e, r.s, 0).lanternes).toEqual([1, 0]); expect(V<W>(e, r.s, 0).mienne!.rangs).toEqual([3]); });
  it("le bon coup laisse un multiple de quatre, ou un équilibre entre les rangées", () => {
    for (let n = 1; n < 22; n++) { const m = meilleur([n]); if (n % 4 === 0) expect(m).toBeNull(); else expect((n - m!.prend) % 4).toBe(0); }
    // vérifié contre le jeu entier : une position sans bon coup perd contre un joueur parfait
    const memo = new Map<string, boolean>(), wins = (r: number[]): boolean => { const k = r.join(); if (memo.has(k)) return memo.get(k)!; let w = false; r.forEach((x, i) => { for (let p = 1; p <= Math.min(3, x); p++) if (!wins(r.map((y, j) => (j === i ? y - p : y)))) w = true; }); memo.set(k, w); return w; };
    for (let a = 0; a < 5; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) expect(meilleur([a, b, c]) !== null, `${a},${b},${c}`).toBe(wins([a, b, c]));
  });
  it("à nombre impair, la maison tient l'autre côté", () => { let s = start(e, 3), out = null; for (let k = 0; k < 20 && !out; k++) { const r = go(e, s, mv(2, e.bot(s, 2, new Rng(k + 1)))); s = r.s; out = r.out; } expect(V<W>(e, s, 2).face).toBeNull(); expect(out!.results).toHaveLength(3); });
});

describe("Le Marché noir", () => {
  const e = E("le-marche-noir"); type W = comptoir.NoirView;
  it("un billet posé montre ses deux caisses, pas ce qu'il en dit ; seul qui vérifie apprend", () => { const s = start(e, 3), v = V<W>(e, s); expect(v.valeurs).toBeNull(); for (const b of v.table) expect(b.x).toBeLessThan(b.y); const r = go(e, s, mv(0, { verifie: 0 }), mv(1, { verifie: 0 }, 0)); expect(V<W>(e, r.s, 0).billets[0]!.su).toBe((s.mains as { vrai: boolean }[][])[0]![0]!.vrai); expect(V<W>(e, r.s, 1).billets[0]!.su).toBeNull(); expect(r.ev.filter((x) => /^billet/.test(x.k)).every((x) => x.to?.join() === "0")).toBe(true); });
  it("un échange met mon billet sur la table, à mon nom, et me donne l'autre", () => { const s = start(e, 2), mine = (s.mains as { a: number; b: number }[][])[0]![1]!, want = (s.table as { a: number; b: number }[])[2]!, r = go(e, s, mv(0, { donne: 1, prend: 2 })), v = V<W>(e, r.s); expect(v.billets[1]).toMatchObject({ a: want.a, b: want.b, su: null }); expect(v.table.at(-1)).toMatchObject({ x: Math.min(mine.a, mine.b), y: Math.max(mine.a, mine.b), par: 0 }); expect(v.table).toHaveLength((s.table as unknown[]).length); });
  it("trois caisses au plus, jamais deux fois la même ; à l'aube les valeurs se montrent", () => { let s = start(e, 1); for (const c of [0, 1, 2]) s = go(e, s, mv(0, { achete: c })).s; no(e, s, 0, { achete: 3 }); expect(() => e.check(go(e, start(e, 1), mv(0, { achete: 2 })).s, 0, { achete: 2 })).toThrow(RuleError); s.round = s.rounds; const r = go(e, s); expect(V<W>(e, r.s).valeurs).toEqual(s.valeurs); expect(r.out!.results[0]!.score).toBe((s.valeurs as number[]).slice(0, 3).reduce((a, b) => a + b, 0)); });
  it("les billets mentent dans la part annoncée", () => { for (const [variant, part] of [["classique", 25], ["faussaires", 45]] as const) { let lies = 0, all = 0; for (let seed = 1; seed <= 300; seed++) for (const m of start(e, 4, { seed, variant }).mains as { a: number; b: number; vrai: boolean }[][]) for (const b of m) { all++; if (!b.vrai) lies++; } expect((100 * lies) / all).toBeGreaterThan(part - 5); expect((100 * lies) / all).toBeLessThan(part + 5); } });
});

describe("La Course au million", () => {
  const e = E("la-course-au-million"); type W = comptoir.MillionView;
  it("une erreur ramène au palier verrouillé, pas plus bas", () => { let s = go(e, start(e, 1), mv(0, { monte: 2 })).s; s = go(e, s, mv(0, { verrou: true })).s; no(e, s, 0, { verrou: true }); s = go(e, s, mv(0, { monte: 2 })).s; expect(V<W>(e, s)).toMatchObject({ ou: 4, sur: 2 }); expect(V<W>(e, go(e, s, mv(0, { monte: 1 }, 0)).s)).toMatchObject({ ou: 2, sur: 2 }); });
  it("le premier au million arrête tout ; on ne saute pas au-dessus du toit", () => { const s = start(e, 2); s.ou = [9, 4]; no(e, s, 0, { monte: 2 }); const r = go(e, s, mv(0, { monte: 1 }), mv(1, { monte: 2 })); expect(r.out!).toMatchObject({ won: true, reason: "million" }); expect(r.out!.results.map((x) => [x.won, x.score])).toEqual([[true, 1_000_000], [false, 100_000]]); });
  it("paliers : deux verrous posés d'office en montant", () => { const s = start(e, 1, { variant: "paliers" }); s.ou = [2]; expect(V<W>(e, go(e, s, mv(0, { monte: 2 })).s)).toMatchObject({ ou: 4, sur: 3 }); });
});

describe("La Double ou rien", () => {
  const e = E("la-double-ou-rien"); type W = comptoir.DoubleView;
  it("la pile double, chaque sujet ne sert qu'une fois, le coffre ne risque rien", () => {
    let s = start(e, 1); no(e, s, 0, { sujet: 0, garde: true }); for (const t of [0, 1, 2]) s = go(e, s, mv(0, { sujet: t, garde: false })).s; expect(V<W>(e, s)).toMatchObject({ pile: 40, etage: 3 }); no(e, s, 0, { sujet: 1, garde: false });
    s = go(e, s, mv(0, { sujet: 1, garde: true })).s; expect(V<W>(e, s)).toMatchObject({ coffre: 40, pile: 10, etage: 1 }); s = go(e, s, mv(0, { sujet: 0, garde: false }, 0)).s; expect(V<W>(e, s)).toMatchObject({ coffre: 40, pile: 0, etage: 0 });
  });
  it("mettre au coffre puis rater ne coûte pas le coffre", () => { let s = go(e, start(e, 1), mv(0, { sujet: 0, garde: false })).s; s = go(e, s, mv(0, { sujet: 1, garde: true }, 0)).s; expect(V<W>(e, s)).toMatchObject({ coffre: 10, pile: 0 }); });
  it("cinq étages : la pile rentre seule ; à la cloche, ce qui est debout rentre", () => { let s = start(e, 1); for (const t of [0, 1, 2, 3, 4]) s = go(e, s, mv(0, { sujet: t, garde: false })).s; expect(V<W>(e, s)).toMatchObject({ coffre: 160, pile: 0 }); s.round = s.rounds; expect(go(e, s, mv(0, { sujet: 0, garde: false })).out!.results[0]).toMatchObject({ score: 170, stars: 3 }); });
  it("triple : quatre sujets, la pile triple", () => { let s = start(e, 1, { variant: "triple" }); for (const t of [0, 1, 2, 3]) s = go(e, s, mv(0, { sujet: t, garde: false })).s; expect(V<W>(e, s)).toMatchObject({ coffre: 162, etages: 4 }); });
});

describe("Le Contrat dangereux", () => {
  const e = E("le-contrat-dangereux"); type W = comptoir.ContratView;
  it("chaque clause honnête tombe juste, chaque piège se trompe en défaveur du signataire, et tout reste entier", () => {
    for (const k of CLAUSES) for (const d of [1, 2, 3]) for (let seed = 1; seed <= 200; seed++) { const ok = clause(k, new Rng(seed), d, false), bad = clause(k, new Rng(seed), d, true); expect(Number.isInteger(juste(ok)), `${k} ${ok.n}`).toBe(true); expect(ok.dit).toBe(juste(ok)); expect(bad.dit).not.toBe(juste(bad)); expect(bad.dit).toBeGreaterThan(0); if (["remise", "interet"].includes(k)) expect(bad.dit).toBeGreaterThan(juste(bad)); else expect(bad.dit).toBeLessThan(juste(bad)); }
  });
  it("au plus un piège par contrat, qu'un calcul suffit à trouver", () => { for (let seed = 1; seed <= 150; seed++) for (const variant of e.variants) { const s = start(e, 1, { seed, variant }); for (const c of s.bureau as { clauses: comptoir.Clause[]; piege: number | null }[]) expect(c.clauses.map((x, i) => (x.dit === juste(x) ? -1 : i)).filter((i) => i >= 0)).toEqual(c.piege === null ? [] : [c.piege]); } });
  it("dénoncer juste ou signer juste paie ; signer un piège coûte ; un raté ne signe rien", () => {
    const s = start(e, 4), b = s.bureau as { piege: number | null; vaut: number; clauses: comptoir.Clause[] }[]; b[0]!.piege = 1; const r = go(e, s, mv(0, { contrat: 0, piege: 1 }), mv(1, { contrat: 0, piege: null }), mv(2, { contrat: 0, piege: 0 }), mv(3, { contrat: 0, piege: null }, 0)); expect(r.s.bourse).toEqual([40, 8, 20, 20]); expect(V<W>(e, r.s, 0).mien).toMatchObject({ bon: true }); expect(V<W>(e, r.s, 3).mien).toBeNull(); expect(V<W>(e, r.s).hier[0]!.piege).toBe(1);
  });
});

describe("La Crise économique", () => {
  const e = E("la-crise-economique"); type W = comptoir.CriseView;
  it("soutenir aide la halle, s'abriter n'aide que soi ; un seul pilier cède, tout tombe", () => {
    const s = start(e, 4), v = V<W>(e, s); s.vie = [30, 30, 30]; const r = go(e, s, mv(0, { pilier: 1 }), mv(1, { abri: true }), mv(2, { pilier: 0 }, 0)); expect(r.s.vie).toEqual([Math.max(0, 30 - v.piliers[0]!.coup), Math.max(0, 46 - v.piliers[1]!.coup), Math.max(0, 30 - v.piliers[2]!.coup)]); expect(r.s.abri).toEqual([0, 12, 0, 0]);
    s.vie = [1, 80, 80]; const f = go(e, s, mv(1, { abri: true })); expect(f.out).toMatchObject({ won: false, reason: "halle-tombee" }); expect(f.out!.results.map((x) => x.score)).toEqual([0, 12, 0, 0]);
  });
  it("les guerriers attendent : si aucun élève ne réussit, personne n'étaie", () => { const s = start(e, 4, { bots: true }), all = [0, 1, 2, 3].map((i) => mv(i, e.check(s, i, e.bot(s, i, new Rng(i + 1))), i ? 1 : 0)), who = all.map((_, i) => ({ student: !i, real: !i, team: 0 })); const r = e.resolve(s, holdBack(e, s, all, who).moves, new Rng(1)); expect(r.events.filter((x) => x.k === "etaie" || x.k === "abrite")).toEqual([]); });
});

describe("Le Dernier solvable", () => {
  const e = E("le-dernier-solvable"); type W = comptoir.SolvableView;
  it("la facture grossit ; juste, elle est payée ; faux ou absent, elle sort de la réserve ; l'envoi la double chez l'autre", () => {
    const s = start(e, 4), r = go(e, s, mv(0, { act: "tache" }), mv(1, { act: "effort" }), mv(2, { act: "envoi", a: 0 }), mv(3, { act: "effort" }, 0)); expect(r.s.reserve).toEqual([28, 50, 36, 28]); expect(V<W>(e, r.s).facture).toBe(12); no(e, s, 0, { act: "envoi", a: 0 }, { act: "rachat" }, { act: "voler" });
  });
  it("en dette, on se rachète et l'on revient ; on ne reçoit plus de facture", () => { const s = start(e, 3); s.reserve = [-10, 40, 40]; no(e, s, 0, { act: "tache" }); no(e, s, 1, { act: "envoi", a: 0 }); const r = go(e, s, mv(0, { act: "rachat" }), mv(1, { act: "tache" }), mv(2, { act: "tache" })); expect((r.s.reserve as number[])[0]).toBe(12); expect(r.k).toContain("de-retour"); });
  it("un seul debout : c'est fini", () => { const s = start(e, 3); s.reserve = [1, 1, 30]; const r = go(e, s, mv(2, { act: "tache" })); expect(r.out).toMatchObject({ won: true, reason: "dernier-debout" }); expect(r.out!.results.map((x) => x.won)).toEqual([false, false, true]); });
  it("sans envoi : on ne fait rien suivre", () => no(e, start(e, 3, { variant: "sans-envoi" }), 0, { act: "envoi", a: 1 }));
});

describe("Le Grand jeu financier", () => {
  const e = E("le-grand-jeu-financier"); type W = comptoir.BourseView;
  const founded = () => go(e, start(e, 2), mv(0, { fonde: 2 }), mv(1, { fonde: 2 }, 0)).s;
  it("on fonde d'abord ; ensuite un ordre ne passe que si la question est réussie", () => { const s = start(e, 2); no(e, s, 0, { ordre: "travail", c: 0 }); const a = founded(); expect(V<W>(e, a, 0).maisons[2]!.parts).toBe(3); expect(V<W>(e, a, 1).maisons[2]!.parts).toBe(0); const p = V<W>(e, a, 0).maisons[0]!.cours, r = go(e, a, mv(0, { ordre: "achat", c: 0, n: 2 }), mv(1, { ordre: "achat", c: 0, n: 2 }, 0)); expect(V<W>(e, r.s, 0)).toMatchObject({ caisse: 100 - 2 * p }); expect(V<W>(e, r.s, 1)).toMatchObject({ caisse: 100 }); });
  it("pas de découvert, pas de vente de ce qu'on n'a pas", () => { const a = founded(); a.caisse = [30, 100]; no(e, a, 0, { ordre: "achat", c: 0, n: 5 }, { ordre: "vente", c: 0, n: 1 }, { ordre: "vente", c: 2, n: 4 }, { ordre: "achat", c: 0, n: 0 }, { ordre: "achat", c: 6, n: 1 }); });
  it("les nouvelles affichées sont celles qui arrivent", () => { const a = founded(), v = V<W>(e, a), r = V<W>(e, go(e, a).s); v.maisons.forEach((m, c) => expect(r.maisons[c]!.cours).toBe(Math.max(5, m.cours + m.nouvelle))); });
  it("le dividende n'est versé qu'à qui a réussi ce tour-là", () => { const a = founded(); a.round = 3; a.parts = [[4, 0, 0, 0, 0, 0], [4, 0, 0, 0, 0, 0]]; const r = go(e, a, mv(0, { ordre: "travail", c: 1 }), mv(1, { ordre: "travail", c: 1 }, 0)); expect(r.ev.filter((x) => x.k === "dividende").map((x) => x.s)).toEqual([0]); });
  it("krach : une seule manche, annoncée, où tout baisse", () => { let s = start(e, 1, { variant: "krach", rules: {} }), all = 0; for (let k = 0; k < 12; k++) { if (V<W>(e, s).maisons.every((m) => m.nouvelle < 0)) all++; const r = go(e, s); s = r.s; if (r.out) break; } expect(all).toBe(1); });
});
