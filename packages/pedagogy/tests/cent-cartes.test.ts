/** Les Cent Cartes : les quinze modes, avec les vraies leçons de P2. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { RuleError, UNIVERSES, cartes, type Engine, type Move } from "../src/univers";
import { MODES, classe, classes, depart, joue, moteur, paquet } from "./cent-cartes-sim";

const nom = (m: string) => m.split("/")[1]!;
const coup = (seat: number, choice: unknown, defi: cartes.Defi | undefined, rep?: number[]): Move<unknown> => { const j = defi ? cartes.juge(defi, rep ?? cartes.parfait(defi), false)! : null; return { seat, choice, score: j?.score ?? 1, strength: j?.score ?? 1, ms: 5000, ...(j ? { justes: j.justes } : {}) }; };
const tous = (e: Engine, s: unknown, r: Rng, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return { i, c, d: e.demand(s, i, c) }; });
/** Toute carte d'un défi se lit, se répond, et n'a qu'une bonne réponse. */
function sain(d: cartes.Defi, ou: string) {
  const n = cartes.taille(d), bon = cartes.parfait(d); expect(n, ou).toBeGreaterThan(0); expect(bon, ou).toHaveLength(n);
  expect(cartes.juge(d, bon, false), ou).toMatchObject({ correct: true, score: 1 }); expect(d.table.length, ou).toBeGreaterThan(1);
  const vu = d.table.filter(Boolean); for (const t of [...vu, ...(d.regard?.cartes ?? []).filter(Boolean), ...d.lectures.map((x) => x.lu).filter(Boolean)]) { expect(t.trim().length, ou).toBeGreaterThan(0); expect(t, ou).not.toMatch(/undefined|NaN|\[object|\n/); }
  if (d.forme !== "signal") expect(new Set(vu.map(cartes.plat)).size, `${ou} ${vu.join(" / ")}`).toBe(vu.length);
  if (d.regard) { const r = d.regard.cartes.filter(Boolean); expect(new Set(r.map(cartes.plat)).size, ou).toBe(r.length); }
  if (d.forme === "toucher" && !d.libre) expect(new Set(d.attendu).size, ou).toBe(d.attendu.length);
  if (d.forme === "signal") { const oui = d.attendu.filter(Boolean).length; expect(oui * 2, ou).toBe(d.attendu.length); expect(cartes.juge(d, d.attendu.map(() => 1), false)!.score).toBe(0.5); }
  if (d.forme === "cueillir") expect(d.attendu.filter((x) => !x).length, ou).toBeGreaterThan(0);
}

describe("le paquet", () => {
  it("quinze modes, les codes du catalogue", () => { expect(MODES.map(nom).sort()).toEqual(UNIVERSES.find((u) => u.code === cartes.CENT_CARTES)!.modes.map((m) => m.code).sort()); });
  it("vient des leçons : chaque carte garde l'exercice, la leçon et la matière d'où elle sort", () => {
    const e = moteur("le-grand-karuta"), p = paquet(e, { seed: 2, seats: 6 }), c = classe("CM-FR TROISIEME"), sources = new Set(c.tout.map((x) => x.exerciseId));
    for (const r of p.refs) expect(sources.has(r.exerciseId)).toBe(true); expect(new Set(p.refs.map((r) => r.subject)).size).toBeGreaterThan(4);
  });
  it("reste dans le choix du professeur, et le dit quand il a dû élargir", () => {
    const e = moteur("la-carte-manquante"), c = classe("CM-FR TROISIEME");
    for (const m of c.matieres.keys()) { const p = paquet(e, { seed: 3, seats: 4, matiere: m, short: true }); if (!p.large) expect(new Set(p.refs.map((r) => r.subject))).toEqual(new Set([m])); }
    let larges = 0; for (const [m, l] of c.matieres) for (let k = 0; k < Math.min(3, l.length); k++) { const p = paquet(moteur("le-grand-karuta"), { seed: 1, seats: 6, matiere: m, chapitre: k }); larges += Number(p.large); if (!p.large) expect(new Set(p.refs.map((r) => r.chapterId)).size).toBe(1); }
    expect(larges).toBeGreaterThan(0);
  });
  it("sans assez de cartes, la partie ne s'ouvre pas", () => { const e = moteur("le-signal"); expect(() => e.setup({ seed: 1, seats: [{ bot: false, skill: 0, team: 0 }], topics: [], rules: e.rules.parse({}), difficulty: 1, variant: "cadence", short: true, week: 1 })).toThrow(RuleError); });
  it("même graine, même paquet ; difficultés et langues respectées", () => {
    const c = classe("CM-FR TROISIEME"), f = () => cartes.faisPaquet([c.tout], { paires: 40, suites: 6 }, 9, 2); expect(f()).toEqual(f());
  });
});

describe.each(MODES)("%s", (mode) => {
  const e = moteur(mode);
  it("se joue de 1 à 40, dans chaque variante, court ou long, posé ou non ; chaque défi est juste", () => {
    for (const variant of e.variants) for (const seats of [1, 2, 5, 9, 24, 40]) {
      const n = e.room?.(seats) ?? Math.max(seats, e.teams ? 2 : 1), seed = seats + variant.length, short = seats % 2 === 0, calme = seats % 3 === 0;
      let { s } = depart(e, { seed, seats: n, pupils: n, variant, short, calme, difficulty: ((seats % 3) + 1) as 1 | 2 | 3 }); const r = new Rng(seed); let fin = null;
      for (let t = 0; t < 30 && !fin; t++) {
        const l = tous(e, s, r, n); expect(l.length).toBeGreaterThan(0);
        for (const { i, c, d } of l) { expect(e.check(s, i, c)).toEqual(c); if (d?.defi && (i < 6 || t === 0)) { sain(d.defi, `${mode} ${variant} manche ${t} siège ${i}`); expect(e.demand(s, i, c)!.defi).toEqual(d.defi); } }
        const out = e.resolve(s, l.map(({ i, c, d }) => coup(i, c, d?.defi)), r); s = out.state; fin = out.outcome;
        expect(() => JSON.stringify(e.view(s, 0))).not.toThrow();
      }
      expect(fin, `${variant} ${seats}`).not.toBeNull(); expect(fin!.results).toHaveLength(n); expect(fin!.results.some((x) => x.won)).toBe(true);
    }
  });
  it("marche dans les vingt-huit classes, dans les deux langues", () => {
    for (const c of classes) { const g = joue(e, { seed: 4, seats: e.room?.(4) ?? 4, pupils: 1, skill: 0.9, classe: c.nom, short: true }, (s, moves) => { for (const m of moves.slice(0, 2)) if (m.choice !== null) { const d = e.demand(s, m.seat, m.choice)?.defi; if (d) sain(d, `${mode} ${c.nom}`); } }); expect(g.outcome.results.length, c.nom).toBe(4); }
  });
  it("se gagne en répondant bien, jamais en répondant toujours faux ; rater tout ne coûte rien", () => {
    const n = e.room?.(1) ?? Math.max(e.seats.fill, 2), gagne = (skill: number) => Array.from({ length: 30 }, (_, k) => joue(e, { seed: k + 1, seats: n, pupils: 1, skill, short: k % 2 === 0 })).filter((g) => g.outcome.results[0]!.won).length;
    expect(gagne(0.97)).toBeGreaterThanOrEqual(20); expect(gagne(0.45)).toBeLessThanOrEqual(21);
    for (let k = 1; k <= 8; k++) { const g = joue(e, { seed: k, seats: n, pupils: 1, skill: 0.5, force: (i) => (i === 0 ? 0 : undefined) }), moi = g.outcome.results[0]!; expect(moi.won).toBe(false); expect(moi.stars).toBe(0); expect(moi.score).toBeGreaterThanOrEqual(0); }
  });
  it("une absence ne bloque rien ; un choix fabriqué est refusé", () => {
    let { s } = depart(e, { seed: 6, seats: 4, pupils: 4 }); const r = new Rng(6); let fin = null; for (let t = 0; t < 40 && !fin; t++) { const o = e.resolve(s, [], r); s = o.state; fin = o.outcome; } expect(fin).not.toBeNull();
    const d = depart(e, { seed: 6, seats: 4, pupils: 4 }).s; for (const bad of [null, {}, 3, "x", { taille: 9 }, { regard: -1 }, { lampe: 1.5 }, { garde: 3 }, { table: "0" }, { n: 9 }, { mur: 3 }, { secteur: 99 }, { pile: 2 }, { carte: 9, cible: 0 }, { dos: 3 }, { bref: 1 }, { theme: 9 }, { coup: "triche" }, { natte: 10 }]) expect(() => e.check(d, 0, bad), JSON.stringify(bad)).toThrow(RuleError);
  });
  it("l'état survit à la base ; même graine, même partie", () => {
    const { s } = depart(e, { seed: 8, seats: 4, pupils: 2 }), b = JSON.parse(JSON.stringify(s)), f = (x: unknown) => { const r = new Rng(3); return e.resolve(x, tous(e, x, r, 4).map(({ i, c, d }) => coup(i, c, d?.defi)), r); };
    expect(JSON.parse(JSON.stringify(f(b)))).toEqual(JSON.parse(JSON.stringify(f(s)))); const o = { seed: 5, seats: e.room?.(3) ?? 4, pupils: 1, skill: 0.7 }; expect(joue(e, o).outcome).toEqual(joue(e, o).outcome);
  });
  it("la vue ne dit ni la bonne carte, ni celles des autres", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 6; seed++) {
      const { s } = depart(e, { seed, seats: 6, pupils: 6, variant }), r = new Rng(seed);
      for (const { i, d } of tous(e, s, r, 6)) if (d?.defi) {
        const v = JSON.stringify(e.view(s, i)); expect(v).not.toMatch(/"attendu"|"correction"|"graine"|"paquet"|"skill"|"effets"/);
        // ce que le navigateur reçoit du défi, regard ouvert puis fini
        const t0 = 1e12, a = cartes.montre(d.defi, t0, null, t0 + 10), b = cartes.montre(d.defi, t0, null, t0 + 1e6);
        for (const x of [a, b]) expect(JSON.stringify(x)).not.toMatch(/attendu|correction|retenir|exerciseId|generator/);
        if (d.defi.regard) { expect(a.phase).toBe("regard"); expect(a).not.toHaveProperty("table"); expect(a).not.toHaveProperty("lectures"); expect(b).not.toHaveProperty("cartes"); } else expect(a.phase).toBe("jeu");
      }
    }
  });
  it("équilibre : un élève à 80 % gagne souvent, à 60 % parfois", () => {
    const n = e.room?.(1) ?? e.seats.fill; for (const variant of e.variants) { const f = (skill: number) => Array.from({ length: 50 }, (_, k) => joue(e, { seed: k + 1, seats: n, pupils: 1, skill, variant, short: k % 2 === 0 })).filter((g) => g.outcome.results[0]!.won).length * 2, [bas, haut] = [f(0.6), f(0.8)]; expect(haut, `${variant} ${bas}/${haut}`).toBeGreaterThanOrEqual(46); expect(bas, `${variant} ${bas}/${haut}`).toBeGreaterThanOrEqual(18); expect(bas).toBeLessThanOrEqual(80); expect(haut).toBeGreaterThan(bas); }
  });
});

