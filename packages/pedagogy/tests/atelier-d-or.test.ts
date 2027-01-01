/** L'Atelier d'Or : la matière des créations, les secrets, les ratés, l'équilibre et la règle propre à chaque mode. */
import { describe, expect, it } from "vitest";
import { Rng, RuleError, atelier, botScore, botSkill, generate, holdBack, type Engine, type Ev, type Move } from "../src/index";
import { faitsDe, methodeDe, verifie } from "../src/univers/atelier-d-or/matiere";
import { carte, juste, paires, type Piece } from "../src/univers/atelier-d-or/etabli";
import { justes, planDe, tient } from "../src/univers/atelier-d-or/formes";
import { comble, conformes } from "../src/univers/atelier-d-or/listes";
import { solutions, type CommandeState } from "../src/univers/atelier-d-or/commande";
import { possibles, goute, type RecetteState } from "../src/univers/atelier-d-or/recette";
import { pesee, type GrandDuelState } from "../src/univers/atelier-d-or/grand-duel";
import type { ChampionnatState } from "../src/univers/atelier-d-or/championnat";
import type { ChefState } from "../src/univers/atelier-d-or/chef";
import type { ConsigneState } from "../src/univers/atelier-d-or/consigne";
import type { DefiState } from "../src/univers/atelier-d-or/defi";
import type { DuelState } from "../src/univers/atelier-d-or/duel";
import type { InnovationState } from "../src/univers/atelier-d-or/innovation";
import type { JuryState } from "../src/univers/atelier-d-or/jury";
import type { MarcheState } from "../src/univers/atelier-d-or/marche";
import type { MystereState } from "../src/univers/atelier-d-or/mystere";
import type { PanierState } from "../src/univers/atelier-d-or/panier";
import type { PressionState } from "../src/univers/atelier-d-or/pression";
import type { SpecialitesState } from "../src/univers/atelier-d-or/specialites";
import { CLASSES, minesDe } from "./atelier-matiere";
import { matiere } from "./univers-sim";

const MODES = Object.entries(atelier.ATELIER_ENGINES), E = (m: string) => atelier.ATELIER_ENGINES[`atelier-d-or/${m}`]!, COOP = ["le-panier-impose", "la-production-sous-pression", "le-chef-d-equipe"];
const depart = <S>(m: string, n: number, o: { seed?: number; pupils?: number; variant?: string; short?: boolean; rules?: object; saison?: object; vitrine?: never[] } = {}) => { const e = E(m), seed = o.seed ?? 5; return e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= (o.pupils ?? n), skill: 0.7, team: 0 })), ...matiere(e, { seed, seats: n, short: o.short, rules: o.rules }), rules: e.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, ...(o.saison ? { saison: o.saison as never } : {}), ...(o.vitrine ? { vitrine: o.vitrine } : {}) }) as S; };
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const step = <S>(m: string, s: S, moves: Move<unknown>[], seed = 9) => E(m).resolve(s, moves, new Rng(seed)) as { state: S; events: Ev[]; outcome: ReturnType<Engine["resolve"]>["outcome"] };
const coups = (e: Engine, s: unknown, n: number, r: Rng, score: (i: number) => number = () => 1) => Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)); return mv(i, c, e.demand(s, i, c) ? score(i) : 1); });
const voit = (m: string, s: unknown, i: number | null) => E(m).view(s, i);

