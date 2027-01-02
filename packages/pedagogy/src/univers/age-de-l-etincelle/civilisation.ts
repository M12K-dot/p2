/**
 * La Civilisation ultime (construction, coopératif, monde partagé). Une ville par niveau et par saison.
 *
 * Tous les élèves d'un même niveau bâtissent la même ville. Une partie est une journée de chantier :
 * on récolte vivres, pierre et idées, on bâtit un des six quartiers, on soigne le moral, et l'on
 * se prépare à l'événement annoncé. La ville mange à chaque manche. La journée est gagnée si l'équipe
 * bâtit assez avant la fin. Gagnée ou perdue, ce que les élèves ont bâti reste dans la ville,
 * et les quartiers montés aident toutes les parties suivantes. Une saison dure quatre semaines,
 * puis une nouvelle ville commence. Rien ne se dégrade quand personne ne joue.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { CITE_MAX, QUARTIERS, chantierDe, etage, saisonDe, type Cite } from "./etages";
import { bilan, equipe, flag, place, r2, share, type Place } from "./commun";

export const CivilisationRules = z.object({
  rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(5).max(12).default(8), works: z.number().min(2).max(60).default(13), shortWorks: z.number().min(2).max(40).default(9),
  gather: z.number().min(0.5).max(8).default(2.4), masonry: z.number().min(0.3).max(6).default(1.6), meal: z.number().min(0.2).max(10).default(2.2), spirit: z.int().min(3).max(20).default(8), care: z.number().min(0.2).max(5).default(1.6), eventForce: z.number().min(0).max(10).default(3.5), pace: z.number().min(0.1).max(10).default(1),
});
type R = z.infer<typeof CivilisationRules>;
export const EVENEMENTS = ["disette", "orage", "fievre", "marchands", "fete"] as const;
export const citeVide = (): Cite => ({ work: [0, 0, 0, 0, 0, 0], games: 0 });
const Garde = z.object({ work: z.array(z.number().min(0)).length(QUARTIERS), games: z.int().min(0) });
export const lireCite = (raw: unknown): Cite => { const p = Garde.safeParse(raw); return p.success ? p.data : citeVide(); };
export type CivilisationState = {
  r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; seed: number; city: Cite; season: number; left: number; shared: boolean;
  stock: number[]; spirit: number; goal: number; built: number[]; /** Part bâtie par les élèves : elle seule reste dans la ville. */ gift: number[]; human: boolean[]; /** Effectif pour le partage. */ crew: number; agents: { given: number; right: number }[];
};
export type CivilisationChoice = { recolter: number } | { batir: number } | { soigner: true };
export type CivilisationView = {
  round: number; rounds: number; quarters: (Place & { level: number; work: number; from: number; to: number | null; built: number })[]; stock: number[]; gains: number[]; cost: number; masonry: number; meal: number; spirit: number; spiritMax: number; goal: number; done: number; care: number;
  event: { kind: string; wait: number; force: number }; city: { season: number; left: number; games: number; shared: boolean }; gift: number; mine: number | null; agents: { given: number }[];
};
const total = (s: CivilisationState, q: number) => s.city.work[q]! + s.built[q]!;
const lv = (s: CivilisationState, q: number) => etage(total(s, q), s.r.pace);
const gain = (s: CivilisationState, k: number) => r2((s.r.gather + lv(s, k) * 0.35) * share(s.crew));
/** Une grande ville mange plus, mais ses maisons sont mieux tenues. */
const meal = (s: CivilisationState) => r2(Math.max(0.5, (s.r.meal + sum([0, 1, 2, 4, 5].map((q) => lv(s, q))) * 0.07 - lv(s, 3) * 0.15) * (s.variant === "hiver-long" ? 1.35 : 1)));
const cost = (s: CivilisationState) => r2(Math.max(0.4, 1.3 - lv(s, 5) * 0.1) * share(s.crew));
const eventAt = (s: { seed: number }, n: number) => EVENEMENTS[new Rng(s.seed * 13 + n * 769).int(0, EVENEMENTS.length - 1)]!;
/** Le quartier qui protège de l'événement en réduit la force. */
const force = (s: CivilisationState, kind: string) => { const q = kind === "disette" ? 0 : kind === "orage" ? 1 : kind === "fievre" ? 4 : null; return r2(Math.max(0.5, s.r.eventForce * (q === null ? 0.8 : 1 - lv(s, q) * 0.15))); };

