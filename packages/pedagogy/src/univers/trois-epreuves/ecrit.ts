/**
 * Examen Écrit (équipe). Une feuille de neuf questions pour trois, puis une dixième que l'on
 * accepte ou que l'on refuse.
 *
 * Trois manches pour neuf questions : à trois, il faut se les partager sans se marcher dessus.
 * On peut aussi souffler à un équipier : s'il se trompe, sa question compte quand même à moitié.
 * Un guerrier de l'arène ne souffle jamais la réponse d'un élève. Ensuite l'équipe vote. Acceptée, la
 * dixième est la même pour les trois : deux réponses justes doublent les points, sinon ils sont
 * coupés en deux. Il faut atteindre la barre du maître pour être reçu,
 * et avoir écrit au moins une réponse juste : une copie blanche ne passe pas.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, rangs, campTrio } from "./trio";

export const EcritRules = z.object({ rounds: z.int().min(2).max(5).default(3), bar: z.int().min(4).max(24).default(13), whisper: z.number().min(0).max(1).default(0.5), risk: z.number().min(1).max(3).default(2) });
type R = z.infer<typeof EcritRules>;
type Phase = "feuille" | "vote" | "dixieme";
type Copie = { done: (number | null)[]; tries: number[]; points: number; vote: boolean | null; tenth: boolean | null };
export type EcritState = { r: R; variant: string; base: Difficulty; round: number; phase: Phase; sheet: { topic: Topic; value: number }[]; tenth: Topic; teams: Copie[]; agents: { points: number; right: number }[]; /** Places tenues par des guerriers. */ bots: boolean[] };
export type EcritChoice = { q: number } | { souffle: number } | { accepte: boolean } | { dixieme: true };
export type EcritView = {
  round: number; rounds: number; phase: Phase; bar: number; risk: number; tenth: { topic: string; subject: string };
  sheet: { topic: string; subject: string; value: number | null }[]; mine: number | null;
  teams: { points: number; done: (number | null)[]; vote: boolean | null; tenth: boolean | null }[]; agents: { points: number }[];
};
const need = (size: number) => Math.max(1, Math.ceil((size * 2) / 3));