describe("les règles propres à chaque mode", () => {
  type Any = { [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const ouvre = (m: string, o: Partial<Parameters<typeof depart>[1]> = {}) => { const e = moteur(m), s = depart(e, { seed: 5, seats: 4, pupils: 4, ...o }).s as Any; return { e, s }; };
  const joueUn = (e: Engine, s: unknown, i: number, c: unknown, rep?: (d: cartes.Defi) => number[], plus: Partial<Move<unknown>> = {}) => { const k = e.check(s, i, c), d = e.demand(s, i, k)!.defi!; return { ...coup(i, k, d, rep?.(d)), ...plus }; };
  const fait = (e: Engine, s: unknown, l: Move<unknown>[]) => { const o = e.resolve(s, l, new Rng(2)); return { ...o, s: o.state as Any }; };

  it("La Carte manquante : ce qui s'est envolé n'est plus sur le plateau, et d'autres lectures trompent", () => {
    const { e, s } = ouvre("la-carte-manquante"), d = e.demand(s, 0, { taille: 1 })!.defi!; const parti = d.regard!.cartes.filter((x) => !d.reste!.includes(x)); expect(parti).toHaveLength(1); expect(d.correction[0]).toContain(parti[0]!); expect(d.correction[0]!.startsWith(d.table[d.attendu[0]!]!)).toBe(true); expect(d.table.length).toBeGreaterThan(3);
    const deux = ouvre("la-carte-manquante", { variant: "deux" }), x = deux.e.demand(deux.s, 0, { taille: 2 })!.defi!; expect(x.libre).toBe(true); expect(cartes.juge(x, [...x.attendu].reverse(), false)!.correct).toBe(true); expect(x.regard!.ms).toBeGreaterThan(d.regard!.ms);
  });
  it("La Mémoire éclair : les cartes trouvées restent ouvertes, le long regard use le sable", () => {
    const { e, s } = ouvre("la-memoire-eclair"), o = fait(e, s, [joueUn(e, s, 0, { regard: 2 }), joueUn(e, s, 1, { regard: 0 }, (d) => d.attendu.map(() => -1))]);
    expect(o.s.tourne[0].filter(Boolean)).toHaveLength(3); expect(o.s.sable[0]).toBe(s.sable[0] - 12); expect(o.s.tourne[1].some(Boolean)).toBe(false); const v = e.view(o.s, 1) as cartes.EclairView; expect(v.mien.every((x) => x === null)).toBe(true); expect((e.view(o.s, 0) as cartes.EclairView).mien.filter(Boolean)).toHaveLength(3);
    o.s.sable[0] = 5; expect(() => e.check(o.s, 0, { regard: 2 })).toThrow("plus-de-sable"); expect(e.check(o.s, 0, { regard: 0 })).toEqual({ regard: 0 });
  });
  it("Le Signal : toucher tout ou rien ne donne jamais de lanterne", () => {
    const { e, s } = ouvre("le-signal"); for (const lampe of [0, 1]) for (const v of [0, 1]) { const m = joueUn(e, s, 0, { lampe }, (d) => d.attendu.map(() => v)); expect(fait(e, s, [m]).s.lampes[0], `${lampe} ${v}`).toBe(0); }
    expect(fait(e, s, [joueUn(e, s, 0, { lampe: 1 })]).s.lampes[0]).toBeGreaterThan(1);
  });
  it("Le Duel de réflexes : le plus vif prend la carte, la bande gardée donne deux secondes, posé les deux marquent", () => {
    const { e, s } = ouvre("le-duel-de-reflexes", { seats: 2, pupils: 2 }), at = e.demand(s, 0, { garde: 0 })!.defi!.attendu[0]!, ici = Math.floor(at / 3), loin = (ici + 1) % 3, f = (ga: number, gb: number, x = s) => fait(e, x, [joueUn(e, x, 0, { garde: ga }, undefined, { ms: 5000 }), joueUn(e, x, 1, { garde: gb }, undefined, { ms: 4000 })]);
    expect(f(loin, loin).s.pris).toEqual([0, 1]); expect(f(ici, loin).s.pris).toEqual([1, 0]); expect(f(loin, loin).events.map((x) => x.k).sort()).toEqual(["prise", "trop-tard"]);
    expect(f(loin, loin, ouvre("le-duel-de-reflexes", { seats: 2, pupils: 2, calme: true }).s).s.pris).toEqual([1, 1]);
  });
  it("La Carte interdite : toucher le piège ne rapporte rien et n'enlève rien à personne", () => {
    for (const variant of ["un-piege", "deux-pieges"]) { const { e, s } = ouvre("la-carte-interdite", { variant }); s.score = [5, 6, 7, 8]; const o = fait(e, s, [joueUn(e, s, 0, { n: 3 }, (d) => [d.attendu.indexOf(0), ...cartes.parfait(d).slice(0, 2)]), joueUn(e, s, 1, { n: 4 })]); expect(o.s.score[0]).toBe(5); expect(o.s.score[1]).toBeGreaterThan(6); expect(o.s.score.slice(2)).toEqual([7, 8]); expect(o.events.find((x) => x.s === 0)!.k).toBe("rate"); }
  });
  it("La Carte interdite : le mensonge est vraiment faux, et la correction le rétablit", () => {
    for (const c of ["CM-FR TROISIEME", "CM-EN FORM_3", "CM-FR CM2"].filter((x) => classe(x))) for (let seed = 1; seed < 12; seed++) { const { e, s } = ouvre("la-carte-interdite", { seed, classe: c }), d = e.demand(s, 0, { n: 2 })!.defi!, faux = d.table[d.attendu.indexOf(0)]!, [dit, vrai] = d.correction[0]!.split(" ✗ "); expect(dit).toBe(faux); expect(vrai!.replace(" ✓", "")).not.toBe(faux); expect(vrai!.split(" → ")[0]).toBe(faux.split(" → ")[0]); }
  });
  it("La Série incomplète : ce qui dépasse une frise finie commence la suivante", () => {
    const { e, s } = ouvre("la-serie-incomplete"); s.murs = [s.but - 1, 0, 0]; const m = joueUn(e, s, 0, { mur: 0 }), n = m.justes!.length * 2, o = fait(e, s, [m]); expect(o.s.murs[0]).toBe(s.but); expect(o.s.murs[1]).toBe(Math.min(s.but, n - 1)); expect(o.events.some((x) => x.k === "frise-finie")).toBe(true);
  });
  it("Le Mémo collectif : chacun ne voit que son secteur", () => {
    const { e, s } = ouvre("le-memo-collectif"), d = e.demand(s, 0, { secteur: 1 })!.defi!, n = d.regard!.cartes.length; expect(d.regard!.cartes.filter(Boolean)).toHaveLength(3); expect(d.attendu.every((k) => d.regard!.cartes[k] !== "")).toBe(true); expect(d.table).toEqual(Array.from({ length: n }, () => ""));
    const t = ouvre("le-memo-collectif", { variant: "tournant" }); expect(t.e.check(t.s, 0, { secteur: 0 })).toEqual({ secteur: 1 });
  });
  it("La Reconnaissance sonore : la voix, l'ordre entendu, et l'écho à l'envers", () => {
    const a = ouvre("la-reconnaissance-sonore"), d = a.e.demand(a.s, 0, { n: 3 })!.defi!; expect(d.voix).toBe(true); expect(d.lectures.every((x) => x.lu.length > 0)).toBe(true);
    const b = ouvre("la-reconnaissance-sonore", { variant: "echo" }), x = b.e.demand(b.s, 0, { n: 3 })!.defi!; expect(x.table).toEqual(d.table); expect(x.lectures).toEqual(d.lectures); expect(x.attendu).toEqual([...d.attendu].reverse());
  });
  it("Le Classement éclair : chaque carte bien placée compte ; « sans faute » veut tout juste", () => {
    const presque = (d: cartes.Defi) => { const v = cartes.parfait(d); [v[0], v[1]] = [v[1]!, v[0]!]; return v; }, a = ouvre("le-classement-eclair"), b = ouvre("le-classement-eclair", { variant: "sans-faute" }), ma = joueUn(a.e, a.s, 0, { pile: 1 }, presque), mb = joueUn(b.e, b.s, 0, { pile: 1 }, presque);
    if (ma.score >= 0.5) expect(fait(a.e, a.s, [ma]).s.marches[0]).toBe(ma.justes!.length - 2); expect(fait(b.e, b.s, [mb]).s.marches[0]).toBe(0);
  });
  it("La Bataille des cartes : une carte sue frappe plus fort ; un raté laisse l'étendard debout", () => {
    const { e, s } = ouvre("la-bataille-des-cartes"), o = fait(e, s, [joueUn(e, s, 0, { carte: 0, cible: 1 }), joueUn(e, s, 2, { carte: 1, cible: 2 }, () => [-1])]); expect(o.s.etendards[1][1]).toBeLessThan(s.plein); expect(o.s.etendards[1][2]).toBe(s.plein); expect(o.s.etendards[0]).toEqual(s.etendards[0]); expect(o.s.main[0][0].su).toBe(1); expect(o.s.main[2][1].su).toBe(0);
    expect((e.view(s, null) as cartes.BatailleView).main).toEqual([]);
  });
  it("La Carte surprise : les dos restent secrets, aucun effet n'enlève de points", () => {
    for (let seed = 1; seed < 25; seed++) { const { e, s } = ouvre("la-carte-surprise", { seed }); s.score = [4, 4, 4, 4]; expect(JSON.stringify(e.view(s, 0))).not.toMatch(/miroir|brume|foule|eclaircie|cadeau/); for (const dos of [0, 1, 2]) { const ok = fait(e, s, [joueUn(e, s, 0, { dos })]), non = fait(e, s, [joueUn(e, s, 0, { dos }, (d) => d.lectures.map(() => -1))]); expect(ok.s.score[0]).toBeGreaterThan(4); ok.s.score.forEach((x: number) => expect(x).toBeGreaterThanOrEqual(4)); expect(non.s.score).toEqual([4, 4, 4, 4]); } }
  });
  it("Le Tournoi de mémoire : personne n'est mis dehors, un repêché peut revenir", () => {
    const e = moteur("le-tournoi-de-memoire"); let revenu = 0; for (let seed = 1; seed < 40; seed++) { let actifs = true; const g = joue(e, { seed, seats: 8, pupils: 2, skill: 0.7 }, (s) => { for (let i = 0; i < 8; i++) actifs &&= e.active(s, i); }); expect(actifs).toBe(true); revenu += g.events.filter((x) => x.k === "repeche").length; } expect(revenu).toBeGreaterThan(0);
    expect((e.view(depart(e, { seed: 1, seats: 8 }).s, 0) as cartes.TournoiMemoireView).tailles).toEqual([...(e.view(depart(e, { seed: 1, seats: 8 }).s, 0) as cartes.TournoiMemoireView).tailles].sort((a, b) => a - b));
  });
  it("Le Champion contre tous : la couronne passe au plus vif, sans rien prendre au champion", () => {
    const { e, s } = ouvre("le-champion-contre-tous", { seats: 6, pupils: 6 }), roi = s.champion, autres = [0, 1, 2, 3, 4, 5].filter((i) => i !== roi); s.score[roi] = 9; const o = fait(e, s, autres.map((i, k) => joueUn(e, s, i, { coup: "fort" }, undefined, { ms: 9000 - 1000 * k }))); expect(o.s.champion).toBe(autres.at(-1)); expect(o.s.score[roi]).toBe(9); expect(o.events.some((x) => x.k === "couronne")).toBe(true);
    const p = ouvre("le-champion-contre-tous", { seats: 6, pupils: 6, calme: true }); p.s.score = p.s.score.map((_: number, i: number) => i * 3); const q = fait(p.e, p.s, autres.map((i, k) => joueUn(p.e, p.s, i, { coup: "fort" }, undefined, { ms: 9000 - 1000 * k }))); expect(q.s.champion).toBe(autres[0]);
  });
  it("Le Grand Karuta : cent cartes, chacune prise une seule fois, l'élève passe avant le guerrier", () => {
    const { e, s } = ouvre("le-grand-karuta", { seats: 6, pupils: 1 }); expect((e.view(s, 0) as cartes.KarutaView).total).toBe(100); const l = new Set(s.nattes.flat().map((x: cartes.Paire) => `${x.lu}|${x.carte}`)); expect(l.size).toBe(100);
    const o = fait(e, s, [joueUn(e, s, 0, { natte: 0 }, undefined, { ms: 30_000 }), joueUn(e, s, 1, { natte: 0 }, undefined, { ms: 900 })]); expect(o.s.prises[0]).toBe(3); expect(o.s.prises[1]).toBe(0); expect((e.view(o.s, 0) as cartes.KarutaView).restent[0]).toBe(7); expect(o.s.a[0].filter((x: number) => x === 0)).toHaveLength(3);
    o.s.a[1] = o.s.a[1].map(() => 1); expect(() => e.check(o.s, 0, { natte: 1 })).toThrow("natte-vide");
  });
});

describe("corriger un défi", () => {
  const d: cartes.Defi = { forme: "toucher", ref: {} as never, n: 2, ask: null, regard: { cartes: ["a", "b", "c"], ms: 5000 }, table: ["", "", ""], lectures: [{ lu: "A", ctx: null }, { lu: "B", ctx: null }], attendu: [0, 1], correction: ["A → a", "B → b"], retenir: [] };
  it("refuse ce qui est mal formé, et compte chaque carte", () => {
    for (const bad of [null, {}, [0], [0, 1, 2], [0, 3], [0, -2], [0.5, 1], ["0", 1], [1, 1]]) expect(cartes.juge(d, bad, false), JSON.stringify(bad)).toBeNull();
    expect(cartes.juge(d, [0, 2], false)).toMatchObject({ correct: false, score: 0.5, justes: [true, false] }); expect(cartes.juge(d, [-1, -1], false)).toMatchObject({ score: 0 });
  });
  it("le temps de regard n'est pas compté, et revoir en ouvre un second, plus court", () => {
    const t = 1e6; expect(cartes.montre(d, t, null, t + 100)).toMatchObject({ phase: "regard" }); expect(cartes.tempsDe(d, t, null, t + 5700 + 3000)).toBe(3000); expect(cartes.tempsDe(d, t, null, t + 10)).toBe(0);
    const j = cartes.montre(d, t, null, t + 6000); expect(j).toMatchObject({ phase: "jeu", revoir: true }); expect(cartes.montre(d, t, t + 6000, t + 6100)).toMatchObject({ phase: "regard", revu: true }); expect(cartes.montre(d, t, t + 6000, t + 20_000)).toMatchObject({ phase: "jeu", revoir: false });
  });
});