export const civilisation: Engine<CivilisationState, CivilisationChoice, CivilisationView, R> = {
  rules: CivilisationRules, variants: ["classique", "hiver-long"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  shared: {
    season: (week) => saisonDe(week).season,
    gift: (s) => ({ work: s.gift, games: 1 } satisfies Cite),
    add: (world, gift) => { const a = lireCite(world), b = lireCite(gift); return { work: a.work.map((x, i) => r2(x + b.work[i]!)), games: a.games + b.games } satisfies Cite; },
  },
  setup(o) {
    // une ville déjà haute aide ses bâtisseurs : on lui demande un peu plus
    const r = new Rng(o.seed), { season, left } = saisonDe(o.week), city = lireCite(o.world), grown = 1 + sum(city.work.map((x) => etage(x, o.rules.pace))) * 0.016;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, QUARTIERS, r), seed: r.int(1, 1e6), city, season, left, shared: o.world !== undefined, stock: [6, 3, 3], spirit: o.rules.spirit, goal: r2((o.short ? o.rules.shortWorks : o.rules.works) * grown), built: [0, 0, 0, 0, 0, 0], gift: [0, 0, 0, 0, 0, 0], human: o.seats.map((x) => !x.bot), crew: equipe(o.seats), agents: o.seats.map(() => ({ given: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (flag(raw, "soigner")) { if (s.spirit >= s.r.spirit) throw new RuleError("moral-au-mieux"); return { soigner: true }; }
    if (field(raw, "recolter") !== undefined) return { recolter: asIndex(field(raw, "recolter"), 3) };
    const q = asIndex(field(raw, "batir"), QUARTIERS); if (Math.min(s.stock[1]!, s.stock[2]!) < cost(s) * 0.5) throw new RuleError("manque-materiaux"); if (lv(s, q) >= CITE_MAX) throw new RuleError("quartier-fini");
    return { batir: q };
  },
  demand: (s, _i, c) => ("soigner" in c ? { topic: s.topics[4]!.id, difficulty: levelOf(s.base - 1) } : "recolter" in c ? { topic: s.topics[c.recolter]!.id, difficulty: s.base } : { topic: s.topics[c.batir]!.id, difficulty: levelOf(s.base + 1) }),
  bot(s, _i, r) {
    const [food, stone, ideas] = s.stock as [number, number, number], eat = meal(s), soon = 3 - ((s.round - 1) % 3), kind = eventAt(s, Math.ceil(s.round / 3)), hunger = eat * 1.6 + (kind === "disette" && soon <= 2 ? s.r.eventForce * 0.6 : 0) - food, x = r.next();
    if (s.spirit < s.r.spirit * 0.4 && x < 0.55) return { soigner: true };
    if (hunger > 0 && x < 0.6) return { recolter: 0 };
    const able = Math.min(stone, ideas) >= cost(s) * 1.4, open = [0, 1, 2, 3, 4, 5].filter((q) => lv(s, q) < CITE_MAX);
    if (able && open.length && r.next() < 0.68) { const near = [...open].sort((a, b) => (chantierDe(total(s, a), s.r.pace).to ?? 1e9) - total(s, a) - ((chantierDe(total(s, b), s.r.pace).to ?? 1e9) - total(s, b))); return { batir: r.next() < 0.6 ? near[0]! : r.pick(open) }; }
    return { recolter: r.next() < 0.2 ? 0 : stone < ideas ? 1 : 2 };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], price = cost(prev), before = [0, 1, 2, 3, 4, 5].map((q) => lv(prev, q)), good = (m: (typeof moves)[number]) => { const ok = hit(m); if (ok) s.agents[m.seat]!.right++; return ok; };
    for (const m of moves) {
      const c = m.choice; if (!c || "batir" in c) continue; if (!good(m)) { ev.push({ k: "geste-rate", s: m.seat }); continue; }
      if ("recolter" in c) { const x = r2(gain(prev, c.recolter) * m.strength); s.stock[c.recolter] = r2(s.stock[c.recolter]! + x); s.agents[m.seat]!.given += 4; ev.push({ k: "recolte", s: m.seat, t: c.recolter, n: x }); }
      else { s.spirit = Math.min(s.r.spirit, r2(s.spirit + s.r.care * m.strength * share(s.crew))); s.agents[m.seat]!.given += 4; ev.push({ k: "soigne", s: m.seat }); }
    }
    // les bâtisseurs se partagent ce qui était en réserve au début de la manche
    const crew = moves.filter((m) => m.choice && "batir" in m.choice), able = crew.filter(good), want = able.length * price, part = want ? Math.min(1, prev.stock[1]! / want, prev.stock[2]! / want) : 0;
    for (const m of crew) {
      const q = (m.choice as { batir: number }).batir; if (!able.includes(m)) { ev.push({ k: "chantier-rate", s: m.seat, t: q }); continue; }
      const x = r2(s.r.masonry * m.strength * part * share(s.crew)); s.built[q] = r2(s.built[q]! + x); if (s.human[m.seat]) s.gift[q] = r2(s.gift[q]! + x); s.agents[m.seat]!.given += Math.max(1, Math.round(6 * part)); ev.push({ k: "batit", s: m.seat, t: q, n: x });
    }
    s.stock[1] = r2(Math.max(0, s.stock[1]! - want * part)); s.stock[2] = r2(Math.max(0, s.stock[2]! - want * part)); if (part < 0.95 && able.length) ev.push({ k: "manque" });
    for (let q = 0; q < QUARTIERS; q++) if (lv(s, q) > before[q]!) ev.push({ k: "etage", t: q, n: lv(s, q) });
    // le repas du soir
    const eat = meal(s), left = r2(s.stock[0]! - eat); s.stock[0] = Math.max(0, left); if (left < 0) { const pain = r2((2 * -left) / eat); s.spirit = r2(s.spirit - pain); ev.push({ k: "faim", n: pain }); } else ev.push({ k: "repas", n: eat });
    if (s.round % 3 === 0) {
      const kind = eventAt(s, s.round / 3), f = force(s, kind); ev.push({ k: "evenement", x: kind, n: f });
      if (kind === "disette") s.stock[0] = r2(Math.max(0, s.stock[0]! - f)); else if (kind === "orage") s.stock[1] = r2(Math.max(0, s.stock[1]! - f)); else if (kind === "fievre") s.spirit = r2(s.spirit - f * 0.7); else if (kind === "marchands") { s.stock[1] = r2(s.stock[1]! + f); s.stock[2] = r2(s.stock[2]! + f); } else s.spirit = Math.min(s.r.spirit, r2(s.spirit + f * 0.7));
    }
    const done = sum(s.built);
    if (s.spirit <= 0) { s.spirit = 0; return { state: s, events: ev, outcome: end(s, "cite-decouragee") }; }
    if (done >= s.goal - 0.01) return { state: s, events: ev, outcome: end(s, "journee-reussie") };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, "chantier-inacheve") };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const kind = eventAt(s, Math.ceil(s.round / 3));
    return {
      round: s.round, rounds: s.rounds, quarters: s.topics.map((t, q) => { const w = total(s, q), c = chantierDe(w, s.r.pace); return { ...place(t), level: c.level, work: r2(w), from: c.from, to: c.to, built: s.built[q]! }; }), stock: [...s.stock], gains: [0, 1, 2].map((k) => gain(s, k)), cost: cost(s), masonry: r2(s.r.masonry * share(s.crew)), meal: meal(s), spirit: s.spirit, spiritMax: s.r.spirit, goal: s.goal, done: r2(sum(s.built)), care: r2(s.r.care * share(s.crew)),
      event: { kind, wait: (3 - (s.round % 3)) % 3, force: force(s, kind) }, city: { season: s.season, left: s.left, games: s.city.games, shared: s.shared }, gift: r2(sum(s.gift)), mine: seat, agents: s.agents.map((a) => ({ given: a.given })),
    };
  },
};
function end(s: CivilisationState, reason: string) {
  const won = reason === "journee-reussie", done = sum(s.built);
  return bilan({ reason, scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 1) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => done >= s.goal * 0.7 && s.agents[i]!.right > 0 });
}
