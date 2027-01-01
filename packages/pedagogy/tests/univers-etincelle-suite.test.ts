/** L'Âge de l'Étincelle, les neuf modes de la suite : ce qui fait la règle de chacun, sa victoire et sa défaite. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { engineOf, type CatastropheView, type ChaineView, type CivilisationView, type CommerceView, type ConseilView, type Engine, type GrandeInventionView, type IndustrieView, type MarcheView, type Move, type RevolutionView } from "../src/univers";
import type { CatastropheState } from "../src/univers/age-de-l-etincelle/catastrophe";
import type { ChaineState } from "../src/univers/age-de-l-etincelle/chaine";
import type { CivilisationState } from "../src/univers/age-de-l-etincelle/civilisation";
import type { CommerceState } from "../src/univers/age-de-l-etincelle/commerce";
import type { ConseilState } from "../src/univers/age-de-l-etincelle/conseil";
import { chantierDe, saisonDe } from "../src/univers/age-de-l-etincelle/etages";
import type { GrandeInventionState } from "../src/univers/age-de-l-etincelle/grande-invention";
import type { IndustrieState } from "../src/univers/age-de-l-etincelle/industrie";
import type { MarcheState } from "../src/univers/age-de-l-etincelle/marche";
import type { RevolutionState } from "../src/univers/age-de-l-etincelle/revolution";
import { TOPICS } from "./univers-sim";

const E = (m: string) => engineOf("age-de-l-etincelle", m)!;
const start = <S>(e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; rules?: object; world?: unknown; bots?: number[]; week?: number } = {}) =>
  e.setup({ seed: o.seed ?? 5, seats: Array.from({ length: n }, (_, i) => ({ bot: !!o.bots?.includes(i), skill: 0, team: 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 2, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: o.week ?? 1, world: o.world }) as S;
const mv = (seat: number, choice: unknown, score = 1): Move<unknown> => ({ seat, choice, score, strength: score });
const step = <S>(e: Engine, s: S, moves: Move<unknown>[]) => e.resolve(s, moves, new Rng(9)) as { state: S; events: ReturnType<Engine["resolve"]>["events"]; outcome: ReturnType<Engine["resolve"]>["outcome"] };
const kinds = (ev: { k: string }[]) => ev.map((x) => x.k);

describe("La Révolution scientifique", () => {
  const e = E("la-revolution-scientifique"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as RevolutionView;
  it("une découverte ouvre la suivante, et deux branches ouvrent la synthèse", () => {
    const s = start<RevolutionState>(e, 2); expect(v(s).mine!.open).toEqual([0, 4, 8]); expect(() => e.check(s, 0, { vers: 1 })).toThrow("branche-fermee"); expect(() => e.check(s, 0, { enseigner: true })).toThrow("rien-a-enseigner");
    const r = step(e, s, [mv(0, { vers: 0 })]); expect(r.state.minds[0]!.known[0]).toBe(true); expect(v(r.state).mine!.open).toEqual([1, 4, 8]);
    for (const k of [0, 1, 2, 4, 5]) r.state.minds[0]!.known[k] = true; expect(v(r.state).mine!.open).not.toContain(12); r.state.minds[0]!.known[6] = true; expect(v(r.state).mine!.open).toContain(12);
  });
  it("le premier signe la découverte, puis elle coûte moins aux autres ; le vivant donne plus de valeur, et une erreur ne rapporte rien", () => {
    const s = start<RevolutionState>(e, 2), before = v(s, 1).nodes[1]!.need; s.minds[0]!.known[0] = s.minds[1]!.known[0] = true; s.minds[0]!.done[1] = 9;
    const r = step(e, s, [mv(0, { vers: 1 })]); expect(r.events).toContainEqual({ k: "premier", s: 0, t: 1, n: 3 }); expect(v(r.state, 1).nodes[1]!.need).toBeLessThan(before);
    expect(kinds(step(e, s, [mv(1, { vers: 1 }, 0)]).events)).toEqual(["impasse"]); const plain = v(s, 1).nodes[1]!.worth; s.minds[1]!.known[4] = true; expect(v(s, 1).nodes[1]!.worth).toBe(plain + 1); s.minds[1]!.done[1] = 9; const miss = step(e, s, [mv(1, { vers: 1 }, 0)]); expect(kinds(miss.events)).toEqual(["impasse"]); expect(miss.state.minds[1]).toEqual(s.minds[1]); expect(step(e, s, [mv(1, { vers: 1 })]).state.minds[1]!.points).toBe(plain + 1 + s.r.first);
  });
  it("enseigner pousse les recherches réussies, jamais les ratées ; l'arbre voilé cache ce qui est hors de portée", () => {
    const s = start<RevolutionState>(e, 3); s.minds[0]!.known[0] = true; const alone = step(e, s, [mv(1, { vers: 8 }, 0.7)]).state.minds[1]!.done[8]!; const r = step(e, s, [mv(0, { enseigner: true }), mv(1, { vers: 4 }, 0), mv(2, null, 0)]); expect(r.state.minds[1]!.done[4]).toBe(0); expect(step(e, s, [mv(0, { enseigner: true }), mv(1, { vers: 8 }, 0.7)]).state.minds[1]!.done[8]).toBeCloseTo(alone + 0.25); expect(r.state.minds[2]!.done[4]).toBe(0); expect(r.state.minds[0]!.points).toBe(2);
    const h = start<RevolutionState>(e, 2, { variant: "arbre-voile" }); expect(v(h).nodes[0]!.topic).not.toBe(""); expect(v(h).nodes[3]!.topic).toBe(""); expect(v(h, null).nodes[3]!.topic).not.toBe("");
  });
  it("le plus de points gagne ; personne si personne n'a rien trouvé", () => {
    const s = start<RevolutionState>(e, 2); s.round = s.rounds; s.minds[0]!.points = 9; const o = step(e, s, []).outcome!; expect(o.results.map((r) => r.won)).toEqual([true, false]); expect(o.reason).toBe("arbre-grandi");
    s.minds[0]!.points = 0; const z = step(e, s, []).outcome!; expect(z.won).toBe(false); expect(z.reason).toBe("arbre-nu");
  });
});

describe("La Grande Invention", () => {
  const e = E("la-grande-invention"), v = (s: unknown) => e.view(s, 0) as GrandeInventionView;
  it("chacun sa pièce, partagée dans une grande classe ; aider la sienne, c'est la façonner", () => {
    const s = start<GrandeInventionState>(e, 14); expect(s.pieces).toHaveLength(6); expect(s.pieces.flatMap((p) => p.members).sort((a, b) => a - b)).toEqual(Array.from({ length: 14 }, (_, i) => i)); expect(e.check(s, 0, { aider: 0 })).toEqual({ facon: true }); expect(() => e.check(s, 0, { aider: 6 })).toThrow();
    expect(e.demand(s, 0, { aider: 3 })!.topic).toBe(s.pieces[3]!.topic.id); expect(e.demand(s, 0, { precision: true })!.difficulty).toBe(3);
  });
  it("la précision rapporte plus, et une erreur ne touche pas la pièce", () => {
    const s = start<GrandeInventionState>(e, 2); s.pieces[0]!.quality = s.pieces[1]!.quality = 2; const r = step(e, s, [mv(0, { precision: true }), mv(1, { precision: true }, 0)]); expect(r.state.pieces[0]!.quality).toBe(4); expect(r.state.pieces[1]!.quality).toBe(2); expect(kinds(r.events)).toEqual(["precision", "loupe"]);
    expect(step(e, s, [mv(0, { facon: true }, 0)]).state.pieces[0]!.quality).toBe(2);
  });
  it("la troisième manche met en marche : la plus faible décide", () => {
    const s = start<GrandeInventionState>(e, 3); s.round = 3; s.pieces.forEach((p, i) => { p.quality = i ? 9 : 0.5; }); expect(v(s).wait).toBe(0); expect(v(s).weak).toBe(0); expect(kinds(step(e, s, []).events)).toEqual(["marche", "casse"]);
    s.pieces[0]!.quality = 9; const r = step(e, s, []); expect(kinds(r.events)).toEqual(["marche", "tient"]); expect(r.state.pieces[0]!.quality).toBeGreaterThan(9); expect(r.state.passed).toBe(1);
  });
  it("la dernière mise en marche gagne ou perd pour tous", () => {
    const s = start<GrandeInventionState>(e, 3); s.round = s.rounds; s.pieces.forEach((p) => { p.quality = 9; }); const o = step(e, s, []).outcome!; expect(o.reason).toBe("machine-en-marche"); expect(o.results.every((r) => r.won)).toBe(true);
    s.pieces[2]!.quality = 1; const z = step(e, s, []).outcome!; expect(z.reason).toBe("piece-cassee"); expect(z.won).toBe(false);
  });
});

describe("La Chaîne de production", () => {
  const e = E("la-chaine-de-production"), v = (s: unknown) => e.view(s, 0) as ChaineView;
  it("un poste ne prend que ce que le précédent a laissé, et pas plus que la place derrière lui", () => {
    const s = start<ChaineState>(e, 4); s.stock = [0, 1, 6, 6]; expect(() => e.check(s, 0, { poste: 1 })).toThrow("reserve-vide"); expect(() => e.check(s, 0, { poste: 2 })).toThrow("reserve-pleine"); expect(e.check(s, 0, { poste: 4 })).toEqual({ poste: 4 });
    s.stock = [2, 0, 2, 2]; const r = step(e, s, [mv(0, { poste: 4 }), mv(1, { poste: 0 })]); expect(r.state.made).toBe(2); expect(r.state.stock).toEqual([4, 0, 2, 0]);
  });
  it("une erreur n'abîme rien ; à force de tourner la machine grippe, un réglage la remet en route, un second l'accélère", () => {
    let s = start<ChaineState>(e, 4); const full = v(s).stations[1]!.rate; s = step(e, s, [mv(0, { poste: 1 }, 0)]).state; expect(s.stations[1]).toMatchObject({ state: 0, wear: 0 }); const left = v(s).stations[1]!.left; for (let k = 0; k < left; k++) { expect(s.stations[1]!.state).toBe(0); s.stock = [3, 0, 3, 3]; s = step(e, s, [mv(0, { poste: 1 })]).state; } expect(s.stations[1]!.state).toBe(-1); expect(v(s).stations[1]!.rate).toBe(full / 2);
    s = step(e, s, [mv(0, { regler: 1 })]).state; expect(s.stations[1]!.state).toBe(0); s = step(e, s, [mv(0, { regler: 1 })]).state; expect(v(s).stations[1]!.rate).toBe(full * 1.5); expect(() => e.check(s, 0, { regler: 1 })).toThrow("deja-reglee");
  });
  it("la commande livrée gagne tout de suite ; en retard, c'est perdu ; pressée, elle grossit", () => {
    const s = start<ChaineState>(e, 4); s.made = s.goal - 1; expect(step(e, s, [mv(0, { poste: 4 })]).outcome!.reason).toBe("commande-livree"); s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "commande-en-retard" });
    const p = start<ChaineState>(e, 4, { variant: "commande-pressee" }); p.round = v(p).deadline!; const goal = p.goal, r = step(e, p, []); expect(kinds(r.events)).toContain("retard"); expect(r.state.goal).toBeGreaterThan(goal); p.made = goal / 2; expect(kinds(step(e, p, []).events)).toContain("acompte");
  });
});

describe("Le Commerce des civilisations", () => {
  const e = E("le-commerce-des-civilisations"), v = (s: unknown) => e.view(s, 0) as CommerceView, two = () => { const s = start<CommerceState>(e, 2); s.traders[0]!.good = 0; s.traders[1]!.good = 1; s.traders[0]!.stock = [5, 0, 0, 0, 0]; s.traders[1]!.stock = [0, 5, 0, 0, 0]; return s; };
  it("deux offres qui se répondent s'échangent, et chacun y gagne un point", () => {
    const s = two(), r = step(e, s, [mv(0, { donne: 0, veut: 1 }), mv(1, { donne: 1, veut: 0 })]); expect(r.events).toEqual([{ k: "echange", s: 0, o: 1, t: 0, n: 1 }]); expect(r.state.traders.map((t) => t.stock.slice(0, 2))).toEqual([[2, 3], [3, 2]]); expect(r.state.traders.map((t) => t.points)).toEqual([1, 1]);
  });
  it("sans partenaire, ou s'il se trompe, le comptoir sert à perte ; en mer agitée, encore plus cher", () => {
    const s = two(); let r = step(e, s, [mv(0, { donne: 0, veut: 2 })]); expect(r.state.traders[0]!.stock).toEqual([3, 0, 1, 0, 0]); r = step(e, s, [mv(0, { donne: 0, veut: 1 }), mv(1, { donne: 1, veut: 0 }, 0)]); expect(r.state.traders[0]!.stock).toEqual([3, 1, 0, 0, 0]); expect(r.state.traders[1]!.stock).toEqual([0, 5, 0, 0, 0]);
    s.variant = "mer-agitee"; expect(step(e, s, [mv(0, { donne: 0, veut: 2 })]).state.traders[0]!.stock).toEqual([2, 0, 1, 0, 0]);
  });
  it("on ne donne que ce qu'on a ; on ne bâtit qu'avec des biens différents", () => {
    const s = two(); expect(() => e.check(s, 0, { donne: 1, veut: 0 })).toThrow("troc-impossible"); expect(() => e.check(s, 0, { donne: 0, veut: 0 })).toThrow("troc-impossible"); expect(() => e.check(s, 0, { batir: true })).toThrow("manque-biens");
    s.traders[0]!.stock = [5, 1, 1, 0, 0]; expect(v(s).ready).toBe(true); const r = step(e, s, [mv(0, { batir: true })]); expect(r.state.traders[0]).toMatchObject({ stage: 1, points: 5, stock: [4, 0, 0, 0, 0] });
  });
  it("une merveille finie arrête la partie ; le plus de points gagne", () => {
    const s = two(); s.traders[0]!.stage = 3; s.traders[0]!.stock = [2, 2, 2, 2, 2]; const o = step(e, s, [mv(0, { batir: true })]).outcome!; expect(o.reason).toBe("merveille-finie"); expect(o.results.map((x) => x.won)).toEqual([true, false]);
    const z = two(); z.round = z.rounds; expect(step(e, z, []).outcome).toMatchObject({ won: false, reason: "ports-vides" });
  });
});

describe("Le Conseil scientifique", () => {
  const e = E("le-conseil-scientifique"), v = (s: unknown, i = 0) => e.view(s, i) as ConseilView, debate = () => { const s = start<ConseilState>(e, 3); return step(e, s, [0, 1, 2].map((i) => mv(i, { besoin: i, moyen: 2 }))).state; };
  it("on propose sans question, l'idée la plus partagée de l'atelier l'emporte", () => {
    const s = start<ConseilState>(e, 18); expect(v(s).phase).toBe("projet"); expect(e.demand(s, 0, { besoin: 1, moyen: 1 })).toBeNull(); const team = s.projects[0]!.members; expect(team).toHaveLength(3);
    const r = step(e, s, [mv(team[0]!, { besoin: 1, moyen: 1 }), mv(team[1]!, { besoin: 4, moyen: 3 }), mv(team[2]!, { besoin: 4, moyen: 3 })]); expect(r.state.projects[0]).toMatchObject({ need: 4, way: 3 }); expect(v(r.state).phase).toBe("debat");
  });
  it("un doute compte moitié, et une réponse juste rend le pilier plus fort", () => {
    const s = debate(); s.projects[0]!.pillars = [3, 3, 3, 3, 3]; const before = v(s).projects[0]!.solid; let r = step(e, s, [mv(1, { objection: 0, pilier: 2 })]); expect(r.state.projects[0]!.doubt[2]).toBe(true); expect(v(r.state).projects[0]!.solid).toBeLessThan(before); expect(() => e.check(r.state, 0, { argument: 2 })).toThrow("pilier-en-doute");
    r = step(e, r.state, [mv(0, { repondre: 2 })]); expect(r.state.projects[0]!.doubt[2]).toBe(false); expect(r.state.projects[0]!.pillars[2]).toBeGreaterThan(3); expect(v(r.state).projects[0]!.solid).toBeGreaterThan(before);
  });
  it("on ne doute pas de soi, ni du vide ; on ne vote pas pour soi", () => {
    const s = debate(); s.projects[1]!.pillars = [0, 2, 0, 0, 0]; expect(() => e.check(s, 0, { objection: 0, pilier: 0 })).toThrow("doute-impossible"); expect(() => e.check(s, 0, { objection: 1, pilier: 0 })).toThrow("doute-impossible"); expect(e.check(s, 0, { objection: 1, pilier: 1 })).toBeTruthy(); expect(() => e.check(s, 0, { repondre: 0 })).toThrow("aucun-doute");
    s.round = s.rounds; expect(() => e.check(s, 0, { vote: 0 })).toThrow("vote-pour-soi"); expect(e.demand(s, 0, { vote: 1 })).toBeNull();
  });
  it("le plus solide est retenu, votes compris ; trop fragile, personne ne gagne", () => {
    const s = debate(); s.round = s.rounds; s.projects[0]!.pillars = [4, 4, 4, 4, 4]; s.projects[1]!.pillars = [4, 4, 4, 4, 3]; const o = step(e, s, [mv(0, { vote: 1 }), mv(1, { vote: 2 }), mv(2, { vote: 1 })]).outcome!; expect(o.reason).toBe("projet-retenu"); expect(o.results.map((x) => x.won)).toEqual([false, true, false]);
    for (const p of s.projects) p.pillars = [1, 0, 0, 0, 0]; expect(step(e, s, [mv(0, { vote: 1 })]).outcome).toMatchObject({ won: false, reason: "projets-fragiles" });
  });
  it("un atelier ne voit pas ce que préparent les autres", () => { const s = start<ConseilState>(e, 12); expect(e.shares!(s, 0, 6)).toBe(true); expect(e.shares!(s, 0, 1)).toBe(false); });
});

describe("La Catastrophe", () => {
  const e = E("la-catastrophe"), v = (s: unknown) => e.view(s, 0) as CatastropheView;
  it("la palissade encaisse avant le mur", () => {
    const s = start<CatastropheState>(e, 4); s.now = [1, 0, 0, 0, 0, 0, 0, 1]; const r = step(e, s, [mv(0, { proteger: 0 })]); expect(r.state.town[0]!.hp).toBe(3); expect(r.state.town[7]!.hp).toBe(2); expect(kinds(r.events)).toEqual(["protege", "frappe", "tient", "fend"]);
  });
  it("un bâtiment vidé coûte moitié moins, et on ne travaille plus sur une ruine", () => {
    const s = start<CatastropheState>(e, 4); s.now = [0, 0, 0, 0, 0, 0, 9, 9]; const r = step(e, s, [mv(0, { evacuer: 7 })]); expect(r.state.lost).toBe(2 + 2); expect(() => e.check(r.state, 0, { proteger: 7 })).toThrow("batiment-tombe"); expect(() => e.check(r.state, 0, { reparer: 0 })).toThrow("deja-intact");
  });
  it("chaque catastrophe avance à sa façon", () => {
    const wind = v(start(e, 4)); expect(new Set(wind.town.flatMap((b, i) => (b.now ? [i % 4] : []))).size).toBe(1); expect(wind.town.filter((b) => b.now)).toHaveLength(2);
    const water = v(start(e, 4, { variant: "inondation" })); expect(water.town.map((b) => b.now > 0)).toEqual([false, false, false, false, true, true, true, true]);
    const quake = v(start(e, 4, { variant: "seisme" })); expect(quake.town.filter((b) => b.now)).toHaveLength(3);
    const f = start<CatastropheState>(e, 4, { variant: "incendie" }), at = f.now.findIndex((x) => x > 0), on = step(e, f, []), off = step(e, f, [mv(0, { proteger: at }), mv(1, { proteger: at }), mv(2, { proteger: at })]); expect(on.state.now.filter((x) => x > 0).length).toBeGreaterThan(1); expect(off.state.now[at]).toBe(0); expect(v(f).town.every((b) => b.next === null)).toBe(true);
  });
  it("la ville tombe quand elle a trop perdu, et gagne si elle tient jusqu'au bout", () => {
    const s = start<CatastropheState>(e, 4); s.lost = v(s).limit - 1; s.now = [9, 0, 0, 0, 0, 0, 0, 0]; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "ville-tombee" }); s.now = s.now.map(() => 0); s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: true, reason: "ville-debout" });
  });
});

describe("L'Industrialisation", () => {
  const e = E("l-industrialisation"), v = (s: unknown) => e.view(s, 0) as IndustrieView;
  it("à plein régime : deux fois plus de biens, trois fois plus de dégâts ; le filtre les réduit", () => {
    const s = start<IndustrieState>(e, 4), a = v(s); expect(a.hard).toBe(a.soft * 2); expect(a.cost.hard[0]).toBe(a.cost.soft[0] * 3); const r = step(e, s, [mv(0, { filtrer: true })]); expect(v(r.state).cost.soft[0]).toBeLessThan(a.cost.soft[0]);
    s.shops[0]!.filter = 3; expect(() => e.check(s, 0, { filtrer: true })).toThrow("filtre-au-mieux"); expect(() => e.check(s, 0, { produire: "trop" })).toThrow();
  });
  it("la nature repousse d'autant mieux qu'il en reste, et replanter aide", () => {
    const s = start<IndustrieState>(e, 4); s.forest = 50; const mid = step(e, s, []).state.forest - 50; s.forest = 8; const low = step(e, s, []).state.forest - 8; expect(mid).toBeGreaterThan(low); expect(step(e, s, [mv(0, { replanter: true })]).state.forest).toBeGreaterThan(8 + low);
  });
  it("forêt ou rivière épuisée : tout le monde perd, même le plus riche", () => {
    const s = start<IndustrieState>(e, 4); s.river = 5; s.shops[0]!.goods = 500; const r = step(e, s, [mv(0, { produire: "fort" })]); expect(kinds(r.events)).toContain("epuise"); expect(r.outcome).toMatchObject({ won: false, reason: "riviere-morte" }); expect(r.outcome!.results.every((x) => !x.won)).toBe(true);
  });
  it("la vallée a ses biens à la fin : tout le monde gagne ; sinon, il en manque", () => {
    const s = start<IndustrieState>(e, 4); s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "vallee-manque" }); s.shops[0]!.goods = v(s).quota; const o = step(e, s, []).outcome!; expect(o.reason).toBe("vallee-prospere"); expect(o.results.every((x) => x.won)).toBe(true);
  });
});

describe("Le Marché des inventions", () => {
  const e = E("le-marche-des-inventions"), v = (s: unknown, i = 0) => e.view(s, i) as MarcheView;
  it("étudier donne un plan, et le premier en devient l'auteur", () => {
    let s = start<MarcheState>(e, 2); expect(() => e.check(s, 0, { fabriquer: 1 })).toThrow("sans-plan"); expect(() => e.check(s, 0, { acheter: 1 })).toThrow("plan-inconnu"); s = step(e, s, [mv(0, { etudier: 1 })]).state; const r = step(e, s, [mv(0, { etudier: 1 })]); expect(r.events).toContainEqual({ k: "auteur", s: 0, t: 1, n: 4 }); expect(v(r.state).mine!.plan[1]).toBe(true); expect(() => e.check(r.state, 0, { etudier: 1 })).toThrow("plan-deja-la");
  });
  it("fabriquer rapporte le cours, et l'auteur touche sa part ; l'affluence fait baisser le cours", () => {
    const s = start<MarcheState>(e, 2); s.author[0] = 1; s.makers[0]!.plan[0] = true; s.quote = [10, 10, 10, 10]; s.trend = [0, 0, 0, 0]; const [a, b] = s.makers.map((m) => m.tokens), r = step(e, s, [mv(0, { fabriquer: 0 })]); expect(r.state.makers[0]!.tokens).toBe(a! + 8); expect(r.state.makers[1]!.tokens).toBe(b! + 2); expect(r.state.quote[0]).toBeLessThan(10); expect(r.state.quote[1]).toBeGreaterThan(10);
  });
  it("acheter coûte des jetons, et il en faut assez", () => {
    const s = start<MarcheState>(e, 2); s.author[2] = 1; s.makers[0]!.tokens = 3; expect(() => e.check(s, 0, { acheter: 2 })).toThrow("pas-assez-de-jetons"); s.makers[0]!.tokens = 9; const r = step(e, s, [mv(0, { acheter: 2 })]); expect(r.state.makers[0]).toMatchObject({ tokens: 2 }); expect(r.state.makers[0]!.plan[2]).toBe(true);
  });
  it("le plus de jetons gagne ; la bourse de départ seule ne suffit pas", () => {
    const s = start<MarcheState>(e, 2); s.round = s.rounds; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "marche-desert" }); s.makers[1]!.right = 1; expect(step(e, s, []).outcome!.results.map((x) => x.won)).toEqual([false, true]);
  });
  it("étudier et fabriquer ne demandent pas la même leçon", () => { const s = start<MarcheState>(e, 1); s.makers[0]!.plan[2] = true; expect(e.demand(s, 0, { fabriquer: 2 })!.topic).toBe(s.topics[6]!.id); expect(e.demand(s, 0, { etudier: 1 })!.topic).toBe(s.topics[1]!.id); expect(v(s).fields[2]!.topic).toBe(s.topics[6]!.label); });
  it("personne ne voit le jeu des autres", () => { const s = start<MarcheState>(e, 2); expect(e.shares!(s, 0, 1)).toBe(false); s.makers[1]!.study[0] = 1; expect(JSON.stringify(v(s, 0))).not.toContain('"study":[1'); });
});

describe("La Civilisation ultime", () => {
  const e = E("la-civilisation-ultime"), v = (s: unknown) => e.view(s, 0) as CivilisationView, world = { work: [20, 0, 0, 0, 0, 150], games: 7 };
  it("part de la ville laissée par les autres : un quartier monté aide", () => {
    const bare = v(start(e, 4, { world: null })), s = start<CivilisationState>(e, 4, { world }), w = v(s); expect(w.quarters.map((q) => q.level)).toEqual([2, 0, 0, 0, 0, 5]); expect(w.city).toMatchObject({ games: 7, shared: true }); expect(w.gains[0]).toBeGreaterThan(bare.gains[0]!); expect(w.cost).toBeLessThan(bare.cost); expect(() => e.check(s, 0, { batir: 5 })).toThrow("quartier-fini");
    expect(v(start(e, 4)).city.shared).toBe(false); expect(v(start(e, 4, { world: { n: "importe quoi" } })).quarters.every((q) => q.level === 0)).toBe(true);
  });
  it("seul le travail des élèves reste dans la ville, et les parties s'ajoutent dans n'importe quel ordre", () => {
    const s = start<CivilisationState>(e, 4, { world, bots: [1, 2, 3] }), r = step(e, s, [mv(0, { batir: 1 }), mv(1, { batir: 2 })]).state, gift = e.shared!.gift(r) as { work: number[]; games: number }; expect(r.built[2]).toBeGreaterThan(0); expect(gift.work[2]).toBe(0); expect(gift.work[1]).toBe(r.built[1]); expect(gift.games).toBe(1);
    const other = { work: [1, 1, 1, 1, 1, 1], games: 1 }, add = e.shared!.add; expect(add(add(world, gift), other)).toEqual(add(add(world, other), gift)); expect(add(null, gift)).toEqual(gift);
  });
  it("la ville mange ; sans vivres, le moral baisse, et à zéro la journée s'arrête", () => {
    const s = start<CivilisationState>(e, 4, { world: null }); s.stock[0] = 0; const r = step(e, s, []); expect(kinds(r.events)).toContain("faim"); expect(r.state.spirit).toBeLessThan(s.spirit); s.spirit = 1; expect(step(e, s, []).outcome).toMatchObject({ won: false, reason: "cite-decouragee" });
  });
  it("les bâtisseurs partagent la réserve ; l'événement annoncé arrive à la troisième manche", () => {
    const s = start<CivilisationState>(e, 4, { world: null }), all = [0, 1, 2, 3].map((i) => mv(i, { batir: 0 })); s.stock = [9, 1.3, 9]; const r = step(e, s, all); expect(r.state.stock[1]).toBe(0); expect(kinds(r.events)).toContain("manque"); expect(r.state.built[0]).toBeCloseTo(1.6, 1); s.stock[1] = 0; expect(() => e.check(s, 0, { batir: 0 })).toThrow("manque-materiaux");
    s.round = 3; const told = v(s).event; expect(told.wait).toBe(0); expect(step(e, s, []).events.find((x) => x.k === "evenement")!.x).toBe(told.kind);
  });
  it("le chantier fini gagne ; le temps écoulé perd, mais le travail reste", () => {
    const s = start<CivilisationState>(e, 4, { world: null }); s.built[0] = s.goal - 1; expect(step(e, s, [mv(0, { batir: 0 })]).outcome!.reason).toBe("journee-reussie"); s.round = s.rounds; s.built[0] = 3; s.gift[0] = 3; const r = step(e, s, []); expect(r.outcome!.reason).toBe("chantier-inacheve"); expect((e.shared!.gift(r.state) as { work: number[] }).work[0]).toBe(3);
  });
  it("une saison dure quatre semaines ; un étage demande de plus en plus de travail", () => {
    expect([8, 9, 11, 12].map((w) => saisonDe(w))).toEqual([{ season: 2, left: 4 }, { season: 2, left: 3 }, { season: 2, left: 1 }, { season: 3, left: 4 }]); expect(chantierDe(5)).toEqual({ level: 0, from: 0, to: 6 }); expect(chantierDe(18)).toEqual({ level: 2, from: 18, to: 42 }); expect(chantierDe(999)).toEqual({ level: 5, from: 150, to: null }); expect(chantierDe(11, 2).level).toBe(0);
  });
});
