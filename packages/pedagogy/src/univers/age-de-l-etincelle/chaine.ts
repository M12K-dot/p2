/**
 * La Chaîne de production (construction, coopératif). Chaque étape dépend de la précédente.
 *
 * Cinq postes à la file : extraire, fondre, mouler, monter, vérifier. Un poste ne travaille que ce
 * que le précédent lui a laissé, et les réserves entre deux postes sont petites : trop loin
 * devant, on bloque ; trop loin derrière, on attend. Une machine s'encrasse à force de tourner :
 * mal entretenue, elle grippe et va moitié moins vite tant que personne ne la règle. Il faut livrer la commande avant la fin.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, equipe, place, r2, share, type Place } from "./commun";

export const ChaineRules = z.object({
  rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(5).max(12).default(8), order: z.number().min(2).max(60).default(9.5), shortOrder: z.number().min(2).max(40).default(6.5),
  rate: z.number().min(0.5).max(6).default(2), store: z.number().min(2).max(20).default(6), primed: z.number().min(0).max(6).default(2), tuned: z.number().min(1).max(3).default(1.5), jammed: z.number().min(0.1).max(1).default(0.5), wear: z.int().min(1).max(12).default(3),
});
type R = z.infer<typeof ChaineRules>;
export const POSTES = ["extraire", "fondre", "mouler", "monter", "verifier"] as const;
/** `state` : -1 grippée, 0 normale, 1 bien réglée. */
type Station = { topic: Topic; state: -1 | 0 | 1; /** Manches de travail depuis le dernier réglage. */ wear: number };
export type ChaineState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; goal: number; stations: Station[]; /** Réserve devant chaque poste, à partir du deuxième ; la première est sans fin. */ stock: number[]; made: number; early: boolean | null; /** Effectif pour le partage. */ crew: number; agents: { given: number; right: number }[] };
export type ChaineChoice = { poste: number } | { regler: number };
export type ChaineView = {
  round: number; rounds: number; goal: number; made: number; store: number; /** Moitié de la commande à livrer avant cette manche ; null hors de la variante. */ deadline: number | null; early: boolean | null;
  stations: (Place & { state: -1 | 0 | 1; /** Ce que fait une bonne réponse, si la réserve suit. */ rate: number; /** Manches de travail avant de s'encrasser d'un cran. */ left: number; /** Réserve devant le poste ; null : sans fin. */ stock: number | null; idle: boolean; blocked: boolean })[]; agents: { given: number }[];
};
const rate = (s: ChaineState, k: number) => r2(s.r.rate * (s.stations[k]!.state > 0 ? s.r.tuned : s.stations[k]!.state < 0 ? s.r.jammed : 1) * share(s.crew));
const inFront = (s: ChaineState, k: number) => (k === 0 ? Infinity : s.stock[k - 1]!);
const room = (s: ChaineState, k: number) => (k === 4 ? Infinity : r2(s.r.store - s.stock[k]!));
const half = (s: ChaineState) => (s.variant === "commande-pressee" ? Math.ceil(s.rounds * 0.6) : null);