describe("la matière des créations", () => {
  it("un fait juste est bien la réponse de son exercice, et ses pièges sont tous faux", () => {
    let n = 0;
    for (const [level, cur] of CLASSES) for (const m of minesDe(level, cur).filter((_, i) => i % 9 === 0)) {
      const i = generate(m.g, 77, m.d), faits = faitsDe(i);
      for (const f of faits) { n++; expect(f.wrong).not.toContain(f.right); expect(f.wrong.length).toBeGreaterThan(0); expect(f.left.length).toBeLessThanOrEqual(74); expect(f.right.length).toBeLessThanOrEqual(74); expect(/^(vrai|faux|true|false)$/i.test(f.right)).toBe(false); }
      const k = methodeDe(i); if (k && i.spec.type === "ORDER") { const spec = i.spec; expect(k.steps).toEqual(spec.expected.map((id) => spec.items.find((x) => x.id === id)!.label.replace(/\s+/g, " ").trim())); }
    }
    expect(n).toBeGreaterThan(1000);
  });
  it.each(CLASSES)("%s (%s) : chaque mode trouve de quoi créer, dans chaque matière seule aussi", (level, cur) => {
    const ailleurs: string[] = [], all = minesDe(level, cur), subjects = [...new Set(all.map((m) => m.subject))];
    for (const [key, e] of MODES) { const b = e.stock!({ seats: Math.min(12, e.seats.max), short: false, rules: e.rules.parse({}) }); for (const s of subjects) { const got = atelier.remplir([all.filter((m) => m.subject === s), all], b, 2, 3); expect(atelier.assez(got, b), `${key} ${s}`).toBe(true); if (!b.methodes) expect(got.notions[0]!.subject).toBe(s); else if (got.notions[0]!.subject !== s) ailleurs.push(s); expect(new Set(got.notions.map((n) => n.label)).size).toBe(got.notions.length); } }
    expect(new Set(ailleurs).size, String([...new Set(ailleurs)])).toBe(0);
  });
  it("même graine, même matière ; une pièce se vérifie après coup, et une pièce trafiquée est refusée", () => {
    const b = { notions: 5, faits: 4, methodes: 2 }, m = [minesDe("QUATRIEME")], a = atelier.remplir(m, b, 1, 8); expect(atelier.remplir(m, b, 1, 8)).toEqual(a);
    for (const f of a.faits) { expect(verifie(f)).toBe(true); expect(verifie({ ...f, right: f.wrong[0]! })).toBe(false); expect(verifie({ ...f, left: "autre chose" })).toBe(false); expect(verifie({ ...f, src: { ...f.src, g: "inconnu" } })).toBe(false); }
  });
  it("sans matière, une partie ne part pas", () => { for (const [, e] of MODES) expect(() => e.setup({ seed: 1, seats: [{ bot: false, skill: 0, team: 0 }], topics: [], rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: 1 })).toThrow(RuleError); });
  it("les trois formes : chaque plan a une solution que le serveur reconnaît, et elle seule pour l'exposé", () => {
    for (let seed = 1; seed <= 24; seed++) { const s = depart<DefiState>("le-defi-de-creation", 1, { seed }); for (const f of ["expose", "schema", "probleme"] as const) { const p = planDe(s.stock, f, 0, new Rng(seed)), cases: (number | null)[] = p.cases.map(() => null); p.cases.forEach((_, c) => { cases[c] = tient(p, cases, c)[0]!; }); expect(justes(p, cases).every(Boolean), f).toBe(true); expect(new Set(p.bac.filter((_, i) => p.forme !== "probleme" || i > 1)).size).toBe(p.bac.length - (p.forme === "probleme" ? Math.min(2, p.bac.length) : 0)); if (p.forme === "expose") expect(justes(p, [...cases].reverse()).filter(Boolean).length).toBe(0); } }
  });
  it("les paires : chacun joue une fois par tour, et change d'adversaire", () => { for (const n of [2, 3, 4, 5, 8, 15, 16]) for (let t = 0; t < 3; t++) { const p = paires(n, t).flat(); expect(new Set(p).size).toBe(p.length); expect(p.length).toBe(n - (n % 2)); } expect(paires(6, 0)).not.toEqual(paires(6, 1)); });
});

