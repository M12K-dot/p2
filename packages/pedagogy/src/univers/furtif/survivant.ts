/**
 * Dernier Survivant (ligue, chacun pour soi). Une passerelle au-dessus d'un bassin d'encre.
 *
 * Trois taches au plus : chaque erreur en coûte une à celui qui se trompe, et à lui seul. À chaque
 * manche on choisit son pas. Prudent : question facile, peu de points. Franc : question normale.
 * Osé : question dure, mais elle donne une cape qui absorbe la prochaine erreur, ou lance une
 * boule d'encre qui trouble un rival, dont la question suivante sera plus dure. La passerelle
 * se resserre : le niveau monte. Un agent tombé ne quitte pas la partie : il souffle à un debout,
 * dont la question suivante est plus facile.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { starsOf } from "./equipe";

export const SurvivantRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), lives: z.int().min(1).max(5).default(3),
  /** Toutes les combien de manches la passerelle se resserre. */ squeeze: z.int().min(2).max(6).default(4),
  small: z.int().default(5), plain: z.int().default(10), bold: z.int().default(18), whisper: z.int().default(4),
});
type R = z.infer<typeof SurvivantRules>;
type Agent = { lives: number; coat: boolean; ink: boolean; helped: boolean; points: number; /** Manche de la chute. */ out: number | null; idle: number; right: number };
export type SurvivantState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; lives: number; topics: Topic[]; agents: Agent[] };
export type SurvivantChoice = { risk: 0 | 1 | 2; ink?: number } | { aid: number };
export type SurvivantView = {
  round: number; rounds: number; lives: number; /** Largeur de la passerelle, de 3 (entière) à 0. */ width: number; topic: string; subject: string;
  agents: { lives: number; coat: boolean; ink: boolean; helped: boolean; points: number; out: number | null }[]; left: number;
};
const heat = (s: SurvivantState) => Math.min(2, Math.floor((s.round - 1) / s.r.squeeze));
const up = (s: SurvivantState) => s.agents.map((_, i) => i).filter((i) => s.agents[i]!.out === null);
const POINTS = ["small", "plain", "bold"] as const;

