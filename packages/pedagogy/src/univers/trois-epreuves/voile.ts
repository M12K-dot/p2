/**
 * Voile d'Illusion (enquête). Une cour au crépuscule, six choses, et l'une d'elles n'existe pas.
 *
 * Chaque chose porte une copie. Une chose vraie porte une copie juste, l'illusion porte une copie
 * fausse. À chaque manche, on examine une chose, ou l'on désigne l'illusion. Bien juger la copie
 * apprend la vérité à toute l'équipe ; mal juger ne laisse qu'un trouble. Désigner juste déchire
 * le voile et découvre la scène suivante. Répondre juste en désignant la mauvaise chose coûte un
 * des trois regards ; répondre faux ne fait rien.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, rangs, releve } from "./trio";

export const VoileRules = z.object({ scenes: z.int().min(1).max(5).default(3), shortScenes: z.int().min(1).max(4).default(2), sights: z.int().min(1).max(6).default(3), pace: z.int().min(2).max(8).default(4) });
type R = z.infer<typeof VoileRules>;
export const CHOSES = 6;
/** Ce qui peut se trouver dans la cour ; chaque scène en montre six. */
export const OBJETS = ["lanterne", "tambour", "heron", "jarre", "statue", "arbre", "cerf-volant", "puits", "pont"] as const;
export type Objet = (typeof OBJETS)[number];
type Scene = { things: { kind: Objet; topic: number }[]; fake: number };
type Equipe = { scene: number; sights: number; known: ("vraie" | "fausse" | null)[]; doubt: number[]; done: boolean; out: boolean };
export type VoileState = { r: R; base: Difficulty; variant: string; round: number; rounds: number; topics: Topic[]; scenes: Scene[]; teams: Equipe[]; agents: { right: number; found: number }[] };
export type VoileChoice = { examine: number } | { designe: number };
export type VoileView = { round: number; rounds: number; scene: number; scenes: number; sights: number; mine: number | null; things: { kind: Objet; topic: string; subject: string; known: "vraie" | "fausse" | null; doubt: number }[]; teams: { scene: number; sights: number; done: boolean; out: boolean }[]; agents: { right: number; found: number }[] };
const neuf = () => Array.from({ length: CHOSES }, () => null);

