/**
 * Combat des Fléaux (combat, coopératif). Trois fléaux à la fois, et l'équipe doit se partager.
 *
 * Chacun a son métier, et annonce ce qu'il prépare. Le bélier charge le cercle si personne ne se
 * dresse devant lui. Le ravaudeur recoud le plus blessé, sauf si on le frappe. L'écran, tant qu'on
 * le laisse tranquille, coupe de moitié les coups portés aux autres. Tout le monde au même endroit,
 * et les deux autres font ce qu'ils veulent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { JOBS, together, type Job } from "./souffle";

export const CombatRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), /** Vie de chaque fléau, par joueur. */ toughness: z.number().min(5).max(40).default(8.5), shortToughness: z.number().min(3).max(30).default(6.5),
  power: z.int().min(5).max(20).default(10), group: z.number().min(1).max(2).default(1.2), circle: z.number().min(1).max(10).default(4.5), charge: z.number().min(0.2).max(3).default(0.5), mend: z.number().min(0).max(1).default(0.22),
});
type R = z.infer<typeof CombatRules>;
type Foe = { job: Job; topic: Topic; hp: number; max: number; /** Manche où il est tombé. */ fell: number | null };
type Agent = { points: number; right: number; guards: number };
export type CombatState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; foes: Foe[]; circle: number; circleMax: number; agents: Agent[] };
export type CombatChoice = { at: number; how: "frappe" | "barre" };
export type CombatView = { round: number; rounds: number; foes: { job: Job; topic: string; subject: string; hp: number; max: number; down: boolean }[]; circle: number; circleMax: number; need: number; veil: boolean; agents: { points: number }[] };
const alive = (s: CombatState) => s.foes.map((_, i) => i).filter((i) => s.foes[i]!.hp > 0);
/** Réussites à dresser devant le bélier pour l'arrêter. */
const need = (s: CombatState) => Math.max(1, Math.ceil(s.agents.length / 5));
const rams = (s: CombatState) => s.foes.some((f) => f.job === "belier" && f.hp > 0);