export const survivant: Engine<SurvivantState, SurvivantChoice, SurvivantView, R> = {
  rules: SurvivantRules, variants: ["passerelle", "fil"], seats: { min: 2, max: 30, fill: 8 }, teams: 0,
  setup(o) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, lives = o.variant === "fil" ? 1 : o.rules.lives;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, lives, topics: drawTopics(o.topics, rounds, new Rng(o.seed)), agents: o.seats.map(() => ({ lives, coat: false, ink: false, helped: false, points: 0, out: null, idle: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  camp: () => null,
  check(s, i, raw) {
    if (s.agents[i]!.out !== null) { const aid = asIndex(field(raw, "aid"), s.agents.length); if (s.agents[aid]!.out !== null) throw new RuleError("agent-tombe"); return { aid }; }
    const risk = asIndex(field(raw, "risk"), 3) as 0 | 1 | 2;
    if (risk < 2 || field(raw, "ink") === undefined || field(raw, "ink") === null) { if (risk === 2 && s.agents[i]!.coat) throw new RuleError("deja-cape"); return { risk }; }
    const ink = asIndex(field(raw, "ink"), s.agents.length);
    if (ink === i) throw new RuleError("soi-meme"); if (s.agents[ink]!.out !== null) throw new RuleError("agent-tombe");
    return { risk, ink };
  },
  demand(s, i, c) {
    if ("aid" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    const a = s.agents[i]!;
    return { topic: s.topics[s.round - 1]!.id, difficulty: levelOf(s.base + c.risk - 1 + heat(s) + Number(a.ink) - Number(a.helped)) };
  },
  bot(s, i, r) {
    const a = s.agents[i]!, rest = up(s).filter((x) => x !== i);
    if (a.out !== null) return { aid: r.pick(up(s)) };
    const x = r.next();
    if (x < 0.25 && !a.coat) return { risk: 2 };
    if (x < 0.4 && rest.length) return { risk: 2, ink: rest.sort((p, q) => s.agents[q]!.points - s.agents[p]!.points)[0]! };
    return { risk: a.lives === 1 && r.next() < 0.6 ? 0 : 1 };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], was = s.agents.map((a) => ({ ...a })), byWho = new Map(moves.map((m) => [m.seat, m]));
    for (const a of s.agents) { a.ink = false; a.helped = false; }
    s.agents.forEach((a, i) => {
      if (was[i]!.out !== null) return; const m = byWho.get(i);
      // ne pas répondre une fois ne coûte rien ; s'arrêter pour durer, si
      if (!m || m.choice === null) { a.idle++; if (a.idle >= 2) { a.idle = 0; lose(a, i, "immobile"); } return; }
      a.idle = 0; if ("aid" in m.choice) return;
      const c = m.choice;
      if (!hit(m)) { lose(a, i, "tache"); return; }
      a.right++; a.points += Math.round(s.r[POINTS[c.risk]] * m.strength);
      if (c.risk === 2 && c.ink === undefined) { a.coat = true; ev.push({ k: "cape", s: i }); } else ev.push({ k: "tient", s: i, n: c.risk });
    });
    function lose(a: Agent, i: number, k: string) {
      if (a.coat) { a.coat = false; ev.push({ k: "cape-tombe", s: i }); return; }
      a.lives--; ev.push({ k, s: i, n: a.lives });
      if (a.lives <= 0) { a.out = s.round; ev.push({ k: "chute", s: i }); }
    }
    for (const m of moves) if (m.choice && hit(m)) {
      if ("ink" in m.choice && m.choice.ink !== undefined && s.agents[m.choice.ink]!.out === null) { s.agents[m.choice.ink]!.ink = true; ev.push({ k: "encre", s: m.seat, o: m.choice.ink }); }
      if ("aid" in m.choice) { const a = s.agents[m.seat]!; a.points += s.r.whisper; a.right++; if (s.agents[m.choice.aid]!.out === null) { s.agents[m.choice.aid]!.helped = true; ev.push({ k: "souffle", s: m.seat, o: m.choice.aid }); } }
    } else if (m.choice && "aid" in m.choice) ev.push({ k: "rate", s: m.seat });
    const left = up(s);
    if (left.length <= 1 || s.round >= s.rounds) return { state: s, events: [...ev, left.length === 1 ? { k: "dernier", s: left[0]! } : { k: left.length ? "gong" : "tous-tombes" }], outcome: end(s) };
    const before = heat(s); s.round++; if (heat(s) > before) ev.push({ k: "resserre" });
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    const t = s.topics[s.round - 1]!;
    return { round: s.round, rounds: s.rounds, lives: s.lives, width: 3 - heat(s), topic: t.label, subject: t.subject, left: up(s).length, agents: s.agents.map(({ lives, coat, ink, helped, points, out }) => ({ lives, coat, ink, helped, points, out })) };
  },
};
/** Debout d'abord, puis le moins taché, puis les points ; chez les tombés, le plus tard possible. */
function end(s: SurvivantState): Outcome {
  const key = (a: Agent) => (a.out === null ? 1e6 + a.lives * 1e4 : a.out * 1e4) + a.points, ks = s.agents.map(key), top = Math.max(...ks), some = up(s).length > 0;
  return { won: some, reason: some ? (up(s).length === 1 ? "dernier-debout" : "gong-final") : "tous-tombes", results: s.agents.map((a, i) => { const won = a.out === null && ks[i] === top; return { seat: i, won, rank: 1 + ks.filter((k) => k > ks[i]!).length, score: a.points, stars: won ? starsOf(true, a.lives === s.lives || s.lives === 1, a.right >= s.round * 0.8) : a.out === null && a.lives === s.lives ? 1 : 0 }; }) };
}