/** Ce que la scène peut dire d'une réponse ratée : rien d'autre ne doit partir, et personne d'autre ne l'apprend. */
const RATES = new Set(["soudure-ratee", "fixation-ratee", "note-perdue", "pose-ratee", "montage-rate", "geste-rate", "travail-rate", "couvercle-colle", "feu-eteint", "idee-perdue", "poincon-rate", "carreau-casse", "expose-rate", "presentation-ratee", "piece-ratee", "voix-perdue"]);
describe.each(MODES)("%s", (key, e) => {
  it("rater, c'est ne rien faire : l'état est le même que sans réponse", () => {
    let seen = 0;
    for (const variant of e.variants) for (let seed = 1; seed <= 8; seed++) {
      const n = Math.max(e.seats.min, Math.min(e.seats.max, 6)), r = new Rng(seed); let s = depart<unknown>(key.split("/")[1]!, n, { seed, variant, pupils: 2, short: seed % 2 === 0 });
      for (let t = 0; t < 40; t++) {
        const all = coups(e, s, n, r), asked = (m: Move<unknown>) => e.demand(s, m.seat, m.choice) !== null;
        for (const who of [null, ...all.filter(asked).map((m) => m.seat)]) {
          const miss = (m: Move<unknown>) => asked(m) && (who === null || m.seat === who); if (!all.some(miss)) continue; seen++;
          const bad = e.resolve(s, all.map((m) => (miss(m) ? { ...m, score: 0.5, strength: 0.5 } : m)), new Rng(3)), none = e.resolve(s, all.map((m) => (miss(m) ? mv(m.seat, null, 0) : m)), new Rng(3));
          expect(bad.state).toEqual(none.state); expect(bad.outcome).toEqual(none.outcome);
          for (const x of bad.events) if (!none.events.some((y) => JSON.stringify(y) === JSON.stringify(x))) { expect(RATES.has(x.k), x.k).toBe(true); expect(x.to).toEqual([x.s]); }
        }
        const out = e.resolve(s, all, r); s = out.state; if (out.outcome) break;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it("l'élève rate tout, avec des guerriers infaillibles : il n'a ni point ni étoile, et ne gagne pas", () => {
    for (let seed = 1; seed <= 15; seed++) {
      const n = Math.max(e.seats.min, e.seats.fill), who = Array.from({ length: n }, (_, i) => ({ student: i === 0, real: i === 0, team: 0 })), r = new Rng(seed); let s = depart<unknown>(key.split("/")[1]!, n, { seed, pupils: 1 });
      for (let t = 0; t < 60; t++) {
        const kept = holdBack(e, s, coups(e, s, n, r, (i) => (i ? 1 : 0)), who), out = e.resolve(s, kept.moves, r);
        if (COOP.includes(key.split("/")[1]!)) for (const x of out.events) expect(["fixe", "tache", "livre", "validee", "panier-servi", "poste-fini", "fournee", "commande-prete"], `${x.k} ${t}`).not.toContain(x.k);
        else expect(out.events.filter((x) => x.s === 0 && ["soude", "note", "oeil-d-or", "pose", "duel-gagne", "monte", "livree", "goute", "nomme", "mijote", "recette-trouvee", "innove", "a-l-etal", "carreau", "expose", "defi", "presente", "tour-gagne", "qualif", "acte", "voix", "titre"].includes(x.k))).toEqual([]);
        s = out.state; if (!out.outcome) continue;
        const me = out.outcome.results[0]!; expect(me.won).toBe(false); expect(me.stars).toBe(0); if (!["le-marche-des-creations", "l-innovation"].includes(key.split("/")[1]!)) expect(me.score).toBe(0); break;
      }
    }
  });
  it("deux élèves, un juste et un faux : seul le premier agit", () => {
    let acted = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const n = Math.max(4, e.seats.min), who = Array.from({ length: n }, (_, i) => ({ student: i < 2, real: i < 2, team: 0 })); let s = depart<unknown>(key.split("/")[1]!, n, { seed, pupils: 2 }); const r = new Rng(seed * 3);
      for (let t = 0; t < 30; t++) {
        const all = coups(e, s, n, r), at = all.findIndex((m) => m.seat === 1), one = all[at], q = one && e.demand(s, 1, one.choice) !== null;
        if (q) { const res = (m: Move<unknown>) => e.resolve(s, holdBack(e, s, all.map((x, i) => (i === at ? m : x)), who).moves, new Rng(seed)), wrong = res({ ...one, score: 0, strength: 0 }), away = res(mv(1, null, 0)); expect(wrong.state).toEqual(away.state); if (JSON.stringify(wrong.state) !== JSON.stringify(s)) acted++; }
        const out = e.resolve(s, all, r); s = out.state; if (out.outcome) break;
      }
    }
    expect(acted).toBeGreaterThan(8);
  });
  it("le navigateur ne reçoit ni réponse, ni auteur, ni force des guerriers", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const n = Math.max(e.seats.min, e.seats.fill), r = new Rng(seed); let s = depart<unknown>(key.split("/")[1]!, n, { seed, pupils: 2 });
      for (let t = 0; t < 40; t++) {
        for (const i of [0, 1, null]) { const txt = JSON.stringify(e.view(s, i)); expect(txt).not.toMatch(/"(skill|bot|src|wrong|w|f|a|stock)":/); if (i === null) expect(txt).not.toMatch(/"(mienne|moi)":(true|\{|\[\{)/); }
        const out = e.resolve(s, coups(e, s, n, r, () => botScore(0.7, 1, r)), r); s = out.state; if (out.outcome) break;
      }
    }
  });
  it("l'équilibre : un élève fort gagne presque toujours, un élève juste à 60 % garde une vraie chance, répondre au hasard ne suffit pas", () => {
    const part = (acc: number, short: boolean) => { let won = 0; const N = 90, n = Math.max(e.seats.min, e.seats.fill); for (let g = 1; g <= N; g++) { const r = new Rng(g * 7919 + 1), skill = Array.from({ length: n }, (_, i) => (i ? botSkill(r) : acc)), who = skill.map((_, i) => ({ student: !i, real: !i, team: 0 })); let s = e.setup({ seed: g, seats: skill.map((k, i) => ({ bot: i > 0, skill: k, team: 0 })), ...matiere(e, { seed: g, seats: n, short }), rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short, week: 1 }); for (let t = 0; t < 60; t++) { const moves = coups(e, s, n, r).map((m) => { const d = e.demand(s, m.seat, m.choice); return d ? mv(m.seat, m.choice, botScore(skill[m.seat]!, d.difficulty, r)) : m; }), out = e.resolve(s, holdBack(e, s, moves, who).moves, r); s = out.state; if (out.outcome) { won += Number(out.outcome.results[0]!.won); break; } } } return won / N; };
    for (const short of [true, false]) { const low = part(0.3, short), mid = part(0.6, short), high = part(0.95, short); expect(high, "fort").toBeGreaterThanOrEqual(0.6); expect(mid, "moyen").toBeGreaterThanOrEqual(0.24); expect(mid, "moyen").toBeLessThanOrEqual(0.92); expect(low, "hasard").toBeLessThan(mid); }
  });
});

describe("la règle propre à chaque mode", () => {
  it("Le Défi : chacun sa forme ; seul le joueur entend combien de cases sonnent ; une œuvre parfaite au fil d'or vaut 24 carats", () => {
    let s = step("le-defi-de-creation", depart<DefiState>("le-defi-de-creation", 3), [mv(0, { forme: 0 }), mv(1, { forme: 1 }), mv(2, { forme: 2 })]).state; expect(s.seats.map((x) => x.forme)).toEqual([0, 1, 2]); let out = null;
    for (let t = 0; t < 12 && !out; t++) { const moves = s.seats.map((x, i) => { const p = s.plans[x.forme!]!, now = x.cases.map((c) => c?.p ?? null), c = t % p.cases.length; return mv(i, { case: c, piece: now[c] ?? tient(p, now, c)[0]!, fil: true }); }), o = step("le-defi-de-creation", s, moves); expect(o.events.filter((x) => x.k === "sonne").every((x) => x.to!.length === 1 && x.to![0] === x.s)).toBe(true); s = o.state; out = o.outcome; }
    expect(out!.results.map((r) => r.score)).toEqual([24, 24, 24]); expect(out!.results.every((r) => r.stars === 3)).toBe(true);
  });
  it("Le Panier : une pièce fêlée ou venue d'ailleurs ne tient pas ; il faut TOUTES les notions", () => {
    const s = depart<PanierState>("le-panier-impose", 2), good = (k: number) => s.pieces.findIndex((p) => juste(p) && s.stock.faits[p.f]!.n === s.panier[k]), bad = s.pieces.findIndex((p) => !juste(p)), away = s.pieces.findIndex((p) => !s.panier.includes(s.stock.faits[p.f]!.n));
    for (const p of [bad, away].filter((x) => x >= 0)) { const o = step("le-panier-impose", s, [mv(0, { piece: p, notion: 0 })]); expect(o.events).toEqual([expect.objectContaining({ k: "ne-tient-pas", to: [0] })]); expect(o.state.pieces.every((x) => x.pris === null)).toBe(true); }
    let x = s, last = null; for (let k = 0; k < s.panier.length; k++) { const o = step("le-panier-impose", x, [mv(0, { piece: good(k), notion: k })]); x = o.state; last = o.outcome; expect(!!o.outcome).toBe(k === s.panier.length - 1); } expect(last!.won).toBe(true); expect(last!.results.every((r) => r.won)).toBe(true);
    expect(JSON.stringify(voit("le-panier-impose", s, 0))).not.toContain(`"notion":"${s.stock.notions[s.stock.faits[s.pieces[away]!.f]!.n]!.label}"`);
  });
  it("Le Jury : la note juste rapporte le plus, l'écart coûte, et le corrigé n'arrive qu'après", () => {
    const s = depart<JuryState>("le-jury", 3), v = s.oeuvres[0]!.vrai, off = v.map((x) => (x === 3 ? 2 : x + 1)); const o = step("le-jury", s, [mv(0, { notes: v }), mv(1, { notes: off }), mv(2, { notes: v }, 0)]);
    expect(o.state.seats.map((x) => x.points)).toEqual([12, 3, 0]); expect((voit("le-jury", s, 0) as atelier.JuryView).corrige).toBeNull(); expect((voit("le-jury", o.state, 2) as atelier.JuryView).corrige).toMatchObject({ vrai: v, moi: null });
    for (let seed = 1; seed <= 24; seed++) for (const w of depart<JuryState>("le-jury", 1, { seed }).oeuvres) { expect(w.vrai.every((x) => x >= 0 && x <= 3)).toBe(true); expect(w.dits).toHaveLength(3); expect(w.ordre).toHaveLength(4); expect(w.vrai[0]).toBe(w.dits.filter(juste).length); }
  });
  it("Le Duel : on ne vote jamais pour soi, rien ne dit qui a fait quoi, une œuvre vide ne gagne pas", () => {
    for (const n of [4, 6, 9]) { let s = depart<DuelState>("le-duel-de-production", n); const r = new Rng(4); for (let t = 0; t < 3; t++) { const o = step("le-duel-de-production", s, coups(E("le-duel-de-production"), s, n, r, (i) => (i === 0 ? 0 : 1))); expect(o.events.filter((x) => !x.to).every((x) => x.s === undefined)).toBe(true); s = o.state; } for (let i = 0; i < n; i++) { const v = voit("le-duel-de-production", s, i) as atelier.DuelView; expect(v.phase).toBe("vote"); if (v.vote && n === 4) { const d = s.duels[0]!, own = d.paires.findIndex((p) => p.includes(i)), other = d.paires[1 - own]!; expect(v.vote.oeuvres[0].map((x) => x?.eclat ?? null)).toEqual(d.oeuvres[other[0]]!.map((c) => (c === null ? null : c + 1))); } expect(JSON.stringify(v.vote)).not.toMatch(/"(seat|s|auteur)"/); } const o = step("le-duel-de-production", s, Array.from({ length: n }, (_, i) => mv(i, { vote: 0, motif: 0 }))); expect(o.events.filter((x) => x.k === "duel-gagne").every((x) => x.s !== 0)).toBe(true); expect(o.state.seats[0]!.points).toBe(0); }
  });
  it("La Commande : il existe toujours un assemblage juste qui comble tout ; une pièce fêlée casse", () => {
    for (let seed = 1; seed <= 60; seed++) { const s = depart<CommandeState>("la-commande-impossible", 1, { seed, short: seed % 2 === 0 }), sol = solutions(s.voeux, s.etagere); expect(sol.length).toBeGreaterThan(0); expect(Math.min(...sol.map((x) => x.length))).toBeLessThan(s.rounds); const ks = s.voeux.map((v) => v.k); expect(ks).toEqual(expect.arrayContaining(["leger", "plein", "sobre", "varie"])); }
    let s = depart<CommandeState>("la-commande-impossible", 1); const bad = s.etagere.findIndex((b) => !juste(b)), o = step("la-commande-impossible", s, [mv(0, { pose: bad, ote: null })]); expect(o.state.seats[0]).toMatchObject({ pose: [], casse: [bad] }); expect(() => E("la-commande-impossible").check(o.state, 0, { pose: bad, ote: null })).toThrow("piece-fendue");
    const sol = solutions(s.voeux, s.etagere).sort((a, b) => a.length - b.length)[0]!; let out = null; for (const p of sol) { const x = step("la-commande-impossible", s, [mv(0, { pose: p, ote: null })]); s = x.state; out = x.outcome; } expect(out!.won).toBe(true); expect(s.voeux.every((v) => comble(v, sol.map((k) => s.etagere[k]!)))).toBe(true);
  });
  it("La Production : trois postes, un sablier chacun ; ce qui reste part fêlé", () => {
    let s = depart<PressionState>("la-production-sous-pression", 2); const load = s.postes.map((t) => t.length); let o = step("la-production-sous-pression", s, [mv(0, null, 0)]); for (let k = 1; k < s.sand; k++) o = step("la-production-sous-pression", o.state, [mv(0, null, 0)]); expect(o.events).toContainEqual({ k: "sable-vide", n: load[0], t: 0 }); expect(o.state.felures).toBe(load[0]);
    const goods = () => s.postes[s.at]!.map((t, i) => ({ t, i })).filter((x) => x.t.by === null); let out = null, turns = 0; while (!out) { const g = goods(), x = step("la-production-sous-pression", s, [0, 1].map((i) => { const y = g[i % g.length]!; return mv(i, { tache: y.i, rep: y.t.good }); })); s = x.state; out = x.outcome; turns++; } expect(out.won).toBe(true); expect(s.felures).toBe(0); expect(turns).toBeLessThanOrEqual(s.sand * 3);
  });
  it("Le Chef : lui seul joue une manche sur deux ; valider une pièce fêlée coûte, la renvoyer paie ; absent, il ne bloque rien", () => {
    const s = depart<ChefState>("le-chef-d-equipe", 4), e = E("le-chef-d-equipe"); expect([0, 1, 2, 3].filter((i) => e.active(s, i))).toEqual([0]); expect(() => e.check(s, 0, { valide: [], taches: [0, 0, -1, -1] })).toThrow("tache-en-double");
    const w = step("le-chef-d-equipe", s, [mv(0, { valide: [], taches: [0, 1, -1, -1] })]).state; expect([0, 1, 2, 3].filter((i) => e.active(w, i))).toEqual([0, 1]); const wrong = (k: number) => (w.taches[k]!.good + 1) % w.taches[k]!.opts.length, d = step("le-chef-d-equipe", w, [mv(0, { rep: w.taches[0]!.good }), mv(1, { rep: wrong(1) })]).state; expect(d.taches.slice(0, 2).map((t) => t.etat)).toEqual(["livree", "livree"]); const boss = [0, 1, 2, 3].find((i) => e.active(d, i))!;
    const good = step("le-chef-d-equipe", d, [mv(boss, { valide: [true, false], taches: [-1, -1, -1, -1] })]); expect(good.events.map((x) => x.k)).toEqual(expect.arrayContaining(["validee", "renvoyee"])); expect(good.state.taches.slice(0, 2).map((t) => t.etat)).toEqual(["validee", "libre"]); const bad = step("le-chef-d-equipe", d, [mv(boss, { valide: [false, true], taches: [-1, -1, -1, -1] })]); expect(bad.events.map((x) => x.k)).toEqual(["renvoyee-a-tort", "validee", ...bad.events.slice(2).map((x) => x.k)]); expect(JSON.stringify(bad.events)).not.toMatch(/felee/); expect((voit("le-chef-d-equipe", bad.state, boss) as atelier.ChefView).taches[1]!.etat).toBe("validee");
    const none = step("le-chef-d-equipe", s, [mv(0, null, 0)]).state; expect(none.pour.filter((x) => x >= 0).length).toBeGreaterThan(0);
  });
  it("Le Produit mystère : on ne voit que ses propres bocaux ; goûter moins rapporte plus ; la question ne trahit pas la notion", () => {
    const s = depart<MystereState>("le-produit-mystere", 2), e = E("le-produit-mystere"), good = s.noms.indexOf(s.produits[0]!.n), o = step("le-produit-mystere", s, [mv(0, { gouter: 0 }), mv(1, { nommer: good })]); expect((voit("le-produit-mystere", o.state, 0) as atelier.MystereView).bocaux.filter(Boolean)).toHaveLength(1); expect((voit("le-produit-mystere", o.state, 1) as atelier.MystereView).bocaux.every((b) => b === null)).toBe(true); const p = step("le-produit-mystere", o.state, [mv(0, { nommer: good })]); expect(p.state.seats.map((x) => x.points)).toEqual([10, 12]); expect(e.demand(s, 0, { gouter: 0 })!.topic).toBeNull(); expect(p.events).toContainEqual({ k: "cloche-levee", t: good });
  });
  it("La Recette : le maître dit juste, et l'on peut toujours finir par déduire les doses", () => {
    for (let seed = 1; seed <= 24; seed++) { const s = depart<RecetteState>("la-recette-secrete", 1, { seed }), ordre = s.etapes.map((_, i) => i).sort((a, b) => s.etapes[a]! - s.etapes[b]!); expect(goute(s, { ordre, doses: s.doses })).toEqual({ place: s.etapes.length, justes: s.etapes.length }); let gouts: { doses: number[]; justes: number }[] = [], n = 0; const total = s.doses.reduce((a, b) => a + b, 0); for (; n < 12; n++) { const d = possibles(s.doses.length, total, gouts)[0]!; const justes = d.filter((x, i) => x === s.doses[i]).length; if (justes === s.doses.length) break; gouts = [...gouts, { doses: d, justes }]; } expect(n).toBeLessThan(8); }
    const s = depart<RecetteState>("la-recette-secrete", 1); expect((voit("la-recette-secrete", s, 0) as atelier.RecetteView).recette).toBeNull(); expect(() => E("la-recette-secrete").check(s, 0, { ordre: s.etapes.map(() => 0), doses: s.doses })).toThrow("cases-vides");
  });
  it("L'Innovation : citer une pièce juste d'un autre, remplacer une pièce fêlée ; les deux auteurs gagnent", () => {
    const s = depart<InnovationState>("l-innovation", 3), e = E("l-innovation"), w = s.mur.findIndex((x) => x.a !== 0), c = s.mur[w]!.cellules, ok = c.findIndex((x) => x.cur === x.good), ko = c.findIndex((x) => x.cur !== x.good), ko2 = c.findIndex((x, i) => i !== ko && x.cur !== x.good), author = s.mur[w]!.a; const o = step("l-innovation", s, [mv(0, { oeuvre: w, cite: ok, change: ko, rep: c[ko]!.good })]); expect(o.state.seats[0]!.points).toBe(5); expect(o.state.seats[author]!.points).toBe(2); expect(o.state.mur[w]!.cellules[ko]).toMatchObject({ by: 0, mieux: true });
    expect(step("l-innovation", s, [mv(0, { oeuvre: w, cite: ko2, change: ko, rep: c[ko]!.good })]).events[0]!.k).toBe("citation-refusee"); const other = c.findIndex((x, i) => i !== ok && x.cur === x.good); expect(step("l-innovation", s, [mv(0, { oeuvre: w, cite: ok, change: other, rep: (c[other]!.good + 1) % c[other]!.opts.length })]).events[0]!.k).toBe("pas-mieux"); expect(() => e.check(s, author, { oeuvre: w, cite: ok, change: ko, rep: c[ko]!.good })).toThrow("ton-oeuvre");
  });
  it("Le Marché : seule une énigme juste part à l'étal ; les bijoux des élèves passent à la vitrine, et se rejouent", () => {
    const s = depart<MarcheState>("le-marche-des-creations", 4, { pupils: 2 }), a = (i: number) => s.ateliers[i]![0]![0]!, f = (i: number) => s.stock.faits[a(i).f]!, near = (i: number) => a(i).opts.flatMap((x, k) => (f(i).wrong.includes(x) ? [k] : [])), o = step("le-marche-des-creations", s, [mv(0, { fait: 0, bonne: a(0).good, pieges: near(0).slice(0, 2) }), mv(1, { fait: 0, bonne: near(1)[0], pieges: [a(1).good, near(1)[1]] })]); expect(o.state.etal.filter((e) => e.by !== null).map((e) => e.by)).toEqual([0]); expect(o.events).toContainEqual({ k: "rendue", s: 1, x: "reponse", to: [1] });
    let x = o.state, out = null; const r = new Rng(2); for (let t = 0; t < 20 && !out; t++) { const v = step("le-marche-des-creations", x, coups(E("le-marche-des-creations"), x, 4, r)); x = v.state; out = v.outcome; } const vitrine = E("le-marche-des-creations").vitrine!(x); expect(vitrine.length).toBeGreaterThan(0); expect(vitrine.every(verifie)).toBe(true); for (const g of x.etal) if (g.bijou && g.by! >= 2) expect(vitrine).not.toContainEqual(g.fait);
    const next = depart<MarcheState>("le-marche-des-creations", 3, { seed: 8, vitrine: vitrine as never[] }); expect(next.etal.filter((g) => g.origine === "vitrine")).toHaveLength(Math.min(3, vitrine.length)); expect(next.etal).toHaveLength(3);
  });
  it("Le Changement de consigne : la paie suit la consigne du moment, et elle change", () => {
    const s = depart<ConsigneState>("le-changement-de-consigne", 1); expect(s.suite.every((c, i) => !i || c.k !== s.suite[i - 1]!.k)).toBe(true); const A = { teinte: 0, galbe: 0 }, B = { teinte: 1, galbe: 1 }; expect(conformes({ k: "voisines", n: 0 }, [A, A, B, A, null])).toEqual([false, false, true, true, false]); expect(conformes({ k: "sans", n: 1 }, [A, B, null, A, A])).toEqual([true, false, false, true, true]); expect(conformes({ k: "bouts", n: 1 }, [B, A, A, B, B])).toEqual([true, true, true, false, true]); expect(conformes({ k: "milieu", n: 1 }, [A, B, B, A, A])).toEqual([true, false, true, true, true]); expect(conformes({ k: "duo", n: 0 }, [A, B, { teinte: 2, galbe: 0 }, A, B])).toEqual([true, true, false, true, true]);
    let x = s; const seen: Ev[] = []; for (let t = 0; t < 7; t++) { const o = step("le-changement-de-consigne", x, [mv(0, { case: t % 5, teinte: 0, galbe: 0 })]); x = o.state; seen.push(...o.events); } expect(seen.filter((e) => e.k === "consigne-change")).toHaveLength(3);
  });
  it("La Bataille : un argument creux n'attire personne ; défier un stand qui vient d'exposer prend moins", () => {
    let s = step("la-bataille-des-specialites", depart<SpecialitesState>("la-bataille-des-specialites", 3), [mv(0, { champ: 0 }), mv(1, { champ: 1 }), mv(2, { champ: 0 })]).state; const arg = (i: number, x = s) => { const c = x.args[x.seats[i]!.champ!]!; return juste(c[(x.round + i) % c.length]![0]) ? 0 : 1; }; const o = step("la-bataille-des-specialites", s, [mv(0, { expose: 3, arg: arg(0) }), mv(1, { expose: 2, arg: 1 - arg(1) })]); expect(o.state.seats.map((x) => x.public)).toEqual([4, 0, 0]); s = o.state;
    const quiet = step("la-bataille-des-specialites", s, [mv(1, { defie: 0 })]).state, held = step("la-bataille-des-specialites", s, [mv(0, { expose: 1, arg: arg(0) }), mv(1, { defie: 0 })]).state; expect(quiet.seats[1]!.public).toBe(3); expect(held.seats[1]!.public).toBe(1); expect(() => E("la-bataille-des-specialites").check(s, 1, { defie: 2 })).toThrow("stand-vide");
  });
  it("Le Championnat : des duels à rang égal, une retouche, et la saison qui durcit les questions", () => {
    const s = depart<ChampionnatState>("le-championnat-des-createurs", 4, { saison: { no: 3, semaine: 2, semaines: 4, points: [30, 0, 9, 0], titre: null } }), e = E("le-championnat-des-createurs"); expect(e.demand(s, 0, {})!.difficulty).toBe(2); expect(e.demand(s, 1, {})!.difficulty).toBe(1); const p = s.tours[0]!.plan, best: number[] = []; p.cases.forEach((_, c) => best.push(tient(p, [...best, null, null, null], c)[0]!)); const bad = p.cases.map(() => (best[0] === 0 ? 1 : 0));
    const a = step("le-championnat-des-createurs", s, [mv(0, { cases: bad }), mv(1, { cases: best }, 0)]); expect(a.state.tours[0]!.oeuvres[1]).toBeNull(); const b = step("le-championnat-des-createurs", a.state, [mv(0, { cases: best })]); const w = b.events.find((x) => x.k === "tour-gagne")!; expect(w.s).toBe(0); expect(b.state.seats[0]!.points).toBe(3); expect(b.state.tours[1]!.paires.flat().sort()).toEqual([0, 1, 2, 3]);
    let x = b.state, out = null; const r = new Rng(5); while (!out) { const o = step("le-championnat-des-createurs", x, coups(e, x, 4, r, (i) => (i ? 0 : 1))); x = o.state; out = o.outcome; } expect(out.results[0]!.score).toBe(9); expect(out.results[0]!.rank).toBe(1);
  });
  it("Le Grand Duel : les deux meilleurs montent, le tenant d'office ; la salle pèse, et ne sait pas de quel côté est qui", () => {
    const go = (saison?: object) => { let s = depart<GrandDuelState>("le-grand-duel-d-or", 7, { ...(saison ? { saison } : {}) }); const ev: Ev[] = []; for (let t = 0; t < 2; t++) { const c = s.choix[s.round - 1]!, top = juste(c[2]!) ? 2 : juste(c[1]!) ? 1 : 0, o = step("le-grand-duel-d-or", s, [0, 1, 2, 3, 4, 5, 6].map((i) => mv(i, { carte: top }, i === 2 || i === 5 ? 1 : 0)), 7); s = o.state; ev.push(...o.events); } return { s, ev }; };
    const { s, ev } = go(); expect([...s.scene!].sort()).toEqual([2, 5]); expect(ev.find((x) => x.k === "en-scene")).toMatchObject({ s: 2, o: 5 }); expect([...go({ no: 1, semaine: 1, semaines: 4, points: [], titre: 6 }).s.scene!]).toContain(6);
    const c = s.choix[s.round - 1]!, top = juste(c[2]!) ? 2 : 1, o = step("le-grand-duel-d-or", s, [0, 1, 2, 3, 4, 5, 6].map((i) => (s.scene!.includes(i) ? mv(i, { carte: top }, i === s.scene![0] ? 1 : 0) : mv(i, { soutien: 0, motif: 1 })))); expect(o.events.filter((x) => x.k === "acte" && x.s !== undefined)).toEqual([]); expect(pesee(o.state)[1]).toBe(0); expect(pesee(o.state)[0]).toBe((top + 1) * 3 + 5); const v = voit("le-grand-duel-d-or", o.state, s.scene![0]) as atelier.GrandDuelView, hall = voit("le-grand-duel-d-or", o.state, [0, 1, 3].find((i) => !s.scene!.includes(i))!) as atelier.GrandDuelView; expect(v.cote).toBe(0); expect(hall.cote).toBeNull(); expect(hall.scene[0]!.poses[0]!.ok).toBeNull(); expect(hall.choix).toEqual([]);
  });
  it("une affirmation fausse se lit comme une vraie : même forme, sans rien qui la trahisse", () => { const s = depart<JuryState>("le-jury", 1), p = s.oeuvres.flatMap((o) => o.dits); for (const x of p as Piece[]) expect(Object.keys(carte(s.stock, x)).sort()).toEqual(["ask", "left", "notion", "right", "subject"]); });
});
