/**
 * Défi du Génie (combat, ensemble). Obsidienne ne pose qu'une question. Elle est très dure.
 *
 * Un seul sujet pour toute la partie. Le masque a cinq faces, une par façon de répondre : ranger,
 * ordonner, régler, calculer, construire. Réussir sur une face la fissure, deux fois au plus. Quand
 * on se sent prêt, on affronte LA question : la même pour tout le monde, au plus haut niveau, deux
 * essais chacun. Plus il y a de fissures, plus le coup porte. Un essai manqué referme une fissure.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, SHAPES, asIndex, clone, field, hit, levelOf, sum, type AnswerShape, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { rankBy, stars } from "./commun";

export const GenieRules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(7), maskHeart: z.int().min(20).max(400).default(100), perAgent: z.int().min(0).max(200).default(48), hitBase: z.int().min(0).max(60).default(10), perCrack: z.int().min(1).max(30).default(8), attempts: z.int().min(1).max(5).default(2), depth: z.int().min(1).max(4).default(2), chipped: z.int().min(0).max(20).default(3) });
type R = z.infer<typeof GenieRules>;
type Player = { tries: number; cracks: number; dealt: number; right: number };
export type GenieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topic: Topic; faces: { shape: AnswerShape; open: boolean; crack: number }[]; hp: number; max: number; players: Player[] };
export type GenieChoice = { face: number } | { question: true };
export type GenieView = { round: number; rounds: number; topic: string; subject: string; faces: { shape: AnswerShape; open: boolean; crack: number }[]; depth: number; hp: number; max: number; /** Ce que ferait un coup juste maintenant. */ blow: number; tries: number | null; attempts: number; players: { tries: number; cracks: number; dealt: number }[] };
const cracks = (s: GenieState) => sum(s.faces.map((f) => f.crack));
const blow = (s: GenieState) => s.r.hitBase + s.r.perCrack * cracks(s);

export const genie: Engine<GenieState, GenieChoice, GenieView, R> = {
  rules: GenieRules, variants: ["classique", "masque-vivant"], seats: { min: 1, max: 40, fill: 3 }, teams: 0, shapes: true,
  setup(o) {
    // le sujet qui offre le plus de façons de répondre fait le meilleur masque
    const r = new Rng(o.seed), most = Math.max(...o.topics.map((t) => t.shapes.length)), rich = o.topics.filter((t) => t.shapes.length >= Math.min(3, most)), topic = r.pick(rich), n = o.seats.length, hp = o.rules.maskHeart + o.rules.perAgent * (n - 1);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topic, faces: SHAPES.map((shape) => ({ shape, open: topic.shapes.includes(shape), crack: 0 })), hp, max: hp, players: o.seats.map(() => ({ tries: o.rules.attempts, cracks: 0, dealt: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "question") === true) { if (s.players[i]!.tries <= 0) throw new RuleError("plus-d-essai"); return { question: true }; }
    const k = asIndex(field(raw, "face"), s.faces.length); if (!s.faces[k]!.open) throw new RuleError("face-lisse"); return { face: k };
  },
  demand: (s, _i, c) => ("question" in c ? { topic: s.topic.id, difficulty: 3, same: "la-question" } : { topic: s.topic.id, shape: s.faces[c.face]!.shape, difficulty: levelOf(s.base + s.faces[c.face]!.crack - 1 + (s.base === 1 ? 1 : 0)) }),
  bot(s, i, r) {
    const p = s.players[i]!, left = s.rounds - s.round + 1, full = s.faces.filter((f) => f.open).length * s.r.depth, ready = cracks(s) >= Math.min(full, 6) || left <= p.tries + 1; if (p.tries > 0 && (ready ? r.next() < 0.8 : left <= p.tries)) return { question: true };
    const open = s.faces.flatMap((f, k) => (f.open ? [k] : [])), soft = open.filter((k) => s.faces[k]!.crack < s.r.depth); return { face: r.pick(soft.length ? soft : open) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], power = blow(prev);
    for (const m of moves) {
      const p = s.players[m.seat]!, c = m.choice; if (!c) continue; const ok = hit(m); if (ok) p.right++;
      if ("face" in c) {
        const f = s.faces[c.face]!; if (!ok) { ev.push({ k: "glisse", s: m.seat, t: c.face }); continue; }
        if (f.crack < s.r.depth) { f.crack++; p.cracks++; ev.push({ k: "fissure", s: m.seat, t: c.face, n: f.crack }); } else { const n = Math.min(s.hp, s.r.chipped); s.hp -= n; p.dealt += n; ev.push({ k: "ecaille", s: m.seat, t: c.face, n }); }
      } else {
        p.tries--; if (ok) { const n = Math.min(s.hp, power); s.hp -= n; p.dealt += n; ev.push({ k: "perce", s: m.seat, n: power, t: s.hp }); }
        else { const open = s.faces.flatMap((f, k) => (f.crack > 0 ? [k] : [])); if (open.length) { const k = open.sort((a, b) => s.faces[b]!.crack - s.faces[a]!.crack)[0]!; s.faces[k]!.crack--; ev.push({ k: "referme", s: m.seat, t: k }); } else ev.push({ k: "silence", s: m.seat }); }
      }
    }
    if (s.hp <= 0) { ev.push({ k: "brisee" }); return { state: s, events: ev, outcome: end(s) }; }
    // vivant : tous les trois tours, le masque se répare d'une fissure
    if (s.variant === "masque-vivant" && s.round % 3 === 0) { const open = s.faces.flatMap((f, k) => (f.crack > 0 ? [k] : [])); if (open.length) { const k = r.pick(open); s.faces[k]!.crack--; ev.push({ k: "cicatrise", t: k }); } }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, topic: s.topic.label, subject: s.topic.subject, faces: s.faces.map((f) => ({ ...f })), depth: s.r.depth, hp: s.hp, max: s.max, blow: blow(s), tries: seat === null ? null : s.players[seat]!.tries, attempts: s.r.attempts, players: s.players.map((p) => ({ tries: p.tries, cracks: p.cracks, dealt: p.dealt })) }),
};

function end(s: GenieState): Outcome {
  const down = s.hp <= 0, won = (p: Player) => down && p.right > 0, ranks = rankBy(s.players.map((p) => [p.dealt + p.cracks * 6, p.right])), top = Math.max(...s.players.map((p) => p.dealt));
  return { won: down, reason: down ? "masque-brise" : "masque-intact", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.dealt + p.cracks * 6, stars: stars(won(p), p.dealt === top && top > 0, s.round < s.rounds) })) };
}
