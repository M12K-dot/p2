import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, sceaux, type Engine, type Move } from "../src/univers";
import type { CombatState } from "../src/univers/academie-des-sceaux/combat";
import type { DomaineState } from "../src/univers/academie-des-sceaux/domaine";
import type { ExorcismeState } from "../src/univers/academie-des-sceaux/exorcisme";
import type { MissionsState } from "../src/univers/academie-des-sceaux/missions";
import type { TechniquesState } from "../src/univers/academie-des-sceaux/techniques";
import type { TournoiState } from "../src/univers/academie-des-sceaux/tournoi";
import { TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("academie-des-sceaux", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object } = {}) =>
  e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: false, skill: 0, team: e.teams === 2 ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 }) as S;
const mv = (seat: number, choice: unknown, score = 1, strength = score): Move<unknown> => ({ seat, choice, score, strength });
const step = <S>(e: Engine, s: S, moves: Move<unknown>[], seed = 9) => { const r = e.resolve(s, moves, new Rng(seed)); return { ...r, state: r.state as S }; };
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);

describe("la roue des sceaux", () => {
  it("chaque sceau en bat un, est avalé par un autre ; deux signes suffisent toujours à nommer la nature", () => {
    for (let k = 0; k < 5; k++) {
      expect([0, 1, 2, 3, 4].map((s) => sceaux.effect(s, k)).sort()).toEqual([0.5, 1, 1, 1, 2]);
      expect(sceaux.effect(sceaux.answerTo(k), k)).toBe(2);
      expect(sceaux.possible(sceaux.signsOf(k), [])).toEqual([k]); expect(sceaux.possible(sceaux.signsOf(k).slice(0, 1), [])).toHaveLength(2);
    }
  });
});

describe("Exorcisme", () => {
  const e = E("exorcisme"), v = (s: unknown) => e.view(s, 0) as sceaux.ExorcismeView;
  it("un seul signe au départ : deux natures possibles ; lire donne l'autre à toute l'équipe, et la vue ne dit jamais la nature", () => {
    const s = start<ExorcismeState>(e, 3); expect(v(s).possible).toHaveLength(2); expect(JSON.stringify(v(s))).not.toContain("nature");
    const r = step(e, s, [mv(0, { read: true })]); expect(v(r.state).possible).toEqual([s.plagues[0]!.nature]);
    expect(() => e.check(r.state, 1, { read: true })).toThrow("deja-lu");
  });
  it("le bon sceau frappe double et étourdit ; celui que le fléau avale le nourrit ; à deux, l'accord", () => {
    const s = start<ExorcismeState>(e, 3), p = s.plagues[0]!, good = sceaux.answerTo(p.nature), bad = (p.nature + 1) % 5, neutral = (p.nature + 2) % 5;
    const lost = (moves: Move<unknown>[]) => p.hp - step(e, s, moves).state.plagues[0]!.hp;
    expect(lost([mv(0, { seal: good })])).toBe(20); expect(lost([mv(0, { seal: neutral })])).toBe(10); expect(lost([mv(0, { seal: bad })])).toBe(0);
    expect(lost([mv(0, { seal: good }), mv(1, { seal: good })])).toBe(50);
    expect(kinds(step(e, s, [mv(0, { seal: good })]).events)).toContain("etourdi"); expect(step(e, s, [mv(0, { seal: good })]).state.circle).toBe(s.circle);
    expect(step(e, s, [mv(0, { seal: neutral })]).state.circle).toBe(s.circle - 1);
  });
  it("le sujet suit le sceau ; un sceau raté entame le cercle, et le cercle à zéro termine la partie", () => {
    const s = start<ExorcismeState>(e, 1), a = e.demand(s, 0, { seal: 0 })!, b = e.demand(s, 0, { seal: 1 })!; expect(a.topic).not.toBe(b.topic);
    s.circle = 2; expect(step(e, s, [mv(0, { seal: 0 }, 0)]).outcome).toMatchObject({ won: false, reason: "cercle-rompu" });
  });
  it("apaiser le dernier fléau gagne ; en « changeant », il change de nature à mi-vie", () => {
    let s = start<ExorcismeState>(e, 1, { short: true }); s.at = s.plagues.length - 1; s.plagues[s.at]!.hp = 5;
    expect(step(e, s, [mv(0, { seal: sceaux.answerTo(s.plagues[s.at]!.nature) })]).outcome).toMatchObject({ won: true, reason: "apaises" });
    s = start<ExorcismeState>(e, 1, { variant: "changeant" }); const was = s.plagues[0]!.nature; s.plagues[0]!.hp = 20;
    const r = step(e, s, [mv(0, { seal: sceaux.answerTo((was + 2) % 5) })]); if (r.state.plagues[0]!.hp <= 15) expect(r.state.plagues[0]!.nature).not.toBe(was);
  });
});