export const chaine: Engine<ChaineState, ChaineChoice, ChaineView, R> = {
  rules: ChaineRules, variants: ["classique", "commande-pressee"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) { const r = new Rng(o.seed); return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, goal: o.short ? o.rules.shortOrder : o.rules.order, stations: drawTopics(o.topics, 5, r).map((topic) => ({ topic, state: 0 as const, wear: 0 })), stock: [1, 2, 3, 4].map(() => Math.min(o.rules.store, o.rules.primed)), made: 0, early: null, crew: equipe(o.seats, 0.3), agents: o.seats.map(() => ({ given: 0, right: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (field(raw, "regler") !== undefined) { const k = asIndex(field(raw, "regler"), 5); if (s.stations[k]!.state > 0) throw new RuleError("deja-reglee"); return { regler: k }; }
    const k = asIndex(field(raw, "poste"), 5); if (inFront(s, k) < 0.05) throw new RuleError("reserve-vide"); if (room(s, k) < 0.05) throw new RuleError("reserve-pleine");
    return { poste: k };
  },
  demand: (s, _i, c) => ("regler" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.stations[c.poste]!.topic.id, difficulty: s.base }),
  bot(s, _i, r) {
    const jam = [0, 1, 2, 3, 4].filter((k) => s.stations[k]!.state < 0); if (jam.length && r.next() < 0.3) return { regler: r.pick(jam) };
    const tune = [0, 1, 2, 3, 4].filter((k) => s.stations[k]!.state === 0); if (tune.length && s.round <= s.rounds / 2 && r.next() < 0.12) return { regler: r.pick(tune) };
    const left = s.rounds - s.round, w = [0, 1, 2, 3, 4].map((k) => { const f = Math.min(6, inFront(s, k)), q = room(s, k); return f < 0.05 || q < 0.05 ? 0 : (0.3 + Math.min(f, 5)) * (0.4 + Math.min(q, 6) / 6) * (left < 4 - k ? 0.15 : 1); }); let x = r.next() * sum(w);
    for (let k = 0; k < 5; k++) if ((x -= w[k]!) < 0) return { poste: k };
    return { regler: tune[0] ?? jam[0] ?? 0 };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], flow = [0, 0, 0, 0, 0];
    for (let k = 0; k < 5; k++) {
      const here = moves.filter((m) => m.choice && "poste" in m.choice && m.choice.poste === k), good = here.filter(hit);
      // chacun ne travaille que ce qui attendait au début de la manche
      const want = r2(sum(good.map((m) => rate(prev, k) * m.strength))), can = Math.min(inFront(prev, k), room(prev, k)), got = r2(Math.min(want, can)); flow[k] = got;
      for (const m of good) { const part = want ? r2((got * rate(prev, k) * m.strength) / want) : 0; s.agents[m.seat]!.given += Math.round((part / share(s.crew)) * 5); s.agents[m.seat]!.right++; ev.push({ k: "passe", s: m.seat, t: k, n: part }); }
      if (want > can + 0.05 && good.length) ev.push({ k: "attend", t: k });
      for (const m of here) if (!hit(m)) ev.push({ k: "grain", s: m.seat, t: k });
      // une machine qui a tourné assez longtemps perd un cran : bien réglée, normale, grippée
      if (got && s.stations[k]!.state >= 0 && ++s.stations[k]!.wear >= s.r.wear) { const x = s.stations[k]!; x.wear = 0; x.state = x.state > 0 ? 0 : -1; if (x.state < 0) ev.push({ k: "grippe", t: k }); }
    }
    flow.forEach((f, k) => { if (k > 0) s.stock[k - 1] = r2(s.stock[k - 1]! - f); if (k < 4) s.stock[k] = r2(s.stock[k]! + f); else s.made = r2(s.made + f); });
    for (const m of moves) { const c = m.choice; if (!c || !("regler" in c)) continue; if (!hit(m)) { ev.push({ k: "regle-rate", s: m.seat, t: c.regler }); continue; } const x = s.stations[c.regler]!; s.agents[m.seat]!.right++; s.agents[m.seat]!.given += 6; x.wear = 0; if (x.state < 1) x.state = x.state < 0 ? 0 : 1; ev.push({ k: "regle", s: m.seat, t: c.regler, n: x.state }); }
    if (flow[4]) ev.push({ k: "livre", n: s.made });
    if (half(s) === s.round) { s.early = s.made >= s.goal / 2 - 0.01; ev.push({ k: s.early ? "acompte" : "retard" }); if (!s.early) s.goal = r2(s.goal * 1.15); }
    const won = s.made >= s.goal - 0.01;
    if (won || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, won) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return { round: s.round, rounds: s.rounds, goal: s.goal, made: s.made, store: s.r.store, deadline: s.early === null ? half(s) : null, early: s.early, stations: s.stations.map((x, k) => ({ ...place(x.topic), state: x.state, rate: rate(s, k), left: s.r.wear - x.wear, stock: k ? s.stock[k - 1]! : null, idle: inFront(s, k) < 0.05, blocked: room(s, k) < 0.05 })), agents: s.agents.map((a) => ({ given: a.given })) };
  },
};
function end(s: ChaineState, won: boolean) { return bilan({ reason: won ? "commande-livree" : "commande-en-retard", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.rounds - s.round >= 1) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.made >= s.goal * 0.7 && s.agents[i]!.right > 0 }); }
