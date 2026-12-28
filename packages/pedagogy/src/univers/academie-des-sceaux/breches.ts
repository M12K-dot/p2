/**
 * La Nuit des Brèches (événement, coopératif). Neuf quartiers, un chapitre par quartier, et des
 * brèches qui s'élargissent puis passent d'une rue à l'autre.
 *
 * On agit là où l'on est, ou dans un quartier voisin : se placer compte autant que répondre.
 * Recoudre fait reculer la brèche ; barrer les rues ne la soigne pas, mais l'empêche de passer. Un
 * quartier submergé est perdu pour la nuit. Il faut en tenir assez jusqu'à l'aube.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { DISTRICTS, near, neighbours, together } from "./souffle";

export const BrechesRules = z.object({
  rounds: z.int().min(6).max(18).default(11), shortRounds: z.int().min(5).max(12).default(8), /** Largeur à laquelle un quartier est submergé. */ drown: z.int().min(3).max(6).default(4), lost: z.int().min(2).max(7).default(4), shortLost: z.int().min(1).max(6).default(3), start: z.int().min(1).max(5).default(3),
  wave: z.int().min(2).max(6).default(3), /** Points de couture par largeur, par joueur. */ stitch: z.number().min(0.1).max(1.5).default(0.3), close: z.int().min(0).max(30).default(8),
});
type R = z.infer<typeof BrechesRules>;
type Place = { topic: Topic; wide: number; /** Points de couture déjà posés sur la largeur en cours. */ done: number; lost: boolean };
type Agent = { at: number; points: number; closed: number; right: number };
export type BrechesState = { r: R; /** Quartiers perdus qui font perdre la ville. */ limit: number; variant: string; base: Difficulty; round: number; rounds: number; places: Place[]; agents: Agent[] };
export type BrechesChoice = { at: number; how: "coudre" | "barrer" };
export type BrechesView = { round: number; rounds: number; drown: number; lostMax: number; lost: number; need: number; wave: number; places: { topic: string; subject: string; /** null : personne ne voit jusque-là. */ wide: number | null; done: number; lost: boolean; near: boolean }[]; agents: { at: number; points: number }[] };
const needOf = (s: BrechesState) => Math.max(1, Math.floor(s.agents.length * s.r.stitch * (1 + 0.4 * Math.max(0, 1 - 4 / s.agents.length))));
const lost = (s: BrechesState) => s.places.filter((p) => p.lost).length;
const reach = (s: BrechesState, i: number) => s.places.map((_, k) => k).filter((k) => near(s.agents[i]!.at, k) && !s.places[k]!.lost);