export const voile: Engine<VoileState, VoileChoice, VoileView, R> = {
  rules: VoileRules, variants: ["classique", "epais"], seats: { min: 1, max: 30, fill: 3 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortScenes : o.rules.scenes, topics = drawTopics(o.topics, 6, r), solo = o.seats.length === 1 ? 4 : 0;
    return { r: o.rules, base: o.difficulty, variant: o.variant, round: 1, rounds: n * (o.rules.pace + solo) - (o.variant === "epais" ? n : 0), topics, scenes: Array.from({ length: n }, () => ({ things: r.shuffle(OBJETS).slice(0, CHOSES).map((kind) => ({ kind, topic: r.int(0, topics.length - 1) })), fake: r.int(0, CHOSES - 1) })), teams: Array.from({ length: equipes(o.seats.length) }, () => ({ scene: 0, sights: o.rules.sights, known: neuf(), doubt: neuf().map(() => 0), done: false, out: false })), agents: o.seats.map(() => ({ right: 0, found: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => { const t = s.teams[equipe(i)]!; return !t.done && !t.out; },
  check(s, i, raw) {
    const t = s.teams[equipe(i)]!;
    if (field(raw, "designe") !== undefined) { const x = asIndex(field(raw, "designe"), CHOSES); if (t.known[x] === "vraie") throw new RuleError("deja-vraie"); return { designe: x }; }
    const x = asIndex(field(raw, "examine"), CHOSES);
    if (t.known[x]) throw new RuleError("deja-examinee");
    return { examine: x };
  },
  demand(s, i, c) {
    const sc = s.scenes[s.teams[equipe(i)]!.scene]!;
    if ("designe" in c) return { topic: s.topics[sc.things[c.designe]!.topic]!.id, difficulty: levelOf(s.base + 1) };
    return { topic: s.topics[sc.things[c.examine]!.topic]!.id, difficulty: s.base, copy: c.examine !== sc.fake };
  },
  bot(s, i, r) {
    const t = s.teams[equipe(i)]!, fake = t.known.indexOf("fausse"), open = t.known.map((k, x) => (k === null ? x : -1)).filter((x) => x >= 0);
    if (fake >= 0) return { designe: fake };
    if (open.length === 1) return { designe: open[0]! };
    return { examine: open[(i % 3) % open.length] ?? r.pick(open) };
  },
  shares: memeEquipe,
  resolve(prev, moves) {
    const s = clone(prev), { joue, ev } = releve(moves, equipe, (k) => membres(s.agents.length, k));
    for (const m of joue) if (m.choice && hit(m)) s.agents[m.seat]!.right++;
    s.teams.forEach((t, k) => {
      if (t.done || t.out) return;
      const here = joue.filter((m) => equipe(m.seat) === k && m.choice), sc = s.scenes[t.scene]!;
      for (const m of here) if ("examine" in m.choice!) { const x = m.choice!.examine; if (hit(m)) { t.known[x] = x === sc.fake ? "fausse" : "vraie"; ev.push({ k: x === sc.fake ? "vacille" : "solide", s: m.seat, t: x }); } else { t.doubt[x]!++; ev.push({ k: "trouble", s: m.seat, t: x }); } }
      const named = here.filter((m) => "designe" in m.choice!), good = named.find((m) => hit(m) && (m.choice as { designe: number }).designe === sc.fake);
      if (good) {
        s.agents[good.seat]!.found++; ev.push({ k: "dechire", s: good.seat, t: sc.fake }); t.scene++; t.known = neuf(); t.doubt = neuf().map(() => 0);
        if (t.scene >= s.scenes.length) { t.done = true; t.scene = s.scenes.length - 1; ev.push({ k: "clair", t: k }); }
        return;
      }
      // une seule erreur comptée par manche : l'équipe parle d'une voix
      const wrong = named.find((m) => hit(m) && (m.choice as { designe: number }).designe !== sc.fake);
      if (wrong) { const x = (wrong.choice as { designe: number }).designe; t.sights--; t.known[x] = "vraie"; ev.push({ k: "erreur", s: wrong.seat, t: x }); if (t.sights <= 0) { t.out = true; ev.push({ k: "aveugle", t: k }); } }
      else if (named.length) ev.push({ k: "resiste", s: named[0]!.seat, t: (named[0]!.choice as { designe: number }).designe });
    });
    const over = s.teams.every((t) => t.done || t.out);
    if (!over && s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (!over) ev.push({ k: "nuit-tombe" });
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const mine = seat === null ? null : equipe(seat), t = s.teams[mine ?? 0]!, sc = s.scenes[t.scene]!;
    return { round: s.round, rounds: s.rounds, scene: t.scene + 1, scenes: s.scenes.length, sights: t.sights, mine, things: sc.things.map((x, i) => ({ kind: x.kind, topic: s.topics[x.topic]!.label, subject: s.topics[x.topic]!.subject, known: mine === null ? null : t.known[i]!, doubt: mine === null ? 0 : t.doubt[i]! })), teams: s.teams.map((x) => ({ scene: x.done ? s.scenes.length : x.scene, sights: x.sights, done: x.done, out: x.out })), agents: s.agents.map((a) => ({ ...a })) };
  },
};

function end(s: VoileState): Outcome {
  const val = s.teams.map((t) => (t.done ? 100 : t.scene * 10) + t.sights), rank = rangs(val), won = s.teams.some((t) => t.done);
  return { won, reason: won ? "voile-leve" : "voile-ferme", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, ok = t.done && a.right > 0; return { seat: i, won: ok, rank: rank[equipe(i)]!, score: (t.done ? 40 : t.scene * 10) + t.sights * 4 + a.right * 3 + a.found * 5, stars: etoiles(ok, t.sights === s.r.sights, a.found > 0) }; }) };
}
