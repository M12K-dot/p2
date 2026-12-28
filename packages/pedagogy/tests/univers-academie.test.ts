import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, sceaux, type Engine, type Move } from "../src/univers";
import type { CombatState } from "../src/univers/academie-des-sceaux/combat";
import type { DomaineState } from "../src/univers/academie-des-sceaux/domaine";
import type { ExorcismeState } from "../src/univers/academie-des-sceaux/exorcisme";
import type { MissionsState } from "../src/univers/academie-des-sceaux/missions";
import type { BrechesState } from "../src/univers/academie-des-sceaux/breches";
import type { EclairState } from "../src/univers/academie-des-sceaux/eclair";
import type { ReliquesState } from "../src/univers/academie-des-sceaux/reliques";
import type { TransfigurationState } from "../src/univers/academie-des-sceaux/transfiguration";
import type { TechniquesState } from "../src/univers/academie-des-sceaux/techniques";
import type { TournoiState } from "../src/univers/academie-des-sceaux/tournoi";
import type { ChasseState } from "../src/univers/academie-des-sceaux/chasse";
import type { EchangeState } from "../src/univers/academie-des-sceaux/echange";
import type { EntrainementState } from "../src/univers/academie-des-sceaux/entrainement";
import type { FragmentsState } from "../src/univers/academie-des-sceaux/fragments";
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
    const s = start<ExorcismeState>(e, 3), p = s.plagues[0]!, good = sceaux.answerTo(p.nature), assaut = Math.max(1, Math.round(3 * s.r.assault)), bad = (p.nature + 1) % 5, neutral = (p.nature + 2) % 5;
    const lost = (moves: Move<unknown>[]) => p.hp - step(e, s, moves).state.plagues[0]!.hp;
    expect(lost([mv(0, { seal: good })])).toBe(20); expect(lost([mv(0, { seal: neutral })])).toBe(10); expect(lost([mv(0, { seal: bad })])).toBe(0);
    expect(lost([mv(0, { seal: good }), mv(1, { seal: good })])).toBe(50);
    expect(kinds(step(e, s, [mv(0, { seal: good })]).events)).toContain("etourdi"); expect(step(e, s, [mv(0, { seal: good })]).state.circle).toBe(s.circle);
    expect(step(e, s, [mv(0, { seal: neutral })]).state.circle).toBe(s.circle - assaut);
  });
  it("le sujet suit le sceau ; le cercle à zéro termine la partie", () => {
    const s = start<ExorcismeState>(e, 1), a = e.demand(s, 0, { seal: 0 })!, b = e.demand(s, 0, { seal: 1 })!; expect(a.topic).not.toBe(b.topic);
    s.circle = 1; expect(step(e, s, [mv(0, { seal: 0 }, 0)]).outcome).toMatchObject({ won: false, reason: "cercle-rompu" });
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
    expect(step(e, at("masse"), all).state.trials[0]!.marks).toEqual([13.3, 10]); expect(step(e, at("chaine"), all).state.trials[0]!.marks).toEqual([6.7, 10]); expect(step(e, at("justesse"), all).state.trials[0]!.marks).toEqual([26.7, 20]);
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
  it("à deux, deux nœuds d'un coup ; le fléau d'un lieu que personne ne tient frappe ; sans souffle, une manche à l'infirmerie", () => {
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
  it("le pari pose une question plus dure ; brûle-vie se paie en réussissant ; ratée, aucune technique ne coûte", () => {
    expect(life(step(e, duel("pari"), [mv(0, { tech: 0, on: 1 })]))).toEqual([12, 3]); expect(life(step(e, duel("pari"), [mv(0, { tech: 0, on: 1 }, 0)]))).toEqual([12, 12]);
    { const s = duel("pari", "echo"); s.base = 1; expect(e.demand(s, 0, { tech: 0, on: 1 })!.difficulty).toBe(e.demand(s, 0, { tech: 1, on: 1 })!.difficulty + 1); }
    expect(life(step(e, duel("brule-vie"), [mv(0, { tech: 0, on: 1 })]))).toEqual([10, 5]); expect(life(step(e, duel("brule-vie"), [mv(0, { tech: 0, on: 1 }, 0)]))).toEqual([12, 12]);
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
    expect(step(e, ready("sommet"), [mv(0, open("sommet"), 0)]).state.agents[0]!.hold).toBe(4);
  });
  it("chaque loi change le terrain pour tous", () => {
    const pts = (law: string, moves: Move<unknown>[]) => { const s = step(e, ready(law), [mv(0, open(law))]).state; s.agents.forEach((a) => { a.points = 0; }); return step(e, s, moves).state.agents.map((a) => a.points); };
    expect(pts("unique", [mv(1, F(0)), mv(2, F(1))])).toEqual([0, 16, 4, 0]); expect(pts("sommet", [mv(1, F())])[1]).toBe(16);
    // l'hôte ne récolte que s'il réussit lui-même
    expect(pts("tribut", [mv(1, F()), mv(2, F())])[0]).toBe(0); expect(pts("tribut", [mv(0, F(1)), mv(1, F()), mv(2, F())])[0]).toBe(pts("tribut", [mv(0, F(1))])[0]! + 6);
    expect(pts("foule", [mv(1, F()), mv(2, F())])[1]).toBeGreaterThan(pts("foule", [mv(1, F()), mv(2, F(1))])[1]!); expect(pts("silence", [mv(1, F(), 1, 0.5), mv(2, F())])).toEqual([0, 2, 12, 0]);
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
    const s = start<CombatState>(e, 4); expect(step(e, s, []).state.circle).toBe(s.circle - Math.round(4 * s.r.charge));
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

describe("Reliques Maudites", () => {
  const e = E("reliques-maudites"), v = (s: unknown, i = 0) => e.view(s, i) as sceaux.ReliquesView;
  const give = (s: ReliquesState, i: number, id: sceaux.Relic, pure = false) => { s.agents[i]!.bag.push({ id, topic: s.topics[0]!, pure, seen: true, age: 0 }); return s; };
  it("trop de mains pour une relique : les réponses les plus nettes d'abord ; le masque passe devant tout le monde", () => {
    const s = start<ReliquesState>(e, 4); s.copies = 1; s.altar[0]!.id = "lampe";
    const r = step(e, s, [mv(0, { take: 0 }, 1, 0.8), mv(1, { take: 0 }, 1, 1), mv(2, { take: 0 }, 0)]); expect(r.state.agents.map((a) => a.bag.length)).toEqual([0, 1, 0, 0]); expect(kinds(r.events)).toEqual(expect.arrayContaining(["trop-tard", "rate"]));
    give(s, 0, "masque"); expect(step(e, s, [mv(0, { take: 0 }, 1, 0.8), mv(1, { take: 0 }, 1, 1)]).state.agents[0]!.bag).toHaveLength(2);
  });
  it("trois charges au plus ; purifier allège, arrête le mal et garde le don", () => {
    const s = start<ReliquesState>(e, 2); s.altar[0]!.id = "plume"; give(give(s, 0, "miroir"), 0, "tambour"); expect(v(s).load).toBe(3); expect(() => e.check(s, 0, { take: 0 })).toThrow("mains-pleines");
    const r = step(e, s, [mv(0, { purify: 1 })]); expect(v(r.state).load).toBe(1); expect(() => e.check(r.state, 0, { purify: 1 })).toThrow("deja-pure");
    const cup = give(start<ReliquesState>(e, 2), 0, "coupe"), pure = give(start<ReliquesState>(e, 2), 0, "coupe", true);
    // une relique fêlée se brise après trois manches réussies, sauf purifiée
    cup.altar[0]!.id = "tambour"; cup.agents[0]!.bag[0]!.age = pure.agents[0]!.bag[0]!.age = 2; pure.altar[0]!.id = "tambour";
    const garde = (s: ReliquesState, n: number) => step(e, s, [mv(0, { take: 0 }, n)]).state.agents[0]!.bag.some((x) => x.id === "coupe"); expect(garde(cup, 1)).toBe(false); expect(garde(cup, 0)).toBe(true); expect(garde(pure, 1)).toBe(true);
  });
  it("le sablier paie à la fin s'il est pur, et coûte sinon ; au tombeau, la malédiction ne se lit pas d'avance", () => {
    const end = (pure: boolean) => { const s = give(start<ReliquesState>(e, 2), 0, "sablier", pure); s.round = s.rounds; s.agents[0]!.points = 20; return step(e, s, []); };
    expect(end(true).state.agents[0]!.points).toBe(42); expect(end(false).state.agents[0]!.points).toBe(12); expect(end(true).outcome).toMatchObject({ reason: "autel-vide" });
    expect(v(start(e, 2, { variant: "tombeau" })).altar.every((x) => !x.known)).toBe(true); expect(v(start(e, 2)).altar.every((x) => x.known)).toBe(true);
  });
});

describe("Éclair Noir", () => {
  const e = E("eclair-noir"), hitWith = (force: number) => ({ act: "frapper", force }), full = (s: EclairState, i: number) => { s.agents[i]!.streak = s.r.streak; return s; };
  it("trois parfaits de suite chargent ; un indice ralentit, une erreur éteint tout ; la frappe d'après vaut dix fois plus", () => {
    let s = start<EclairState>(e, 2); for (let i = 0; i < 3; i++) s = step(e, s, [mv(0, hitWith(1))]).state; expect(s.agents[0]).toMatchObject({ streak: 3, points: 3 });
    const r = step(e, s, [mv(0, hitWith(3))]); expect(r.state.agents[0]).toMatchObject({ streak: 0, points: 33, bolts: 1 });
    s.agents[0]!.streak = 2; expect(step(e, s, [mv(0, hitWith(1), 1, 0.8)]).state.agents[0]!.streak).toBe(1); expect(step(e, s, [mv(0, hitWith(1), 0)]).state.agents[0]!.streak).toBe(0);
  });
  it("détourner prend une part de l'éclair ; tenir ruine la série du voleur", () => {
    const s = full(start<EclairState>(e, 2), 0), cut = { act: "couper", on: 0 }; s.agents[1]!.streak = 2;
    expect(step(e, s, [mv(0, hitWith(2)), mv(1, cut)]).state.agents.map((a) => a.points)).toEqual([10, 10]);
    const r = step(e, s, [mv(0, { act: "tenir" }), mv(1, cut)]); expect(r.state.agents.map((a) => a.streak)).toEqual([3, 0]); expect(kinds(r.events)).toContain("feinte");
    const t = full(start<EclairState>(e, 2, { variant: "tempete" }), 0); expect(step(e, t, [mv(0, hitWith(2)), mv(1, cut)]).state.agents.map((a) => a.points)).toEqual([0, 20]);
  });
  it("on ne tient pas une charge qu'on n'a pas, on ne détourne ni rien ni soi-même", () => {
    const s = full(start<EclairState>(e, 3), 0); expect(() => e.check(s, 1, { act: "tenir" })).toThrow("pas-de-charge"); expect(() => e.check(s, 1, { act: "couper", on: 2 })).toThrow("rien-a-couper"); expect(() => e.check(s, 0, { act: "couper", on: 0 })).toThrow("soi-meme"); expect(() => e.check(s, 0, hitWith(4))).toThrow("invalide");
  });
});

describe("Transfiguration", () => {
  const e = E("transfiguration"), v = (s: unknown) => e.view(s, 0) as sceaux.TransfigurationView;
  const known = (o: Parameters<typeof start>[2] = {}) => { const s = start<TransfigurationState>(e, 3, o); s.foes[0]!.order = ["ranger", "calculer", "ordonner", "calculer"]; s.seen = ["ranger"]; s.step = 0; return s; };
  it("la question vient de la même leçon, dans la forme choisie", () => {
    const s = known(), t = s.foes[0]!.topic.id; expect(e.demand(s, 0, { act: "suivre" })).toMatchObject({ topic: t, shape: "ranger" }); expect(e.demand(s, 0, { act: "devancer", form: "calculer" })).toMatchObject({ topic: t, shape: "calculer" });
    expect(() => e.check(s, 0, { act: "devancer", form: "ranger" })).toThrow("forme-du-moment"); expect(() => e.check(s, 0, { act: "devancer", form: "regler" })).toThrow("invalide");
  });
  it("devancer juste : le triple et pas d'attaque ; faux pari : la moitié et l'assaut ; la suite ne se dit pas", () => {
    const s = known(), good = step(e, s, [mv(0, { act: "devancer", form: "calculer" })]), bad = step(e, s, [mv(0, { act: "devancer", form: "ordonner" })]);
    expect(s.foes[0]!.hp - good.state.foes[0]!.hp).toBe(30); expect(good.state.circle).toBe(s.circle); expect(s.foes[0]!.hp - bad.state.foes[0]!.hp).toBe(5); expect(bad.state.circle).toBe(s.circle - Math.max(1, Math.round(s.agents.length * s.r.assault)));
    expect(v(s)).not.toHaveProperty("order"); expect(v(s).seen).toEqual(["ranger"]); expect(v(good.state).seen).toEqual(["ranger", "calculer"]);
  });
  it("en volte, il repart à l'envers à mi-vie ; figer le dernier gagne", () => {
    const s = known({ variant: "volte" }); s.foes[0]!.hp = Math.ceil(s.foes[0]!.max / 2) + 5; const r = step(e, s, [mv(0, { act: "suivre" })]); expect(kinds(r.events)).toContain("volte"); expect(v(r.state)).toMatchObject({ turned: true, form: "calculer" });
    const last = known(); last.at = last.foes.length - 1; last.foes[last.at]!.hp = 1; expect(step(e, last, [mv(0, { act: "suivre" })]).outcome).toMatchObject({ won: true, reason: "transfigure" });
  });
});

describe("La Nuit des Brèches", () => {
  const e = E("la-nuit-des-breches"), v = (s: unknown, i = 0) => e.view(s, i) as sceaux.BrechesView, sew = (at: number) => ({ at, how: "coudre" }), bar = (at: number) => ({ at, how: "barrer" });
  const calm = (n = 1, o: Parameters<typeof start>[2] = {}) => { const s = start<BrechesState>(e, n, o); for (const p of s.places) p.wide = 0; return s; };
  it("on n'agit que chez soi ou chez un voisin, jamais dans un quartier perdu", () => {
    const s = calm(); s.agents[0]!.at = 0; expect(() => e.check(s, 0, sew(8))).toThrow("quartier-loin"); expect(e.check(s, 0, sew(1))).toEqual(sew(1)); s.places[1]!.lost = true; expect(() => e.check(s, 0, sew(1))).toThrow("quartier-perdu");
  });
  it("recoudre referme ; laissée seule, la brèche s'élargit puis submerge ; barrer l'empêche de passer", () => {
    const s = calm(); s.places[4]!.wide = 1; expect(step(e, s, [mv(0, sew(4))]).state.places[4]!.wide).toBe(0); expect(step(e, s, []).state.places[4]!.wide).toBe(2);
    s.round = 2; s.places[4]!.wide = 2; expect(kinds(step(e, s, []).events)).toContain("passe"); const held = step(e, s, [mv(0, bar(4))]); expect(kinds(held.events)).not.toContain("passe"); expect(kinds(held.events)).toContain("contenue");
    s.places[4]!.wide = s.r.drown - 1; expect(step(e, s, []).state.places[4]!.lost).toBe(true);
  });
  it("tenir jusqu'à l'aube gagne, trop de quartiers perdus fait perdre ; la lune noire cache le lointain", () => {
    const s = calm(); s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: true, reason: "nuit-tenue" });
    const d = calm(); for (let i = 0; i < d.limit; i++) d.places[i]!.wide = d.r.drown - 1; expect(step(e, d, []).outcome).toMatchObject({ won: false, reason: "ville-noyee" });
    const n = calm(1, { variant: "lune-noire" }); n.agents[0]!.at = 0; n.places[8]!.wide = 2; expect(v(n).places[8]!.wide).toBeNull(); expect(v(n).places[1]!.wide).toBe(0);
  });
});

/** La règle de maek : une réponse ratée ne fait partir aucune attaque et n'enlève ni ne rapporte aucun point. */
describe("une réponse ratée ne fait rien", () => {
  const rate = <S>(m: string, n: number, choix: (s: S, i: number) => unknown, prep: (s: S) => void = () => {}) => {
    const e = E(m), s = start<S>(e, n); prep(s); const all = (score: (i: number) => number) => step(e, s, Array.from({ length: n }, (_, i) => mv(i, choix(s, i), score(i))));
    return { s, tous: all(() => 0), un: all((i) => Number(i === 0)) };
  };
  type P = { agents: { points: number }[] }; const pts = (s: P) => s.agents.map((a) => a.points);
  it("Exorcisme : le fléau garde sa vie, seul celui qui réussit marque", () => {
    const { s, tous, un } = rate<ExorcismeState>("exorcisme", 3, (x) => ({ seal: sceaux.answerTo(x.plagues[0]!.nature) }));
    expect(tous.state.plagues[0]!.hp).toBe(s.plagues[0]!.hp); expect(pts(tous.state)).toEqual([0, 0, 0]); expect(pts(un.state).slice(1)).toEqual([0, 0]); expect(pts(un.state)[0]).toBeGreaterThan(0); expect(tous.state.agents.map((a) => a.aura)).toEqual(s.agents.map((a) => a.aura));
  });
  it("Combat des Fléaux : aucun fléau touché, et le cercle ne perd que ce que le bélier charge", () => {
    const { s, tous, un } = rate<CombatState>("combat-des-fleaux", 3, () => ({ at: 0, how: "frappe" })), charge = tous.events.filter((x) => x.k === "charge").reduce((a, x) => a + x.n!, 0);
    expect(tous.state.foes.map((f) => f.hp)).toEqual(s.foes.map((f) => f.hp)); expect(pts(tous.state)).toEqual([0, 0, 0]); expect(s.circle - tous.state.circle).toBe(charge); expect(pts(un.state).slice(1)).toEqual([0, 0]);
  });
  it("Transfiguration : le fléau garde sa vie ; quand un seul le fige, lui seul a la prime", () => {
    const { s, tous, un } = rate<TransfigurationState>("transfiguration", 3, () => ({ act: "suivre" }), (x) => { x.foes[0]!.hp = 1; });
    expect(tous.state.foes[0]!.hp).toBe(s.foes[0]!.hp); expect(pts(tous.state)).toEqual([0, 0, 0]); expect(kinds(un.events)).toContain("fige"); expect(pts(un.state).slice(1)).toEqual([0, 0]);
  });
  it("La Nuit des Brèches : rien n'est recousu, aucun point", () => {
    const { tous, un } = rate<BrechesState & P>("la-nuit-des-breches", 4, (x, i) => e0(x, i)); expect(pts(tous.state)).toEqual([0, 0, 0, 0]); expect(pts(un.state).slice(1)).toEqual([0, 0, 0]); expect(kinds(tous.events)).not.toContain("coud");
  });
  const e0 = (s: BrechesState, i: number) => E("la-nuit-des-breches").check(s, i, E("la-nuit-des-breches").bot(s, i, new Rng(3)));
  it("Missions d'Exorcisme : aucun nœud défait ; une seule réussite protège tous ceux qui sont là", () => {
    const { s, tous, un } = rate<MissionsState>("missions-d-exorcisme", 2, () => ({ at: 0 }), (x) => { x.places[0]!.rank = 1; x.places[0]!.knots = 3; });
    expect(tous.state.places[0]!.knots).toBe(s.places[0]!.knots); expect(pts(tous.state)).toEqual([0, 0]); expect(pts(un.state)[1]).toBe(0); expect(un.state.agents[1]!.breath).toBe(s.agents[1]!.breath);
  });
  it("Tournoi des Écoles : aux épreuves une erreur n'enlève rien, au duel elle ne touche pas", () => {
    const e = E("tournoi-des-ecoles"), s = start<TournoiState>(e, 6); s.trials[0]!.kind = "justesse"; const A = { act: "appui" }, seul = step(e, s, [mv(0, A)]).state.trials[0]!.marks![0], avec = step(e, s, [mv(0, A), mv(2, A, 0), mv(4, A, 0)]).state;
    expect(avec.trials[0]!.marks![0]).toBe(seul); expect([avec.points[2], avec.points[4]]).toEqual([0, 0]);
    const d = start<TournoiState>(e, 6, { variant: "duels" }), r = step(e, d, [0, 1, 2, 3, 4, 5].map((i) => mv(i, e.check(d, i, e.bot(d, i, new Rng(2))), 0))); if (d.duels.length) expect(r.state.duels.map((x) => [x.ha, x.hb])).toEqual(d.duels.map((x) => [x.ha, x.hb]));
  });
  it("Techniques Maudites : ratée, la technique ne part pas et ne coûte rien", () => {
    const e = E("techniques-maudites"), s = start<TechniquesState>(e, 3), r = step(e, s, [0, 1, 2].map((i) => mv(i, { tech: 0, on: (i + 1) % 3 }, 0))); expect(r.state.agents.map((a) => a.life)).toEqual(s.agents.map((a) => a.life)); expect(r.state.agents.map((a) => a.points)).toEqual([0, 0, 0]);
  });
  it("Domaine Absolu : ni point, ni emprise perdue", () => {
    const { s, tous, un } = rate<DomaineState>("domaine-absolu", 4, () => ({ act: "frapper", at: 0 }), (x) => { x.agents[1]!.hold = 3; }); expect(pts(tous.state)).toEqual([0, 0, 0, 0]); expect(tous.state.agents.map((a) => a.hold)).toEqual(s.agents.map((a) => a.hold)); expect(pts(un.state).slice(1)).toEqual([0, 0, 0]);
  });
  it("Reliques Maudites : la besace et les points ne bougent pas", () => {
    const { s, tous } = rate<ReliquesState>("reliques-maudites", 2, () => ({ take: 0 }), (x) => { for (const a of x.agents) { a.points = 20; a.bag.push({ id: "miroir", topic: x.topics[0]!, pure: false, seen: true, age: 2 }, { id: "coupe", topic: x.topics[0]!, pure: false, seen: true, age: 2 }); } });
    expect(pts(tous.state)).toEqual([20, 20]); expect(tous.state.agents.map((a) => a.bag)).toEqual(s.agents.map((a) => a.bag));
  });
  it("Éclair Noir : aucune foudre ; une charge attend au lieu de se perdre", () => {
    const { s, tous } = rate<EclairState>("eclair-noir", 3, (x, i) => E("eclair-noir").check(x, i, E("eclair-noir").bot(x, i, new Rng(4))), (x) => { x.agents[0]!.streak = x.r.streak; });
    expect(tous.state.agents.map((a) => a.points)).toEqual(s.agents.map((a) => a.points)); expect(tous.state.agents[0]!.streak).toBe(s.agents[0]!.streak);
  });
});

describe("Échange entre Écoles", () => {
  const e = E("echange-entre-ecoles"), v = (s: EchangeState, i = 0) => e.view(s, i) as sceaux.EchangeView;
  it("chaque binôme mêle les deux écoles ; on voit la main de l'autre, jamais celle des autres binômes", () => {
    const s = start<EchangeState>(e, 6); expect(s.crews).toHaveLength(3); for (const c of s.crews) expect(new Set(c.map((i) => i % 2)).size).toBe(2);
    const w = v(s); expect(w.mine).toHaveLength(3); expect(w.theirs).toHaveLength(3); expect(w.partner! % 2).toBe(1); expect(e.shares!(s, 0, w.partner!)).toBe(true); expect(JSON.stringify(e.view(s, null))).not.toContain('"lit":true');
    const seven = start<EchangeState>(e, 7); expect(seven.crews.flat().sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it("éclairer, puis prendre : la leçon éclairée est plus facile et paie bien plus ; elle laisse sa place", () => {
    const s = start<EchangeState>(e, 4), p = v(s).partner!, r = step(e, s, [mv(p, { from: "mien", card: 0 })]).state; expect(v(r).theirs[0]!.lit).toBe(true); expect(() => e.check(r, p, { from: "mien", card: 0 })).toThrow("deja-eclairee");
    expect(e.demand(r, 0, { from: "autre", card: 0 })!.difficulty).toBeLessThan(e.demand(r, 0, { from: "autre", card: 1 })!.difficulty);
    const lit = step(e, r, [mv(0, { from: "autre", card: 0 })]).state, dark = step(e, r, [mv(0, { from: "autre", card: 1 })]).state; expect(lit.agents[0]!.points).toBeGreaterThan(dark.agents[0]!.points); expect(v(lit).theirs[0]!.lit).toBe(false); expect(lit.agents[p]!.given).toBe(1);
  });
  it("les deux prennent chez l'autre : la corde fait un nœud ; en ronde, les mains changent de côté", () => {
    const s = start<EchangeState>(e, 4), p = v(s).partner!, r = step(e, s, [mv(0, { from: "autre", card: 0 }), mv(p, { from: "autre", card: 0 })]); expect(kinds(r.events)).toContain("noue"); expect(kinds(step(e, s, [mv(0, { from: "autre", card: 0 }), mv(p, { from: "autre", card: 0 }, 0)]).events)).not.toContain("noue");
    let t = start<EchangeState>(e, 4, { variant: "ronde" }); const q = v(t).partner!, his = t.agents[q]!.hand.map((x) => x.topic.id); for (let i = 0; i < 3; i++) t = step(e, t, []).state; expect(t.agents[0]!.hand.map((x) => x.topic.id)).toEqual(his);
  });
  it("rater ne coûte rien, et le binôme d'un guerrier attend l'élève", () => {
    const s = start<EchangeState>(e, 4), p = v(s).partner!, r = step(e, s, [mv(0, { from: "autre", card: 0 }, 0)]).state; expect(r.agents.map((a) => a.points)).toEqual([0, 0, 0, 0]); expect(r.agents[p]!.hand).toEqual(s.agents[p]!.hand); expect(e.camp!(s, 0)).toBe(e.camp!(s, p)); expect(e.camp!(s, 0)).not.toBe(e.camp!(s, [1, 2, 3].find((x) => x !== p)!));
  });
});

describe("Entraînement des Exorcistes", () => {
  const e = E("entrainement-des-exorcistes"), v = (s: EntrainementState, i = 0) => e.view(s, i) as sceaux.EntrainementView;
  it("lent : la moitié, facile ; vif : tout d'un coup, plus dur", () => {
    const s = start<EntrainementState>(e, 1); expect(e.demand(s, 0, { spot: 0, way: "vif" })!.difficulty).toBeGreaterThan(e.demand(s, 0, { spot: 0, way: "lent" })!.difficulty);
    expect(v(step(e, s, [mv(0, { spot: 0, way: "lent" })]).state).spots[0]!.left).toBe(1); const r = step(e, s, [mv(0, { spot: 0, way: "vif" })]).state; expect(v(r).spots[0]).toMatchObject({ left: 0, ripeIn: 2 }); expect(() => e.check(r, 0, { spot: 0, way: "vif" })).toThrow("deja-ferme"); expect(() => e.check(r, 0, { spot: 0, way: "ancrer" })).toThrow("pas-mur");
  });
  it("rater ne coûte rien : un ruban marque le point, et le réussir ensuite vaut double", () => {
    const s = start<EntrainementState>(e, 1), r = step(e, s, [mv(0, { spot: 1, way: "vif" }, 0)]); expect(r.state.agents[0]).toMatchObject({ points: 0 }); expect(v(r.state).spots[1]).toMatchObject({ left: 2, weak: true }); expect(kinds(r.events)).toEqual(["rate", "ruban"]);
    const w = step(e, r.state, [mv(0, { spot: 1, way: "vif" })]); expect(w.state.agents[0]!.points).toBe(2 * step(e, s, [mv(0, { spot: 1, way: "vif" })]).state.agents[0]!.points); expect(kinds(w.events)).toContain("faiblesse-vaincue");
  });
  it("mûr, un point s'ancre ; tous fermés : séance tenue, chacun pour la sienne", () => {
    let s = start<EntrainementState>(e, 2, { short: true }); for (const k of [0, 1, 2]) s = step(e, s, [mv(0, { spot: k, way: "vif" })]).state; expect(v(s).spots[0]!.ripeIn).toBe(0); s = step(e, s, [mv(0, { spot: 0, way: "ancrer" })]).state; expect(v(s).spots[0]!.anchored).toBe(true);
    let out = null; while (!out) { const x = step(e, s, []); s = x.state; out = x.outcome; } expect(out.results.map((r) => r.won)).toEqual([true, false]); expect(out.results[0]!.stars).toBeGreaterThanOrEqual(2);
  });
  it("sous le regard du maître, deux points au plus, les rubans d'abord", () => {
    let s = start<EntrainementState>(e, 1, { variant: "regard" }); const open = () => v(s).spots.flatMap((x, k) => (x.open ? [k] : [])); expect(open()).toHaveLength(2); const k = open()[0]!; s = step(e, s, [mv(0, { spot: k, way: "lent" }, 0)]).state; expect(open()).toContain(k); expect(() => e.check(s, 0, { spot: [0, 1, 2, 3, 4].find((x) => !open().includes(x)), way: "lent" })).toThrow("pas-montre");
  });
});

describe("Chasse aux Fléaux", () => {
  const e = E("chasse-aux-fleaux"), v = (s: ChasseState) => e.view(s, 0) as sceaux.ChasseView;
  const pose = (n = 3) => { const s = start<ChasseState>(e, n); s.agents.forEach((a) => { a.at = s.beasts[0]!.cell; }); return s; };
  it("sa clairière ne se dit jamais avant qu'il soit acculé", () => {
    const s = start<ChasseState>(e, 3); expect(v(s).beasts[0]).toMatchObject({ cell: null, topic: null }); expect(JSON.stringify(v(s))).not.toMatch(/"(species|path|from)"/); expect(v(s).tracks).toHaveLength(1); expect(v(s).beasts[0]!.traits).toHaveLength(1);
  });
  it("fouiller une trace donne son âge et un caractère ; fouiller sa clairière l'accule", () => {
    const s = pose(), b = s.beasts[0]!, t = b.path.at(-1)!, r = step(e, s, [mv(0, { act: "fouiller", at: t.cell })]); expect(kinds(r.events)).toContain("trace"); expect(v(r.state).beasts[0]!.traits).toHaveLength(2); expect(v(r.state).tracks.some((k) => k.cell === t.cell && k.age === 2)).toBe(true);
    const h = step(e, s, [mv(0, { act: "fouiller", at: b.cell })]); expect(kinds(h.events)).toContain("debusque"); expect(v(h.state).beasts[0]!.cell).toBe(b.cell); expect(h.state.beasts[0]!.cell).toBe(b.cell);
    const w = step(e, s, [mv(0, { act: "fouiller", at: b.cell }, 0)]); expect(v(w.state).beasts[0]!.cell).toBeNull(); expect(w.state.agents[0]!.points).toBe(0);
  });
  it("le bon nom l'apaise ; le mauvais le délivre ; une réponse ratée ne le délivre pas", () => {
    const s = pose(); s.goal = 1; const h = step(e, s, [mv(0, { act: "fouiller", at: s.beasts[0]!.cell })]).state, sp = h.beasts[0]!.species, id = h.beasts[0]!.id, dire = (species: number, score = 1) => step(e, h, [mv(1, { act: "nommer", b: id, species }, score)]);
    expect(dire(sp).outcome).toMatchObject({ won: true, reason: "foret-calme" }); expect(kinds(dire((sp + 1) % 6).events)).toContain("mauvais-nom"); expect(v(dire((sp + 1) % 6).state).beasts[0]!.cell).toBeNull(); expect(v(dire(sp, 0).state).beasts[0]!.cell).toBe(h.beasts[0]!.cell); expect(() => e.check(s, 0, { act: "nommer", b: id, species: 0 })).toThrow("pas-accule");
  });
  it("le guetter là où il va entrer l'accule ; trop loin, on n'y va pas", () => {
    let ok = false; for (let k = 0; k < 20 && !ok; k++) { const s = start<ChasseState>(e, 3, { seed: k + 1 }), next = step(e, s, [], 9).state.beasts[0]!.cell; s.agents[0]!.at = next; const r = step(e, s, [mv(0, { act: "guetter" })]); ok = kinds(r.events).includes("tombe-dedans"); } expect(ok).toBe(true);
    const s = start<ChasseState>(e, 1); s.agents[0]!.at = 0; expect(() => e.check(s, 0, { act: "fouiller", at: 19 })).toThrow("clairiere-loin");
  });
  it("sans lune, la direction manque", () => { expect(v(start(e, 3, { variant: "sans-lune" })).tracks.every((t) => t.to === null)).toBe(true); expect(v(start(e, 3)).tracks.every((t) => t.to !== null)).toBe(true); });
});

describe("Les Vingt Fragments", () => {
  const e = E("les-vingt-fragments"), v = (s: FragmentsState) => e.view(s, 0) as sceaux.FragmentsView;
  it("chaque fragment renforce son sanctuaire et le Sonneur à la fois", () => {
    const s = start<FragmentsState>(e, 3), a = v(s), b = v(step(e, s, [mv(0, { act: "chercher", at: 2 })]).state); expect(b.total).toBe(1); expect(b.seals[2]!.force).toBeGreaterThan(a.seals[2]!.force); expect(b.foreseen).toBeGreaterThan(a.foreseen); expect(b.seals[0]!.force).toBe(a.seals[0]!.force);
  });
  it("on le défie à plusieurs, ou il s'éveille seul ; il faut au moins un fragment", () => {
    const s = start<FragmentsState>(e, 4); expect(() => e.check(s, 0, { act: "defier" })).toThrow("aucun-fragment"); s.frags[0] = 2; const D = { act: "defier" }; expect(step(e, s, [mv(0, D)]).state.phase).toBe("quete"); expect(step(e, s, [mv(0, D), mv(1, D, 0)]).state.phase).toBe("quete"); expect(step(e, s, [mv(0, D), mv(1, D)]).state.phase).toBe("combat");
    let t = start<FragmentsState>(e, 1), n = 0; while (t.phase === "quete" && n++ < 30) t = step(e, t, []).state; expect(t.phase).toBe("combat"); expect(t.round).toBeLessThanOrEqual(t.rounds - 4);
  });
  it("il assourdit le dernier sanctuaire frappé ; rater ne le touche pas ; à zéro la cloche est refondue", () => {
    const s = start<FragmentsState>(e, 3); s.frags = [4, 4, 0, 0, 0]; s.phase = "combat"; s.hp = s.max = 60; const F = (at: number) => ({ act: "frapper", at }), r = step(e, s, [mv(0, F(1))]); expect(r.state.hp).toBeLessThan(60); expect(r.state.dull).toBe(1); expect(() => e.check(r.state, 0, F(1))).toThrow("assourdi");
    const w = step(e, s, [mv(0, F(1), 0), mv(1, F(0), 0)]); expect(w.state.hp).toBe(60); expect(w.state.agents.map((a) => a.points)).toEqual([0, 0, 0]); expect(w.state.dull).toBeNull(); s.hp = 3; expect(step(e, s, [mv(2, F(0))]).outcome).toMatchObject({ won: true, reason: "cloche-refondue" });
  });
  it("les dons : l'onde referme le cercle, le souffle rend les questions plus faciles, la racine le retient", () => {
    const s = start<FragmentsState>(e, 3); s.frags[0] = 3; s.circle = 2; expect(step(e, s, [mv(0, { act: "chercher", at: 0 })]).state.circle).toBeGreaterThan(s.circleMax); s.phase = "combat"; s.hp = s.max = 999; s.circle = 10; s.base = 2; const d = e.demand(s, 0, { act: "frapper", at: 1 })!.difficulty; s.frags[4] = 4; expect(e.demand(s, 0, { act: "frapper", at: 1 })!.difficulty).toBe(d - 1);
    s.r = { ...s.r, assault: 2 }; const lost = (k: number) => { s.frags[2] = k; return 10 - step(e, s, []).state.circle; }; expect(lost(4)).toBeLessThan(lost(3));
  });
});