export const breches: Engine<BrechesState, BrechesChoice, BrechesView, R> = {
  rules: BrechesRules, variants: ["pleine-lune", "lune-noire"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, DISTRICTS.length, r), first = r.shuffle([0, 2, 5, 6, 7, 8, 1, 3]).slice(0, Math.min(o.rules.start, o.seats.length === 1 ? 1 : 9));
    return { r: o.rules, limit: o.short ? o.rules.shortLost : o.rules.lost, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, places: topics.map((topic, k) => ({ topic, wide: first.includes(k) ? 1 : 0, done: 0, lost: false })), agents: o.seats.map((_, i) => ({ at: [4, 1, 7, 3, 5][i % 5]!, points: 0, closed: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const at = asIndex(field(raw, "at"), s.places.length), how = field(raw, "how"); if (how !== "coudre" && how !== "barrer") throw new RuleError("invalide");
    if (s.places[at]!.lost) throw new RuleError("quartier-perdu"); // encerclé par des quartiers perdus : on peut repartir de n'importe où
    if (!near(s.agents[i]!.at, at) && reach(s, i).length) throw new RuleError("quartier-loin");
    return { at, how };
  },
  demand: (s, _i, c) => (c.how === "barrer" ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.places[c.at]!.topic.id, difficulty: levelOf(Math.max(s.base, s.places[c.at]!.wide - 1)) }),
  bot(s, i, r) {
    const can = reach(s, i); if (!can.length) { const any = s.places.findIndex((p) => !p.lost); return { at: any, how: "barrer" }; }
    const open = can.filter((k) => s.places[k]!.wide > 0).sort((a, b) => s.places[b]!.wide - s.places[a]!.wide);
    if (open.length) return r.next() < 0.82 ? { at: r.next() < 0.6 ? open[0]! : r.pick(open), how: "coudre" } : { at: open[0]!, how: "barrer" };
    // rien à recoudre ici : on se rapproche de la brèche la plus proche
    const toward = can.filter((k) => neighbours(k).some((x) => s.places[x]!.wide > 0 && !s.places[x]!.lost)); return { at: r.pick(toward.length ? toward : can), how: "barrer" };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], need = needOf(s), barred = new Set<number>(), worked = new Set<number>();
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!, p = s.places[c.at]!; a.at = c.at;
      if (!hit(m)) { ev.push({ k: "vacille", s: m.seat, t: c.at }); continue; }
      a.right++;
      if (c.how === "barrer") { barred.add(c.at); a.points += Math.round(4 * m.strength); ev.push({ k: "barre", s: m.seat, t: c.at }); continue; }
      if (!p.wide) { a.points += 2; ev.push({ k: "veille", s: m.seat, t: c.at }); continue; }
      worked.add(c.at); p.done++; a.points += Math.round((5 + p.wide) * m.strength); ev.push({ k: "coud", s: m.seat, t: c.at });
    }
    s.places.forEach((p, at) => {
      const was = p.wide; while (p.wide > 0 && p.done >= need) { p.done -= need; p.wide--; }
      if (was && !p.wide) { p.done = 0; for (const m of moves) if (m.choice?.at === at && m.choice.how === "coudre" && hit(m)) { const a = s.agents[m.seat]!; a.closed++; a.points += s.r.close; } ev.push({ k: "refermee", t: at }); } else if (p.wide < was) ev.push({ k: "recule", t: at, n: p.wide });
    });
    // ce que personne n'a cousu s'élargit ; à partir de deux, la brume cherche une rue libre
    const spread: number[] = [];
    s.places.forEach((p, at) => {
      if (!p.wide || p.lost || worked.has(at)) return;
      if (prev.places[at]!.wide > 0) p.wide++;
      if (p.wide >= s.r.drown) { p.lost = true; p.wide = s.r.drown; ev.push({ k: "submerge", t: at }); }
      if (p.wide >= 2 && !barred.has(at) && s.round % 2 === 0) { const to = neighbours(at).filter((k) => !s.places[k]!.wide && !s.places[k]!.lost && !barred.has(k) && !spread.includes(k)); if (to.length) spread.push(r.pick(to)); } else if (p.wide >= 2 && barred.has(at)) ev.push({ k: "contenue", t: at });
    });
    for (const k of spread) { s.places[k]!.wide = 1; ev.push({ k: "passe", t: k }); }
    if (s.round % s.r.wave === 0 && s.round < s.rounds - 1) for (let i = 0; i < clamp(Math.ceil(s.agents.length / 6), 1, 3); i++) { const free = s.places.map((_, k) => k).filter((k) => !s.places[k]!.wide && !s.places[k]!.lost && !barred.has(k)); if (free.length) { const k = r.pick(free); s.places[k]!.wide = 1; ev.push({ k: "ouvre", t: k }); } }
    const gone = lost(s), dead = gone >= s.limit, last = s.round >= s.rounds;
    if (dead || last) {
      ev.push({ k: dead ? "ville-prise" : "aube-tenue" }); const mean = s.agents.reduce((x, a) => x + a.points, 0) / s.agents.length;
      return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), !dead, dead ? "ville-noyee" : "nuit-tenue", (i) => Number(gone <= 1) + Number(s.agents[i]!.points >= mean * 0.8 && s.agents[i]!.right > 0)) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const dark = s.variant === "lune-noire", eyes = (k: number) => !dark || seat === null || s.agents.some((a) => near(a.at, k));
    return { round: s.round, rounds: s.rounds, drown: s.r.drown, lostMax: s.limit, lost: lost(s), need: needOf(s), wave: s.r.wave - (s.round % s.r.wave), places: s.places.map((p, k) => ({ topic: p.topic.label, subject: p.topic.subject, wide: eyes(k) ? p.wide : null, done: eyes(k) ? p.done : 0, lost: p.lost, near: seat === null || near(s.agents[seat]!.at, k) || !reach(s, seat).length })), agents: s.agents.map((a) => ({ at: a.at, points: a.points })) };
  },
};