export const ecrit: Engine<EcritState, EcritChoice, EcritView, R> = {
  rules: EcritRules, variants: ["classique", "aveugle"], seats: { min: 1, max: 30, fill: 6 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, 10, r), values = r.shuffle([1, 1, 1, 2, 2, 2, 3, 3, 3]);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, phase: "feuille", sheet: values.map((value, i) => ({ topic: topics[i]!, value })), tenth: topics[9]!,
      teams: Array.from({ length: equipes(o.seats.length) }, () => ({ done: values.map(() => null), tries: values.map(() => 0), points: 0, vote: null, tenth: null })), agents: o.seats.map(() => ({ points: 0, right: 0 })), bots: o.seats.map((x) => x.bot),
    };
  },
  clock: (s) => ({ round: s.phase === "feuille" ? s.round : s.phase === "vote" ? s.r.rounds + 1 : s.r.rounds + 2, rounds: s.r.rounds + 2 }),
  active: (s, i) => s.phase !== "dixieme" || s.teams[equipe(i)]!.vote === true,
  check(s, i, raw) {
    if (s.phase === "vote") { const a = field(raw, "accepte"); if (typeof a !== "boolean") throw new RuleError("invalide"); return { accepte: a }; }
    if (s.phase === "dixieme") return { dixieme: true };
    if (field(raw, "souffle") !== undefined) { const to = asIndex(field(raw, "souffle"), s.agents.length); if (to === i || equipe(to) !== equipe(i)) throw new RuleError("pas-ton-equipe"); return { souffle: to }; }
    const q = asIndex(field(raw, "q"), s.sheet.length);
    if (s.teams[equipe(i)]!.done[q] !== null) throw new RuleError("deja-repondue");
    return { q };
  },
  demand(s, i, c) {
    if ("accepte" in c) return null;
    if ("dixieme" in c) return { topic: s.tenth.id, difficulty: levelOf(s.base + 1), shared: `dix-${equipe(i)}` };
    if ("souffle" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    return { topic: s.sheet[c.q]!.topic.id, difficulty: levelOf(s.base + s.sheet[c.q]!.value - 2) };
  },
  bot(s, i, r) {
    const t = s.teams[equipe(i)]!, size = membres(s.agents.length, equipe(i)).length;
    if (s.phase === "vote") return { accepte: t.points < s.r.bar ? true : r.next() < 0.3 };
    if (s.phase === "dixieme") return { dixieme: true };
    // chacun part d'un bout différent de la feuille : c'est ce qui évite les doublons
    const left = t.done.map((d, q) => (d === null ? q : -1)).filter((q) => q >= 0).sort((a, b) => s.sheet[b]!.value - s.sheet[a]!.value || a - b), mates = membres(s.agents.length, equipe(i)).filter((x) => x !== i);
    if (mates.length && r.next() < 0.08) return { souffle: r.pick(mates) };
    return { q: left[Math.min(left.length - 1, r.next() < 0.88 ? (i % 3) % Math.max(1, size) : r.int(0, 2))]! };
  },
  shares: memeEquipe,
  camp: campTrio,
  resolve(prev, moves) {
    const s = clone(prev), n = s.agents.length;
    if (s.phase === "feuille") {
      const ev: Ev[] = [];
      s.teams.forEach((t, k) => {
        const here = moves.filter((m) => equipe(m.seat) === k && m.choice), asked = here.filter((m) => "q" in m.choice!), whispers = here.filter((m) => "souffle" in m.choice!);
        for (const m of asked) {
          const q = (m.choice as { q: number }).q, v = s.sheet[q]!.value, a = s.agents[m.seat]!; t.tries[q]!++;
          if (hit(m)) { a.right++; if (t.done[q] === null) { t.done[q] = m.seat; t.points += v; a.points += v; ev.push({ k: "juste", s: m.seat, t: q, n: v }); } else ev.push({ k: "doublon", s: m.seat, t: q }); }
          else { const help = whispers.find((w) => hit(w) && (s.bots[m.seat] || !s.bots[w.seat]) && (w.choice as { souffle: number }).souffle === m.seat), got = Math.ceil(v * s.r.whisper); if (help && got && t.done[q] === null) { t.done[q] = help.seat; t.points += got; s.agents[help.seat]!.points += got; ev.push({ k: "souffle", s: help.seat, o: m.seat, t: q, n: got }); } else ev.push({ k: "tache", s: m.seat, t: q }); }
        }
        for (const w of whispers) { if (hit(w)) { s.agents[w.seat]!.right++; continue; } ev.push({ k: "surpris", s: w.seat }); }
      });
      if (s.round < s.r.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
      s.phase = "vote"; ev.push({ k: "dixieme" });
      return { state: s, events: ev, outcome: null };
    }
    if (s.phase === "vote") {
      // quand il y a des élèves, eux seuls décident de risquer leurs points
      const ev: Ev[] = [];
      s.teams.forEach((t, k) => { const mine = moves.filter((m) => equipe(m.seat) === k), real = mine.filter((m) => !s.bots[m.seat]), v = (real.length ? real : mine).filter((m) => m.choice && "accepte" in m.choice), yes = v.filter((m) => (m.choice as { accepte: boolean }).accepte).length; t.vote = yes * 2 > v.length; ev.push({ k: t.vote ? "accepte" : "refuse", t: k }); });
      if (s.teams.some((t) => t.vote)) { s.phase = "dixieme"; return { state: s, events: ev, outcome: null }; }
      return { state: s, events: ev, outcome: end(s) };
    }
    const ev: Ev[] = [];
    s.teams.forEach((t, k) => {
      if (!t.vote) return;
      const good = moves.filter((m) => equipe(m.seat) === k && hit(m)); t.tenth = good.length >= need(membres(n, k).length); good.forEach((m) => { s.agents[m.seat]!.right++; s.agents[m.seat]!.points += 2; ev.push({ k: "dix-juste", s: m.seat }); });
      t.points = t.tenth ? Math.round(t.points * s.r.risk) : Math.floor(t.points / s.r.risk); ev.push({ k: t.tenth ? "double" : "moitie", t: k, n: t.points });
    });
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const blind = s.variant === "aveugle";
    return {
      round: s.round, rounds: s.r.rounds, phase: s.phase, bar: s.r.bar, risk: s.r.risk, tenth: { topic: s.tenth.label, subject: s.tenth.subject }, mine: seat === null ? null : equipe(seat),
      // en aveugle, la valeur d'une question se découvre quand on l'a réussie
      sheet: s.sheet.map((q, i) => ({ topic: q.topic.label, subject: q.topic.subject, value: blind && !(seat !== null && s.teams[equipe(seat)]!.done[i] !== null) ? null : q.value })),
      teams: s.teams.map((t, k) => ({ points: t.points, done: seat !== null && equipe(seat) !== k ? t.done.map((d) => (d === null ? null : -1)) : [...t.done], vote: t.vote, tenth: t.tenth })), agents: s.agents.map((a) => ({ points: a.points })),
    };
  },
};

function end(s: EcritState): Outcome {
  const rank = rangs(s.teams.map((t) => t.points)), max = sum(s.sheet.map((q) => q.value));
  return { won: s.agents.some((a, i) => a.right > 0 && s.teams[equipe(i)]!.points >= s.r.bar), reason: "copies-rendues", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, won = t.points >= s.r.bar && a.right > 0; return { seat: i, won, rank: rank[equipe(i)]!, score: t.points * 5 + a.points, stars: etoiles(won, t.points >= max * 0.8, t.tenth === true) }; }) };
}