describe("Tournoi des Écoles", () => {
  const e = E("tournoi-des-ecoles"), v = (s: unknown, i = 0) => e.view(s, i) as sceaux.TournoiView;
  const at = (kind: string) => { const s = start<TournoiState>(e, 6); s.trials[0]!.kind = kind as never; return s; };
  it("chaque épreuve compte à sa façon : masse, chaîne, justesse", () => {
    const E2 = { act: "elan" }, A = { act: "appui" }, all = [mv(0, E2), mv(2, E2, 0), mv(4, E2), mv(1, A), mv(3, A), mv(5, A)];
    expect(step(e, at("masse"), all).state.trials[0]!.marks).toEqual([13.3, 10]); expect(step(e, at("chaine"), all).state.trials[0]!.marks).toEqual([6.7, 10]); expect(step(e, at("justesse"), all).state.trials[0]!.marks).toEqual([8.3, 10]);
  });
  it("l'école qui gagne une épreuve donne un cœur de plus à ses champions", () => {
    const r = step(e, at("masse"), [mv(0, { act: "elan" })]); expect(r.state.laurels).toEqual([1, 0]); expect(r.state.duels.every((d) => d.ha === 7 && d.hb === 6)).toBe(true);
  });
  it("en duel : trois cœurs avec le bon sceau, un avec le mauvais, et un sceau encore chaud est refusé", () => {
    let s = start<TournoiState>(e, 2, { variant: "duels" }); s = step(e, s, []).state; expect(v(s).phase).toBe("duel");
    const r = step(e, s, [mv(0, { seal: 0 }), mv(1, { seal: 1 })]); expect(r.state.duels[0]).toMatchObject({ ha: 5, hb: 3 });
    expect(() => e.check(r.state, 0, { seal: 0 })).toThrow("sceau-chaud"); expect(v(r.state).heat).toEqual([0, 1]);
    expect(step(e, s, [mv(0, { seal: 0 }), mv(1, { seal: 1 }, 0)]).state.duels[0]).toMatchObject({ ha: 6, hb: 4 });
  });
  it("écoles de tailles différentes : personne ne reste sans duel", () => {
    const s = e.setup({ seed: 5, seats: [0, 1, 1, 1].map((team) => ({ bot: false, skill: 0, team })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: "classique", short: false, week: 1 }) as TournoiState;
    for (let i = 0; i < 4; i++) expect(s.duels.some((d) => d.a === i || d.b === i)).toBe(true);
  });
});

describe("Missions d'Exorcisme", () => {
  const e = E("missions-d-exorcisme"), v = (s: unknown) => e.view(s, 0) as sceaux.MissionsView;
  const lone = (rank: number, knots = 1) => { const s = start<MissionsState>(e, 2); s.places.forEach((p, i) => { p.open = i < 2; p.rank = 1; p.knots = 5; p.wait = 9; }); s.places[0]!.rank = rank; s.places[0]!.knots = knots; return s; };
  it("le rang fixe la difficulté, et un rang trop haut est fermé tant que le niveau ne suit pas", () => {
    const s = lone(3); expect(() => e.check(s, 0, { at: 0 })).toThrow("trop-dangereux"); s.agents[0]!.done = 3; expect(e.check(s, 0, { at: 0 })).toEqual({ at: 0 });
    expect(e.demand(s, 0, { at: 0 })!.difficulty).toBe(3); expect(e.demand(s, 0, { at: 1 })!.difficulty).toBe(1); expect(() => e.check(s, 0, { at: 7 })).toThrow("lieu-calme");
  });
  it("à deux, deux nœuds d'un coup ; une erreur coûte le rang ; sans souffle, une manche à l'infirmerie", () => {
    const s = lone(2, 2), r = step(e, s, [mv(0, { at: 0 }), mv(1, { at: 0 })]); expect(r.state.cleared).toBe(2); expect(kinds(r.events)).toContain("lieu-calme");
    const t = lone(2); t.agents[0]!.breath = 2; const x = step(e, t, [mv(0, { at: 0 }, 0)]); expect(e.active(x.state, 0)).toBe(false); expect(e.active(x.state, 1)).toBe(true);
    const y = step(e, x.state, []); expect(e.active(y.state, 0)).toBe(true); expect(v(y.state).agents[0]!.breath).toBe(3);
  });
  it("un lieu laissé seul déborde et empire ; la ville à zéro perd", () => {
    const s = lone(2); s.places[0]!.wait = 1; const r = step(e, s, []); expect(r.state.calm).toBe(s.calm - 2); expect(r.state.places[0]!.rank).toBe(3);
    const t = lone(2); t.places[0]!.wait = 1; t.calm = 2; expect(step(e, t, []).outcome).toMatchObject({ won: false, reason: "ville-prise" });
  });
  it("il y a toujours un lieu à la portée d'un débutant", () => {
    for (let seed = 1; seed < 40; seed++) { let s = start<MissionsState>(e, 3, { seed }); const r = new Rng(seed); for (let i = 0; i < 12; i++) { expect(s.places.some((p) => p.open && p.rank <= 2)).toBe(true); const o = e.resolve(s, [0, 1, 2].filter((k) => e.active(s, k)).map((k) => mv(k, e.bot(s, k, r))), r); if (o.outcome) break; s = o.state as MissionsState; } }
  });
});

describe("Techniques Maudites", () => {
  const e = E("techniques-maudites");
  const duel = (...ids: string[]) => { const s = start<TechniquesState>(e, 2); s.agents[0]!.techs.forEach((t, i) => { if (ids[i]) t.id = ids[i] as never; }); return s; };
  const life = (r: { state: TechniquesState }) => r.state.agents.map((a) => a.life);
  it("le pari frappe fort, mais une erreur se paie ; brûle-vie se paie toujours", () => {
    expect(life(step(e, duel("pari"), [mv(0, { tech: 0, on: 1 })]))).toEqual([12, 3]); expect(life(step(e, duel("pari"), [mv(0, { tech: 0, on: 1 }, 0)]))).toEqual([8, 12]);
    expect(life(step(e, duel("brule-vie"), [mv(0, { tech: 0, on: 1 })]))).toEqual([10, 5]); expect(life(step(e, duel("brule-vie"), [mv(0, { tech: 0, on: 1 }, 0)]))).toEqual([10, 12]);
  });
  it("le serment oblige à la frappe simple à la manche d'après, une seule fois", () => {
    const r = step(e, duel("serment", "echo"), [mv(0, { tech: 0, on: 1 })]); expect(life(r)[1]).toBe(4);
    expect(() => e.check(r.state, 0, { tech: 1, on: 1 })).toThrow("serment"); expect(e.check(r.state, 0, { tech: -1, on: 1 })).toEqual({ tech: -1, on: 1 });
    expect(e.check(step(e, r.state, [mv(0, { tech: -1, on: 1 })]).state, 0, { tech: 0, on: 1 })).toBeTruthy();
  });
  it("l'écho double en répétant le même sujet ; la montée grandit ; le silence perd sa force avec un indice", () => {
    let r = step(e, duel("echo"), [mv(0, { tech: 0, on: 1 })]); expect(life(r)[1]).toBe(8); r = step(e, r.state, [mv(0, { tech: 0, on: 1 })]); expect(r.state.agents[1]!.out).toBe(true);
    r = step(e, duel("montee"), [mv(0, { tech: 0, on: 1 })]); r = step(e, r.state, [mv(0, { tech: 0, on: 1 })]); expect(life(r)[1]).toBe(4);
    expect(life(step(e, duel("silence"), [mv(0, { tech: 0, on: 1 }, 1, 0.8)]))[1]).toBe(10); expect(life(step(e, duel("silence"), [mv(0, { tech: 0, on: 1 })]))[1]).toBe(5);
  });
  it("le sel coupe les coups de moitié ; le miroir rend ce qu'il a pris ; on se relève après une manche", () => {
    const s = duel("sel"); s.agents[1]!.techs[0]!.id = "brule-vie"; expect(life(step(e, s, [mv(0, { tech: 0, on: 1 }), mv(1, { tech: 0, on: 0 })]))).toEqual([8, 6]);
    const m = duel("miroir"); m.agents[1]!.techs[0]!.id = "serment"; expect(life(step(e, m, [mv(0, { tech: 0, on: 1 }), mv(1, { tech: 0, on: 0 })]))).toEqual([4, 4]);
    const k = duel("serment"); k.agents[1]!.life = 3; const r = step(e, k, [mv(0, { tech: 0, on: 1 })]); expect(e.active(r.state, 1)).toBe(false); expect(r.state.agents[0]!.points).toBe(18);
    const b = step(e, r.state, []); expect(e.active(b.state, 1)).toBe(true); expect(life(b)[1]).toBe(8);
  });
});

describe("Domaine Absolu", () => {
  const e = E("domaine-absolu"), F = (at = 0) => ({ act: "frapper", at }), open = (law: string, at = 0) => ({ act: "ouvrir", law, at });
  const ready = (law: string, n = 4) => { const s = start<DomaineState>(e, n); s.agents[0]!.hold = 4; s.agents[0]!.laws[0] = law as never; return s; };
  it("il faut une emprise pleine ; ouvrir la vide et pose une loi pour trois manches", () => {
    expect(() => e.check(start(e, 4), 0, open((start<DomaineState>(e, 4).agents[0]!.laws[0])!))).toThrow("emprise");
    let s = step(e, ready("sommet"), [mv(0, open("sommet"))]).state; expect(s.domain).toMatchObject({ owner: 0, law: "sommet", left: 3 }); expect(s.agents[0]!.hold).toBe(0);
    for (let i = 0; i < 3; i++) s = step(e, s, []).state; expect(s.domain).toBeNull();
    expect(step(e, ready("sommet"), [mv(0, open("sommet"), 0)]).state.agents[0]!.hold).toBe(2);
  });
  it("chaque loi change le terrain pour tous", () => {
    const pts = (law: string, moves: Move<unknown>[]) => { const s = step(e, ready(law), [mv(0, open(law))]).state; s.agents.forEach((a) => { a.points = 0; }); return step(e, s, moves).state.agents.map((a) => a.points); };
    expect(pts("unique", [mv(1, F(0)), mv(2, F(1))])).toEqual([0, 16, 4, 0]); expect(pts("sommet", [mv(1, F())])[1]).toBe(16);
    expect(pts("tribut", [mv(1, F()), mv(2, F())])[0]).toBe(6); expect(pts("faux-pas", [mv(1, F(), 0)])[0]).toBe(6); expect(pts("silence", [mv(1, F(), 1, 0.5), mv(2, F())])).toEqual([0, 2, 12, 0]);
    const s = step(e, ready("sommet"), [mv(0, open("sommet"))]).state; expect(e.demand(s, 1, F())!.difficulty).toBe(3);
  });
  it("les murs se brisent à plusieurs ; le maître ne brise pas les siens ; deux domaines se heurtent", () => {
    const s = step(e, ready("tribut"), [mv(0, open("tribut"))]).state; expect(() => e.check(s, 0, { act: "briser", at: 0 })).toThrow("ton-domaine");
    const r = step(e, s, [mv(1, { act: "briser", at: 0 }), mv(2, { act: "briser", at: 1 })]); expect(r.state.domain).toBeNull(); expect(kinds(r.events)).toContain("domaine-brise");
    const two = ready("sommet"); two.agents[1]!.hold = 4; const c = step(e, two, [mv(0, open("sommet"), 1, 0.7), mv(1, open(two.agents[1]!.laws[0]!))]); expect(c.state.domain!.owner).toBe(1); expect(kinds(c.events)).toContain("choc"); expect(c.state.agents[0]!.hold).toBe(2);
    expect(() => e.check(start(e, 4), 0, { act: "briser", at: 0 })).toThrow("sans-domaine");
  });
  it("sans fin : la loi reste tant qu'on ne la brise pas", () => {
    let s = start<DomaineState>(e, 4, { variant: "sans-fin" }); s.agents[0]!.hold = 4; s = step(e, s, [mv(0, open(s.agents[0]!.laws[0]!))]).state; for (let i = 0; i < 6; i++) s = step(e, s, []).state; expect(s.domain).not.toBeNull();
  });
});

describe("Combat des Fléaux", () => {
  const e = E("combat-des-fleaux"), at = (s: CombatState, job: string) => s.foes.findIndex((f) => f.job === job), hitOn = (s: CombatState, job: string) => ({ at: at(s, job), how: "frappe" });
  it("le bélier charge si personne ne lui barre la route", () => {
    const s = start<CombatState>(e, 4); expect(step(e, s, []).state.circle).toBe(s.circle - 3);
    const r = step(e, s, [mv(0, { at: at(s, "belier"), how: "barre" })]); expect(r.state.circle).toBe(s.circle); expect(kinds(r.events)).toContain("charge-arretee");
    expect(() => e.check(s, 0, { at: at(s, "ecran"), how: "barre" })).toThrow("rien-a-barrer");
  });
  it("l'écran laissé seul coupe les coups de moitié ; frappé, il ne protège plus", () => {
    const s = start<CombatState>(e, 4), b = at(s, "belier"), lost = (m: Move<unknown>[]) => s.foes[b]!.hp - step(e, s, m).state.foes[b]!.hp;
    // le ravaudeur est tenu, sinon il recoudrait
    const busy = mv(3, hitOn(s, "ravaudeur")); expect(lost([mv(0, hitOn(s, "belier")), busy])).toBe(5); expect(lost([mv(0, hitOn(s, "belier")), mv(1, hitOn(s, "ecran")), busy])).toBe(10);
  });
  it("le ravaudeur recoud le plus blessé, sauf si on le frappe", () => {
    const s = start<CombatState>(e, 4), b = at(s, "belier"); s.foes[b]!.hp = 10;
    expect(step(e, s, []).state.foes[b]!.hp).toBeGreaterThan(10); expect(step(e, s, [mv(0, hitOn(s, "ravaudeur"))]).state.foes[b]!.hp).toBe(10);
  });
  it("les trois à terre : gagné ; en jumeaux, l'un relève l'autre", () => {
    const s = start<CombatState>(e, 3); s.foes.forEach((f) => { f.hp = 4; }); expect(step(e, s, [0, 1, 2].map((i) => mv(i, { at: i, how: "frappe" }))).outcome).toMatchObject({ won: true, reason: "trio-tombe" });
    let t = start<CombatState>(e, 3, { variant: "jumeaux" }); t.foes[at(t, "belier")]!.hp = 1; t = step(e, t, [mv(0, hitOn(t, "belier")), mv(1, hitOn(t, "ecran"))]).state;
    expect(t.foes[at(t, "belier")]!.hp).toBe(0); t = step(e, step(e, t, []).state, []).state; expect(t.foes[at(t, "belier")]!.hp).toBeGreaterThan(0);
  });
});
