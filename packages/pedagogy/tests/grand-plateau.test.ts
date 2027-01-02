/** Le Grand Plateau : chaque mode joué jusqu'au bout, et chaque règle essayée sur un plateau préparé. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { ENGINES, RuleError, type Engine, type Ev, type Move } from "../src/univers";
import { GRAND_PLATEAU } from "../src/univers/grand-plateau";
import { champion, type ChampionState } from "../src/univers/grand-plateau/champion";
import { chronometree, type ChronometreeState } from "../src/univers/grand-plateau/chronometree";
import { conquete, type ConqueteState } from "../src/univers/grand-plateau/conquete";
import { conteste, type ContesteState } from "../src/univers/grand-plateau/conteste";
import { duel, type DuelState } from "../src/univers/grand-plateau/duel";
import { encerclement, type EncerclementState } from "../src/univers/grand-plateau/encerclement";
import { frontieres, type FrontieresState } from "../src/univers/grand-plateau/frontieres";
import { grandeCarte, reliees, type CarteState } from "../src/univers/grand-plateau/carte";
import { maitre, type MaitreState } from "../src/univers/grand-plateau/maitre";
import { mysterieux, type MysterieuxState } from "../src/univers/grand-plateau/mysterieux";
import { partage, type PartageState } from "../src/univers/grand-plateau/partage";
import { reconstruction, type ReconstructionState } from "../src/univers/grand-plateau/reconstruction";
import { sacrifice, type SacrificeState } from "../src/univers/grand-plateau/sacrifice";
import { vivant, type VivantState } from "../src/univers/grand-plateau/vivant";
import { zones, type ZonesState } from "../src/univers/grand-plateau/zones";
import { LIBRE, NOYE, autour, bouge, carre, centres, clairieres, groupes, piece, taille, voisines, type Carte, type Pouvoir } from "../src/univers/grand-plateau/plan";
import { game } from "./plateau-equilibre";
import { TOPICS } from "./univers-sim";

const MODES = Object.entries(GRAND_PLATEAU), r = () => new Rng(5), plain = (x: unknown) => JSON.parse(JSON.stringify(x)) as unknown;
/** Une partie commencée : `n` places, les `real` premières à des élèves. */
function begin<S>(e: Engine<S, never, never, never> | unknown, n: number, o: { variant?: string; short?: boolean; real?: number; rules?: object; seed?: number } = {}): S {
  const x = e as Engine; return x.setup({ seed: o.seed ?? 3, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= (o.real ?? n), skill: 0.6, team: x.teams ? i % 2 : 0 })), topics: TOPICS, rules: x.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? x.variants[0]!, short: o.short ?? false, week: 2 }) as S;
}
const mv = <C>(seat: number, choice: C, ok: boolean | number = true, ms?: number): Move<C> => ({ seat, choice, score: Number(ok), strength: Number(ok), ...(ms === undefined ? {} : { ms }) });
const kinds = (ev: Ev[]) => ev.map((x) => x.k), blank = (s: { own: number[] }) => { s.own = s.own.map(() => LIBRE); }, code = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof RuleError) return e.code; throw e; } return null; };

describe("le plan", () => {
  const all: Carte[] = [carre(7), { forme: "ruche", w: 9, h: 6 }, { forme: "colline", w: 3, h: 0 }, { forme: "mur", w: 8, h: 6 }];
  it("se touchent dans les deux sens, et jamais soi-même", () => { for (const c of all) for (const near of [voisines(c), autour(c)]) near.forEach((l, i) => { expect(l).not.toContain(i); expect(new Set(l).size).toBe(l.length); for (const j of l) expect(near[j]).toContain(i); }); expect(taille(all[2]!)).toBe(37); expect(voisines(all[2]!)[18]).toHaveLength(6); });
  it("un mouvement déplace sans rien perdre", () => { const c = carre(6); for (const m of [{ k: "ligne", i: 2, d: 1 }, { k: "colonne", i: 5, d: -1 }, { k: "tour", x: 1, y: 2, n: 3, d: 1 }, { k: "tour", x: 0, y: 0, n: 2, d: -1 }] as const) expect([...bouge(c, m)].sort((a, b) => a - b)).toEqual(Array.from({ length: 36 }, (_, i) => i)); expect(bouge(c, { k: "tour", x: 0, y: 0, n: 2, d: 1 })[0]).toBe(1); });
  it("une pièce tourne, et refuse de dépasser", () => { const c = carre(5); expect(piece(c, 12, 3, 0)).toEqual([12, 13, 17]); expect(piece(c, 12, 3, 1)).toEqual([12, 17, 11]); expect(piece(c, 4, 2, 0)).toBeNull(); expect(centres(c)).toHaveLength(25); });
});

