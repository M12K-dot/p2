/**
 * Le Laboratoire (construction, chacun sa paillasse). Préparer une expérience dans le bon ordre.
 *
 * Six gestes mélangés. Une bonne réponse exécute le geste choisi ; si un geste nécessaire avant
 * lui manque, le mélange déborde, une fiole casse et on apprend lequel manquait. Lire le carnet
 * donne une relation sûre (« celui-ci avant celui-là »). Trois fioles cassées : le montage recule
 * de deux gestes. Plusieurs ordres sont permis quand la chimie les permet.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, type Place } from "./commun";

export const LaboratoireRules = z.object({
  rounds: z.int().min(7).max(18).default(12), shortRounds: z.int().min(6).max(12).default(10),
  flasks: z.int().min(1).max(5).default(3), step: z.int().min(1).max(30).default(10), flask: z.int().min(0).max(20).default(5), quick: z.int().min(0).max(10).default(3), clues: z.int().min(0).max(3).default(1),
});
type R = z.infer<typeof LaboratoireRules>;
/** Une expérience : ses gestes, et pour chacun ceux qui doivent être faits avant. L'écran ne reçoit jamais ces liens. */
export const EXPERIENCES: readonly { code: string; steps: readonly (readonly [key: string, after: readonly string[]])[] }[] = [
  { code: "eau-claire", steps: [["reposer", []], ["plier-filtre", []], ["verser-filtre", ["reposer", "plier-filtre"]], ["bouillir", ["verser-filtre"]], ["refroidir", ["bouillir"]], ["fermer-jarre", ["refroidir"]]] },
  { code: "savon", steps: [["tamiser-cendre", []], ["mouiller-cendre", ["tamiser-cendre"]], ["chauffer-huile", []], ["meler-huile", ["mouiller-cendre", "chauffer-huile"]], ["mouler", ["meler-huile"]], ["secher", ["mouler"]]] },
  { code: "sel", steps: [["puiser-mer", []], ["filtrer-sable", ["puiser-mer"]], ["etaler-bassin", ["filtrer-sable"]], ["attendre-soleil", ["etaler-bassin"]], ["racler-cristaux", ["attendre-soleil"]], ["peser-sel", ["racler-cristaux"]]] },
  { code: "pile", steps: [["couper-plaques", []], ["poncer-plaques", ["couper-plaques"]], ["presser-citron", []], ["planter-plaques", ["poncer-plaques", "presser-citron"]], ["relier-fils", ["planter-plaques"]], ["lire-aiguille", ["relier-fils"]]] },
  { code: "verre", steps: [["trier-sable", []], ["allumer-four", []], ["fondre-sable", ["trier-sable", "allumer-four"]], ["souffler-verre", ["fondre-sable"]], ["recuire", ["souffler-verre"]], ["polir", ["recuire"]]] },
  { code: "encre", steps: [["cueillir-ecorce", []], ["broyer-ecorce", ["cueillir-ecorce"]], ["infuser", ["broyer-ecorce"]], ["passer-tissu", ["infuser"]], ["ajouter-fer", ["passer-tissu"]], ["mettre-flacon", ["ajouter-fer"]]] },
];
type Bench = { placed: number[]; flasks: number; known: [number, number][]; points: number; right: number; done: number | null; broken: number };
export type LaboratoireState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; exp: number; /** Ordre d'affichage : indice du geste dans la fiche. */ cards: number[]; topics: Topic[]; benches: Bench[] };
export type LaboratoireChoice = { pose: number } | { lire: true };
export type LaboratoireView = {
  round: number; rounds: number; exp: string; flaskMax: number; cards: (Place & { key: string })[];
  /** Sa paillasse ; null pour un spectateur. */
  mine: { placed: number[]; flasks: number; known: [number, number][]; done: boolean; full: boolean } | null; benches: { placed: number; flasks: number; done: boolean; points: number }[];
};
/** Gestes à faire avant la carte `c`, en cartes. */
const before = (s: LaboratoireState, c: number): number[] => { const steps = EXPERIENCES[s.exp]!.steps; return steps[s.cards[c]!]![1].map((k) => s.cards.findIndex((x) => steps[x]![0] === k)); };
const links = (s: LaboratoireState): [number, number][] => s.cards.flatMap((_, c) => before(s, c).map((b): [number, number] => [b, c]));
const unread = (s: LaboratoireState, b: Bench) => links(s).filter(([x, y]) => !b.placed.includes(y) && !b.known.some(([a, z]) => a === x && z === y));
const free = (s: LaboratoireState, b: Bench) => s.cards.map((_, c) => c).filter((c) => !b.placed.includes(c));