export const combat: Engine<CombatState, CombatChoice, CombatView, R> = {
  rules: CombatRules, variants: ["trio", "jumeaux"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, /* une classe entière se couvre mieux que trois joueurs : la vie monte un peu plus vite que le nombre */ hp = Math.round(n * (o.short ? o.rules.shortToughness : o.rules.toughness) * (1 + 0.4 * Math.max(0, 1 - 3 / n))), jobs = r.shuffle(JOBS), topics = drawTopics(o.topics, 3, r), circle = Math.round(3 + n * o.rules.circle);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, foes: jobs.map((job, i) => ({ job, topic: topics[i]!, hp, max: hp, fell: null })), circle, circleMax: circle, agents: o.seats.map(() => ({ points: 0, right: 0, guards: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const at = asIndex(field(raw, "at"), s.foes.length), how = field(raw, "how");
    if (how !== "frappe" && how !== "barre") throw new RuleError("invalide");
    if (s.foes[at]!.hp <= 0) throw new RuleError("deja-tombe");
    if (how === "barre" && s.foes[at]!.job !== "belier") throw new RuleError("rien-a-barrer");
    return { at, how };
  },
  // se dresser demande n'importe quelle matière : qui garde le passage toute la partie ne répète pas la même leçon
  demand: (s, _i, c) => (c.how === "barre" ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.foes[c.at]!.topic.id, difficulty: s.base }),
  bot(s, i, r) {
    const up = alive(s), ram = s.foes.findIndex((f) => f.job === "belier" && f.hp > 0), k = i % s.agents.length;
    if (ram >= 0 && k < Math.ceil(need(s) * 1.7) - (s.agents.length < 6 ? 1 : 0) && r.next() < 0.88) return { at: ram, how: "barre" };
    const veil = up.find((x) => s.foes[x]!.job === "ecran"), mender = up.find((x) => s.foes[x]!.job === "ravaudeur");
    return { at: k % 3 === 1 && veil !== undefined ? veil : k % 3 === 2 && mender !== undefined ? mender : r.pick(up), how: "frappe" };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], n = s.agents.length, struck = new Set<number>();
    const bars = moves.filter((m) => m.choice?.how === "barre");
    for (const m of moves) if (m.choice?.how === "frappe" && hit(m)) struck.add(m.choice.at);
    const veil = s.foes.findIndex((f, i) => f.job === "ecran" && f.hp > 0 && !struck.has(i));
    if (veil >= 0 && [...struck].some((x) => x !== veil)) ev.push({ k: "voile", t: veil });
    for (const m of bars) { const a = s.agents[m.seat]!; if (hit(m)) { a.right++; a.guards++; a.points += Math.round(8 * m.strength); ev.push({ k: "dresse", s: m.seat, t: m.choice!.at }); } else ev.push({ k: "bouscule", s: m.seat }); }
    s.foes.forEach((f, at) => {
      const here = moves.filter((m) => m.choice?.how === "frappe" && m.choice.at === at), good = here.filter(hit);
      if (good.length >= 2) ev.push({ k: "ensemble", t: at, n: good.length });
      for (const m of here) {
        const a = s.agents[m.seat]!;
        if (!hit(m)) { ev.push({ k: "manque", s: m.seat, t: at }); continue; }
        const d = Math.round(s.r.power * m.strength * (good.length >= 2 ? s.r.group : 1) * (veil >= 0 && veil !== at ? 0.5 : 1));
        a.right++; a.points += d; f.hp = Math.max(0, f.hp - d); ev.push({ k: "frappe", s: m.seat, t: at, n: d });
      }
      if (f.hp === 0 && f.fell === null) { f.fell = s.round; ev.push({ k: "tombe", t: at }); }
    });
    s.foes.forEach((f, at) => {
      if (f.hp <= 0) return;
      if (f.job === "belier") {
        if (bars.filter(hit).length >= need(s)) ev.push({ k: "charge-arretee", t: at });
        else { const d = Math.max(1, Math.round(n * s.r.charge)); s.circle -= d; ev.push({ k: "charge", t: at, n: d }); }
      }
      if (f.job === "ravaudeur" && !struck.has(at)) {
        const hurt = alive(s).filter((x) => s.foes[x]!.hp < s.foes[x]!.max).sort((x, y) => s.foes[x]!.hp / s.foes[x]!.max - s.foes[y]!.hp / s.foes[y]!.max)[0];
        if (hurt !== undefined) { const x = s.foes[hurt]!, d = Math.min(x.max - x.hp, Math.round(x.max * s.r.mend)); x.hp += d; ev.push({ k: "recoud", t: hurt, n: d }); }
      }
    });
    // jumeaux : le bélier et l'écran se relèvent si l'autre tient encore deux manches après
    if (s.variant === "jumeaux") {
      const twins = s.foes.filter((f) => f.job !== "ravaudeur"), [a, b] = twins as [Foe, Foe];
      for (const [x, y] of [[a, b], [b, a]] as const) if (x.fell !== null && y.hp > 0 && s.round - x.fell >= 2) { x.hp = Math.round(x.max * 0.35); x.fell = null; ev.push({ k: "releve", t: s.foes.indexOf(x) }); }
    }
    s.circle = Math.max(0, s.circle);
    const won = !alive(s).length, lost = !won && s.circle === 0, last = s.round >= s.rounds;
    if (won || lost || last) {
      if (!won) ev.push({ k: lost ? "cercle-rompu" : "aube" });
      const mean = s.agents.reduce((x, a) => x + a.points, 0) / n;
      return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "trio-tombe" : lost ? "cercle-rompu" : "aube", (i) => Number(s.circle >= s.circleMax / 2) + Number(s.agents[i]!.points >= mean * 0.8)) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({ round: s.round, rounds: s.rounds, foes: s.foes.map((f) => ({ job: f.job, topic: f.topic.label, subject: f.topic.subject, hp: f.hp, max: f.max, down: f.hp <= 0 })), circle: s.circle, circleMax: s.circleMax, need: rams(s) ? need(s) : 0, veil: s.foes.some((f) => f.job === "ecran" && f.hp > 0), agents: s.agents.map((a) => ({ points: a.points })) }),
};