it("quinze modes, tous au catalogue", () => { expect(MODES).toHaveLength(15); for (const [k] of MODES) expect(ENGINES[`grand-plateau/${k}`]).toBeTruthy(); });

describe.each(MODES)("%s", (mode, e) => {
  it("se joue jusqu'au bout dans chaque variante, courte et longue, seul, à plusieurs et au complet", () => {
    for (const variant of e.variants) for (const short of [true, false]) for (const n of [...new Set([1, 2, 3, 7, Math.min(24, e.seats.max), e.seats.max])].filter((x) => x <= e.seats.max)) {
      if (n > 24 && !short) continue; const g = game(e, { seed: n * 3 + Number(short), pupils: Array.from({ length: n }, () => 0.7), variant, short }), o = g.outcome;
      expect(o.results.length).toBeGreaterThanOrEqual(Math.max(n, e.seats.min)); expect(o.results.length).toBeLessThanOrEqual(e.seats.max);
      for (const x of o.results) { expect(Number.isFinite(x.score)).toBe(true); expect(x.rank).toBeGreaterThanOrEqual(1); expect([0, 1, 2, 3]).toContain(x.stars); if (x.won) expect(x.stars).toBeGreaterThan(0); if (!x.won && o.reason !== "egalite" && o.reason !== "maitre-egal" && mode !== "le-duel-des-strateges") expect(x.stars).toBe(0); }
      expect(o.won).toBe(o.results.some((x) => x.won));
    }
  }, 60_000);
  it("se gagne et se perd, seul face aux guerriers", () => {
    const won = (p: number) => Array.from({ length: 60 }, (_, i) => game(e, { seed: i + 11, pupils: [p] }).outcome.results[0]!.won);
    expect(won(0.95)).toContain(true); expect(won(0.35)).toContain(false);
  }, 60_000);
  it("la même partie redonne le même résultat, et passe par la base sans changer", () => {
    const o = { seed: 21, pupils: [0.7, 0.5], keep: true }, a = game(e, o), b = game(e, o); expect(b.outcome).toEqual(a.outcome); expect(b.events).toEqual(a.events); for (const s of a.states) expect(plain(s)).toEqual(s);
  }, 30_000);
  it("les cases montrées comme libres se jouent ; les choix tordus sont refusés", () => {
    for (const s of game(e, { seed: 8, pupils: [0.7, 0.6], keep: true }).states.slice(0, -1)) {
      for (const seat of [0, 1]) if (e.active(s, seat)) { const v = e.view(s, seat) as { open?: number[] }; if (v.open && !["le-sacrifice-strategique", "le-duel-des-strateges"].includes(mode)) for (const at of v.open) expect(code(() => e.check(s, seat, { at, size: 1, turn: 0 }))).toBeNull(); }
      for (const bad of [null, 3, "x", {}, { at: -1 }, { at: 9999 }, { at: 1.5 }, { at: "0" }, { at: 0, size: 9 }, { act: "voler", at: 0 }]) { if (bad && typeof bad === "object" && (bad as { at?: unknown }).at === 0) continue; expect(code(() => e.check(s, 0, bad)), JSON.stringify(bad)).toBeTruthy(); }
    }
  });
  it("la vue de l'enseignant ne vise rien, et aucune vue ne dit qui est un guerrier", () => {
    const s = game(e, { seed: 4, pupils: [0.7, 0.6], keep: true }).states[1]!, keys = (x: unknown) => { const k = new Set<string>(); JSON.parse(JSON.stringify(x), (n, v: unknown) => { k.add(n); return v; }); return k; };
    for (const seat of [null, 0, 1]) for (const k of ["bot", "skill", "want", "bluff", "seed", "veil", "r"]) expect(keys(e.view(s, seat)).has(k), k).toBe(false);
    const t = e.view(s, null) as { open?: number[]; mine: unknown; sub?: { world: { open: number[] } } }; expect(t.mine).toBeNull(); expect(t.open ?? t.sub!.world.open).toEqual([]);
  });
});