export const laboratoire: Engine<LaboratoireState, LaboratoireChoice, LaboratoireView, R> = {
  rules: LaboratoireRules, variants: ["classique", "carnet-brule"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), exp = r.int(0, EXPERIENCES.length - 1), s: LaboratoireState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, exp, cards: r.shuffle([0, 1, 2, 3, 4, 5]), topics: drawTopics(o.topics, 6, r), benches: [] };
    const hints = o.variant === "carnet-brule" ? [] : r.shuffle(links(s)).slice(0, o.rules.clues);
    s.benches = o.seats.map(() => ({ placed: [], flasks: o.rules.flasks, known: hints.map(([a, b]): [number, number] => [a, b]), points: 0, right: 0, done: null, broken: 0 }));
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.benches[i]!.done === null,
  check(s, i, raw) {
    const b = s.benches[i]!;
    if (flag(raw, "lire")) { if (!unread(s, b).length) throw new RuleError("carnet-lu"); return { lire: true }; }
    const pose = asIndex(field(raw, "pose"), 6);
    if (b.placed.includes(pose)) throw new RuleError("geste-fait");
    return { pose };
  },
  demand: (s, _i, c) => ("lire" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.topics[c.pose]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const b = s.benches[i]!, open = free(s, b), good = open.filter((c) => before(s, c).every((x) => b.placed.includes(x))), safe = open.filter((c) => !b.known.some(([x, y]) => y === c && !b.placed.includes(x)));
    if (unread(s, b).length && r.next() < 0.14) return { lire: true };
    return { pose: r.pick(r.next() < 0.72 && good.length ? good : safe.length ? safe : open) };
  },
  /** Chacun joue pour soi : les autres n'attendent pas ta réponse. */
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice, b = s.benches[m.seat]!; if (!c || b.done !== null) continue;
      if (!hit(m)) { ev.push({ k: "lire" in c ? "lecture-ratee" : "geste-rate", s: m.seat }); continue; }
      b.right++;
      if ("lire" in c) { const l = unread(s, b); if (!l.length) continue; const [x, y] = r.pick(l); b.known.push([x, y]); b.points += 2; ev.push({ k: "lecture", s: m.seat }, { k: "relation", s: m.seat, o: x, t: y, to: [m.seat] }); continue; }
      const lack = before(s, c.pose).filter((x) => !b.placed.includes(x));
      if (lack.length) {
        const x = lack[0]!; b.flasks--; b.broken++; if (!b.known.some(([a, z]) => a === x && z === c.pose)) b.known.push([x, c.pose]);
        ev.push({ k: "deborde", s: m.seat }, { k: "relation", s: m.seat, o: x, t: c.pose, to: [m.seat] });
        if (b.flasks <= 0) { b.placed = b.placed.slice(0, -2); b.flasks = Math.max(1, s.r.flasks - 1); ev.push({ k: "recule", s: m.seat }); }
      } else {
        b.placed.push(c.pose); b.points += Math.round(s.r.step * m.strength); ev.push({ k: "geste", s: m.seat, t: c.pose, n: b.placed.length });
        if (b.placed.length === 6) { b.done = s.round; b.points += b.flasks * s.r.flask + (s.rounds - s.round) * s.r.quick; ev.push({ k: "reussite", s: m.seat }); }
      }
    }
    if (s.round >= s.rounds || s.benches.every((b) => b.done !== null)) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const steps = EXPERIENCES[s.exp]!.steps, b = seat === null ? null : s.benches[seat]!;
    return {
      round: s.round, rounds: s.rounds, exp: EXPERIENCES[s.exp]!.code, flaskMax: s.r.flasks, cards: s.cards.map((x, c) => ({ key: steps[x]![0], ...place(s.topics[c]!) })),
      mine: b && { placed: [...b.placed], flasks: b.flasks, known: b.known.map(([a, z]): [number, number] => [a, z]), done: b.done !== null, full: !unread(s, b).length }, benches: s.benches.map((x) => ({ placed: x.placed.length, flasks: x.flasks, done: x.done !== null, points: x.points })),
    };
  },
};
function end(s: LaboratoireState) {
  const ok = s.benches.some((b) => b.done !== null);
  return bilan({ reason: ok ? "experience-reussie" : "experience-inachevee", scores: s.benches.map((b) => b.points), won: (i) => s.benches[i]!.done !== null, more: (i) => Number(s.benches[i]!.broken <= 1) + Number(s.rounds - s.benches[i]!.done! >= 2), close: (i) => s.benches[i]!.placed.length >= 4 });
}