describe("La Conquête", () => {
  it("les clairières reviennent à la seule couleur qui les touche deux fois", () => { const c = carre(5), own = Array.from({ length: 25 }, () => LIBRE); own[6] = 0; own[8] = 0; own[18] = 1; expect(clairieres(c, own)[7]).toBe(0); own[2] = 1; expect(clairieres(c, own)[7]).toBe(LIBRE); });
  it("deux couleurs à égalité laissent la case libre, la plus sûre passe devant sinon", () => {
    const s = begin<ConqueteState>(conquete, 4), at = s.own.indexOf(LIBRE); const tie = conquete.resolve(s, [mv(0, { at }), mv(1, { at })], r()); expect(tie.state.own[at]).toBe(LIBRE); expect(kinds(tie.events)).toContain("litige");
    const best = conquete.resolve(s, [mv(0, { at }, 0.8), mv(1, { at }, 1)], r()); expect(best.state.own[at]).toBe(1); expect(best.events).toContainEqual({ k: "devance", s: 0, t: at });
  });
  it("on pose à côté des siennes ; partout dans « semis » ; le centre est plus dur", () => { const s = begin<ConqueteState>(conquete, 4), far = Math.floor(s.own.length / 2); expect(code(() => conquete.check(s, 0, { at: far }))).toBe("trop-loin-des-tiennes"); const t = begin<ConqueteState>(conquete, 4, { variant: "semis" }); expect(conquete.check(t, 0, { at: far })).toEqual({ at: far }); expect(conquete.demand(t, 0, { at: far })!.difficulty).toBeGreaterThan(conquete.demand(t, 0, { at: t.own.indexOf(LIBRE) })!.difficulty); });
});
describe("L'Encerclement", () => {
  const ready = () => { const s = begin<EncerclementState>(encerclement, 2); blank(s); const w = s.carte.w, m = 2 * w + 2; s.own[m] = 1; s.own[m - w] = 0; s.own[m - 1] = 0; s.own[m + 1] = 0; return { s, w, m }; };
  it("un groupe sans case libre est pris, et la vue prévient avant", () => { const { s, w, m } = ready(); expect(encerclement.view(s, 0).alert).toContainEqual({ own: 1, cells: [m], last: m + w }); const o = encerclement.resolve(s, [mv(0, { at: m + w })], r()); expect(o.state.own[m]).toBe(LIBRE); expect(o.state.taken).toEqual([1, 0]); expect(o.events.find((x) => x.k === "capture")).toMatchObject({ s: 0, o: 0, n: 1, x: String(m) }); });
  it("le camp menacé se sauve en prolongeant son groupe", () => { const { s, w, m } = ready(), o = encerclement.resolve(s, [mv(1, { at: m + w })], r()); expect(o.state.own[m]).toBe(1); expect(o.state.taken).toEqual([0, 0]); expect(groupes(o.state.carte, o.state.own).find((g) => g.own === 1)!.cells).toEqual([m, m + w]); });
});
describe("Le Territoire contesté", () => {
  it("une pierre poussée perd son assise, puis change de couleur ; calée, elle tient", () => {
    const s = begin<ContesteState>(conteste, 4), at = s.top[0]!; for (const i of s.top) { s.own[i] = 1; s.grip[i] = 1; } s.own[at] = 1; s.grip[at] = 2;
    const one = conteste.resolve(s, [mv(0, { at })], r()).state; expect([one.own[at], one.grip[at]]).toEqual([1, 1]); const two = conteste.resolve(one, [mv(0, { at })], r()); expect([two.state.own[at], two.state.grip[at]]).toEqual([0, 1]); expect(kinds(two.events)).toContain("bascule");
    const held = conteste.resolve(one, [mv(0, { at }), mv(1, { at })], r()).state; expect([held.own[at], held.grip[at]]).toEqual([1, 1]);
  });
  it("le sommet ne rapporte qu'au camp qui le tient et qui réussit", () => { const s = begin<ContesteState>(conteste, 4); for (const i of s.top) { s.own[i] = 0; s.grip[i] = 1; } const at = s.top[0]!; expect(conteste.resolve(s, [mv(0, { at })], r()).state.score).toEqual([5, 0]); expect(conteste.resolve(s, [mv(0, { at }, false), mv(1, { at: s.own.indexOf(1) }, false)], r()).state.score).toEqual([0, 0]); });
  it("« mobile » : la prochaine butte est annoncée, puis devient le sommet", () => { let s = begin<ContesteState>(conteste, 4, { variant: "mobile" }); const next = s.next!; expect(conteste.view(s, 0).next).toEqual(next); for (let i = 0; i < 3; i++) s = conteste.resolve(s, [], r()).state; expect(s.top).toEqual(next); expect(s.next).not.toEqual(next); });
});
describe("Le Sacrifice stratégique", () => {
  /** Deux couleurs touchent le même piton, avec de quoi payer. */
  const ready = () => { const s = begin<SacrificeState>(sacrifice, 4); blank(s); const p = s.peaks[1]!, near = autour(s.carte)[p.at]!, free = s.own.map((_, i) => i).filter((i) => !near.includes(i) && !s.peaks.some((q) => q.at === i)); s.own[near[0]!] = 0; s.own[near[near.length - 1]!] = 1; free.slice(0, 5).forEach((i) => { s.own[i] = 0; }); free.slice(5, 10).forEach((i) => { s.own[i] = 1; }); return { s, p, a: free.slice(0, 5), b: free.slice(5, 10) }; };
  it("la plus grosse mise prend le piton, l'autre garde ses pierres", () => { const { s, p, a, b } = ready(), o = sacrifice.resolve(s, [mv(0, { at: p.at, give: a.slice(0, 2) }), mv(1, { at: p.at, give: b.slice(0, 3) })], r()); expect(o.state.own[p.at]).toBe(1); expect(a.every((i) => o.state.own[i] === 0)).toBe(true); expect(b.slice(0, 3).every((i) => o.state.own[i] === LIBRE)).toBe(true); expect(kinds(o.events)).toEqual(["sacrifice", "mise-battue"]); });
  it("deux mises égales ne coûtent rien ; un raté ne donne aucune pierre", () => { const { s, p, a, b } = ready(); for (const ok of [true, false]) { const o = sacrifice.resolve(s, [mv(0, { at: p.at, give: a.slice(0, 2) }, ok), mv(1, { at: p.at, give: b.slice(0, 2) }, ok)], r()); expect(o.state.own).toEqual(s.own); } });
  it("on ne donne que ses pierres, assez, pas trop", () => { const { s, p, a, b } = ready(), t = (give: unknown) => code(() => sacrifice.check(s, 0, { at: p.at, give })); expect([t([a[0]]), t([...a, a[0]]), t([a[0], b[0]]), t(a), t(undefined), t(a.slice(0, 2))]).toEqual(["mise-trop-petite", "mise-invalide", "mise-invalide", "mise-trop-grande", "mise-invalide", null]); });
});
describe("Le Plateau mystérieux", () => {
  it("la vue ne dit ni la matière ni la gemme d'une case fermée", () => { for (const st of game(mysterieux as unknown as Engine, { seed: 9, pupils: [0.7, 0.7], keep: true }).states as MysterieuxState[]) for (const seat of [null, 0, 1]) { const v = mysterieux.view(st, seat), known = seat === null ? [] : st.known[st.col[seat]!]!; st.own.forEach((o, i) => { if (o === LIBRE && !known.includes(i)) { expect([v.zone[i], v.gem[i], v.count[i]]).toEqual([-1, null, null]); } }); } });
  it("sonder n'apprend la case qu'à sa couleur, et la laisse fermée", () => { const s = begin<MysterieuxState>(mysterieux, 4), o = mysterieux.resolve(s, [mv(0, { at: 5, sonde: true })], r()); expect(o.state.own[5]).toBe(LIBRE); expect(mysterieux.view(o.state, 0).gem[5]).toBe(s.gem[5]); expect(mysterieux.view(o.state, 1).gem[5]).toBeNull(); expect(o.events.find((x) => x.k === "sonde")!.to).toEqual([0]); expect(o.events.find((x) => x.k === "sonde-autre")!.to).toEqual([1, 2, 3]); expect(code(() => mysterieux.check(o.state, 0, { at: 5, sonde: true }))).toBe("deja-sondee"); });
  it("« échos » : le nombre ne se montre qu'à qui a ouvert", () => { const s = begin<MysterieuxState>(mysterieux, 4, { variant: "echos" }); s.own[7] = 1; expect(mysterieux.view(s, 1).count[7]).not.toBeNull(); expect(mysterieux.view(s, 0).count[7]).toBeNull(); });
});
describe("La Conquête chronométrée", () => {
  it("le sable coule selon le temps de réponse, sans dépasser le plafond, même après un raté", () => { const s = begin<ChronometreeState>(chronometree, 4), o = chronometree.resolve(s, [mv(0, { at: 0, size: 1, turn: 0 }, true, 12_000), mv(1, { at: 20, size: 1, turn: 0 }, false, 86_400_000)], r()).state; expect([s.left[0]! - o.left[0]!, s.left[1]! - o.left[1]!]).toEqual([12, 120]); expect(o.own[20]).toBe(LIBRE); });
  it("sablier vide : plus de coup, mais les pierres restent", () => { const s = begin<ChronometreeState>(chronometree, 4); s.left[0] = 5; const o = chronometree.resolve(s, [mv(0, { at: 0, size: 3, turn: 0 }, true, 30_000)], r()); expect(o.state.left[0]).toBe(0); expect(chronometree.active(o.state, 0)).toBe(false); expect(o.state.own.filter((x) => x === 0)).toHaveLength(3); expect(kinds(o.events)).toContain("sablier-vide"); });
  it("une pièce doit tenir ; un grand chantier est plus dur", () => { const s = begin<ChronometreeState>(chronometree, 4), w = s.carte.w; expect(code(() => chronometree.check(s, 0, { at: w - 1, size: 2, turn: 0 }))).toBe("piece-ne-tient-pas"); expect(chronometree.demand(s, 0, { at: 0, size: 3, turn: 0 })!.difficulty).toBe(3); });
});
describe("Le Duel des stratèges", () => {
  const ready = () => begin<DuelState>(duel, 2);
  it("contrer au bon endroit prend la case et rapporte en plus", () => { const s = ready(), o = duel.resolve(s, [mv(0, { act: "poser", at: 12 }), mv(1, { act: "contrer", at: 12 })], r()); expect(o.state.tables[0]!.own[12]).toBe(1); expect(duel.view(o.state, 1).scores).toEqual([0, 6]); expect(duel.view(o.state, 1).ready).toBe(false); expect(code(() => duel.check(o.state, 1, { act: "contrer", at: 0 }))).toBe("contre-repos"); });
  it("contrer dans le vide ne prend rien ; un contre raté ne se paie pas", () => { const s = ready(), o = duel.resolve(s, [mv(0, { act: "poser", at: 3 }), mv(1, { act: "contrer", at: 12 })], r()); expect(o.state.tables[0]!.own[3]).toBe(0); expect(o.state.tables[0]!.own[12]).toBe(LIBRE); expect(kinds(o.events)).toContain("contre-vide"); const m = duel.resolve(s, [mv(1, { act: "contrer", at: 12 }, false)], r()).state; expect(duel.view(m, 1).ready).toBe(true); });
  it("relier prend deux petites cases voisines, sauf celle qu'une pose vient de prendre", () => { const s = ready(); s.value = s.value.map(() => 1); const o = duel.resolve(s, [mv(0, { act: "relier", at: 0, to: 1 }), mv(1, { act: "poser", at: 1 })], r()).state.tables[0]!; expect([o.own[0], o.own[1]]).toEqual([0, 1]); expect(code(() => duel.check(s, 0, { act: "relier", at: 0, to: 2 }))).toBe("pas-voisines"); s.value[1] = 3; expect(code(() => duel.check(s, 0, { act: "relier", at: 0, to: 1 }))).toBe("case-trop-haute"); });
  it("« voilé » : la valeur du centre ne part pas avant la prise ; une classe joue plusieurs tables", () => { const s = begin<DuelState>(duel, 6, { variant: "voile" }); expect(duel.view(s, 0).value[12]).toBeNull(); expect(s.tables).toHaveLength(3); expect(duel.view(s, 3).foes).toContain(3); const o = duel.resolve(s, [mv(2, { act: "poser", at: 12 })], r()); expect(o.state.tables.map((t) => t.own[12])).toEqual([LIBRE, 0, LIBRE]); expect(o.events.every((x) => x.k === "rate" || x.to?.length === 2)).toBe(true); });
});
describe("La Grande carte", () => {
  it("couper la route retire les provinces du score, et on ne part plus de là", () => {
    const s = begin<CarteState>(grandeCarte, 8), w = s.carte.w, home = s.capital[0]; blank(s); for (let k = 0; k < 4; k++) s.own[home + k] = 0; s.own[s.capital[1]] = 1; s.city = []; expect(reliees(s).filter(Boolean)).toHaveLength(5); expect(grandeCarte.view(s, 0).scores[0]).toBe(6);
    s.own[home + 1] = 1; expect(grandeCarte.view(s, 0).scores[0]).toBe(3); expect(grandeCarte.view(s, 0).open).not.toContain(home + 4); expect(w).toBeGreaterThan(5);
  });
  it("une capitale ne se prend pas ; reprendre coûte le double ; à beaucoup, il faut plusieurs pierres", () => { const s = begin<CarteState>(grandeCarte, 40); expect(s.need).toBe(3); expect(code(() => grandeCarte.check(s, 0, { at: s.capital[1] }))).toBe("capitale"); const at = grandeCarte.view(s, 0).open[0]!, o = grandeCarte.resolve(s, [mv(0, { at }), mv(2, { at })], r()).state; expect(o.own[at]).toBe(LIBRE); expect(grandeCarte.resolve(o, [mv(4, { at })], r()).state.own[at]).toBe(0); });
  it("« brouillard » : on ne voit pas les pierres envoyées par l'autre camp", () => { const s = begin<CarteState>(grandeCarte, 40, { variant: "brouillard" }), at = grandeCarte.view(s, 0).open[0]!, o = grandeCarte.resolve(s, [mv(0, { at })], r()).state; expect(grandeCarte.view(o, 2).push[at]).toEqual([1, 0]); expect(grandeCarte.view(o, 1).push[at]).toEqual([0, 0]); });
});
describe("Les Zones spéciales", () => {
  const on = (p: Pouvoir) => { const s = begin<ZonesState>(zones, 4, { rules: {} }), at = 2 * s.carte.w + 3; blank(s); s.own[at - 1] = 0; s.zones = [{ at, p }]; return { s, at, w: s.carte.w }; };
  const play = (s: ZonesState, at: number, ok = true) => zones.resolve(s, [mv(0, { at }, ok)], r());
  it("source et miroir ajoutent une pierre, la forge vaut plus, le phare compte ses voisines", () => { for (const [p, n] of [["source", 3], ["miroir", 3], ["forge", 2], ["phare", 2]] as const) { const { s, at } = on(p), o = play(s, at).state; expect(o.own.filter((x) => x === 0), p).toHaveLength(n); if (p === "forge") expect(zones.view(o, 0).scores[0]).toBe(5); if (p === "phare") expect(zones.view(o, 0).scores[0]).toBe(3); if (p === "miroir") expect(o.own[o.own.length - 1 - at]).toBe(0); } });
  it("l'éboulis fait rouler des pierres adverses, jamais les siennes", () => { const { s, at, w } = on("eboulis"); s.own[at + 1] = 1; s.own[at + w] = 1; s.own[at - w] = 1; const o = play(s, at).state; expect(o.own.filter((x) => x === 1)).toHaveLength(1); expect(o.own[at - 1]).toBe(0); });
  it("le pont sert une fois, et un raté ne réveille rien", () => { const { s, at } = on("pont"), o = play(s, at).state, far = o.own.length - 1; expect(zones.view(o, 0).bridge).toBe(true); expect(zones.check(o, 0, { at: far })).toEqual({ at: far }); const held = play(o, far, false).state; expect(held.bridge[0]).toBe(true); expect(play(o, far).state.bridge[0]).toBe(false); expect(play(s, at, false).state.own).toEqual(s.own); });
});
describe("La Reconstruction", () => {
  it("un bloc demande ses deux appuis ; deux joueurs sur le même bloc en posent deux", () => { const s = begin<ReconstructionState>(reconstruction, 4), v = reconstruction.view(s, 0), hole = s.own.findIndex((o, i) => o === LIBRE && !v.open.includes(i)); if (hole >= 0) expect(code(() => reconstruction.check(s, 0, { at: hole }))).toBe("rien-dessous"); s.keys = []; const at = v.open[0]!, o = reconstruction.resolve(s, [mv(0, { at }), mv(1, { at })], r()); expect(o.state.laid).toBe(2); });
  it("une clé de voûte en entraîne un de plus ; la marée ne touche pas un bloc posé", () => { const s = begin<ReconstructionState>(reconstruction, 4, { variant: "maree" }), at = reconstruction.view(s, 0).open[0]!; s.keys = [at]; const o = reconstruction.resolve(s, [mv(0, { at })], r()); expect(o.state.laid).toBe(2); expect(kinds(o.events)).toEqual(["cle", "entraine"]); let t = o.state; const up = t.own.filter((x) => x === 0).length; t.own.forEach((x, i) => { if (x === LIBRE && Math.floor(i / t.carte.w) === t.carte.h - 1) t.own[i] = LIBRE; }); t = reconstruction.resolve(t, [], r()).state; expect(t.own.filter((x) => x === 0)).toHaveLength(up); expect(t.own.filter((x) => x === NOYE)).toHaveLength(t.lost); });
});
describe("Le Territoire partagé", () => {
  it("le sac est commun à la paire, et s'épuise", () => { const s = begin<PartageState>(partage, 4); s.bag[0] = [1, 0]; const at = partage.view(s, 0).open.find((x) => code(() => partage.check(s, 0, { at: x, size: 2, turn: 0 })) === null)!; const o = partage.resolve(s, [mv(0, { at, size: 2, turn: 0 })], r()).state; expect(o.bag[0]).toEqual([0, 0]); expect(code(() => partage.check(o, 1, { at: partage.view(o, 1).open[0], size: 2, turn: 0 }))).toBe("plus-de-piece"); });
  it("relier les deux pavillons élève un pont, une fois", () => { const s = begin<PartageState>(partage, 4), [a, b] = s.home[0]!, w = s.carte.w; blank(s); const path: number[] = []; let x = a % w, y = Math.floor(a / w); while (x !== b % w || y !== Math.floor(b / w)) { path.push(y * w + x); x += Math.sign((b % w) - x); y += Math.sign(Math.floor(b / w) - y); } path.push(b); for (const i of path) s.own[i] = 0; const gap = path[2]!; s.own[gap] = LIBRE; const o = partage.resolve(s, [mv(0, { at: gap, size: 1, turn: 0 })], r()); expect(o.state.joined[0]).toBe(true); expect(o.events).toContainEqual({ k: "rejoints", o: 0, n: 5 }); expect(partage.view(o.state, 0).scores[0]).toBe(path.length + 5); expect(kinds(partage.resolve(o.state, [], r()).events)).not.toContain("rejoints"); });
  it("les places vont par paires", () => { expect([1, 3, 5, 9].map((n) => partage.room!(n))).toEqual([4, 4, 6, 16]); });
});
describe("Le Défi du maître", () => {
  it("il montre deux cases, sans dire laquelle est la bonne ; « patient » la montre", () => { const s = begin<MaitreState>(maitre, 1); expect(maitre.view(s, 0).eyes).toEqual([s.want, s.bluff].sort((a, b) => a - b)); const p = begin<MaitreState>(maitre, 1, { variant: "patient" }); expect(maitre.view(p, 0)).toMatchObject({ eyes: [p.want], sure: true }); });
  it("son grade suit les réponses, et une bonne réponse passe avant lui sur la même case", () => { const s = begin<MaitreState>(maitre, 1), o = maitre.resolve(s, [mv(0, { at: s.want })], r()); expect(o.state.own[s.want]).not.toBe(1); expect(o.state.grade).toBe(s.grade + 1); expect(kinds(o.events)).toContain("devine"); expect(maitre.resolve(s, [mv(0, { at: s.want }, false)], r()).state.grade).toBe(s.grade - 1); });
});
describe("La Guerre des frontières", () => {
  const pair = (s: FrontieresState, c: number) => frontieres.view(s, c).open[0]!;
  it("deux mains tendues font un traité : plus d'attaque entre eux, et seul qui réussit gagne", () => {
    const s = begin<FrontieresState>(frontieres, 4), o = frontieres.resolve(s, [mv(0, { at: pair(s, 0), hand: 1 }), mv(1, { at: pair(s, 1), hand: 0 })], r()); expect(o.events.find((x) => x.k === "traite")).toMatchObject({ n: 3 }); const t = o.state; blank(t); const w = t.carte.w; t.own[w + 1] = 0; t.own[w + 2] = 1; expect(code(() => frontieres.check(t, 0, { at: w + 2 }))).toBe("sous-traite");
    const gold = [...t.gold], n = frontieres.resolve(t, [mv(0, { at: pair(t, 0) }), mv(1, { at: pair(t, 1) }, false)], r()); expect([n.state.gold[0]! > gold[0]!, n.state.gold[1]]).toEqual([true, gold[1]]);
  });
  it("une main tendue seule ne lie personne ; une province gardée résiste à une attaque", () => { const s = begin<FrontieresState>(frontieres, 4), o = frontieres.resolve(s, [mv(0, { at: pair(s, 0), hand: 1 })], r()); expect(o.state.pacts).toEqual([]); expect(frontieres.view(o.state, 1).hands).toEqual([{ from: 0, to: 1 }]); const t = o.state; blank(t); const w = t.carte.w; t.own[w + 1] = 0; t.own[w + 2] = 1; t.guard[w + 2] = true; const one = frontieres.resolve(t, [mv(0, { at: w + 2 })], r()).state; expect(one.own[w + 2]).toBe(1); expect(frontieres.resolve(one, [mv(0, { at: w + 2 })], r()).state.own[w + 2]).toBe(0); });
});
describe("Le Plateau vivant", () => {
  it("le mouvement annoncé est celui qui arrive, avec les pierres dessus", () => { const s = begin<VivantState>(vivant, 4), at = s.own.indexOf(LIBRE), shown = vivant.view(s, 0).next, o = vivant.resolve(s, [mv(0, { at })], r()).state, own = [...s.own]; own[at] = 0; const moved = shown.reduce((x, m) => { const to = bouge(s.carte, m), out = [...x]; x.forEach((v, i) => { out[to[i]!] = v; }); return out; }, own); expect(o.own).toEqual(moved); });
  it("« deux rouages » en annonce deux", () => { expect(begin<VivantState>(vivant, 4, { variant: "rouages" }).next).toHaveLength(2); });
});
describe("Le Grand maître du territoire", () => {
  it("joue les vrais moteurs, change de règle à chaque étape, et la dernière pèse plus", () => {
    const g = game(champion as unknown as Engine, { seed: 2, pupils: [0.8], keep: true }), s = g.states.at(-1) as ChampionState; expect(new Set(s.legs).size).toBe(4); expect(s.past).toHaveLength(4); expect(Math.max(...s.past[3]!.gain)).toBe(2 * s.r.first); expect(s.total).toEqual(s.total.map((_, c) => s.past.reduce((n, p) => n + p.gain[c]!, 0)));
  });
  it("« semaine » : les mêmes étapes pour tous", () => { const a = begin<ChampionState>(champion, 4, { variant: "semaine", seed: 1 }), b = begin<ChampionState>(champion, 4, { variant: "semaine", seed: 99 }); expect(b.legs).toEqual(a.legs); });
});
