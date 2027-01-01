/**
 * Le Dernier solvable. Une facture arrive à chaque manche, la même pour tous, et chaque fois plus lourde.
 *
 * On travaille pour la payer : à la tâche, une question ordinaire couvre la facture ; à l'effort, une question
 * plus dure la couvre et remplit la réserve ; ou l'on fait suivre sa facture à un autre, si l'on réussit une
 * question dure. Une réponse ratée laisse la facture à sa charge : on la paie sur sa réserve. Réserve vide, on
 * est en dette. On n'est pas éliminé : on travaille à se racheter, et l'on revient. Pour gagner, être debout à la fin.
 */
import { RuleError, drawTopics, field, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, parmi, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), reserve: z.int().min(10).max(150).default(36), facture: z.int().min(2).max(40).default(8), hausse: z.int().min(0).max(20).default(4), surplus: z.int().min(0).max(60).default(14), rachat: z.int().min(5).max(80).default(22) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; reserve: number[]; tombe: number[]; envois: number[]; recues: number[] };
export type SolvableChoice = { act: "tache" | "effort" } | { act: "envoi"; a: number } | { act: "rachat" };
export type SolvableView = { round: number; rounds: number; facture: number; prochaine: number; surplus: number; rachat: number; reserve: number; dette: boolean; sujets: Sujet[]; /** Peut-on faire suivre sa facture ? */ envoi: boolean; debout: number; joueurs: { reserve: number; dette: boolean }[] };
const facture = (s: S, round = s.round) => s.r.facture + s.r.hausse * (round - 1), dette = (s: S, i: number) => s.reserve[i]! < 0;
const sujets = (s: S) => rang(3).map((k) => s.pool[(3 * (s.round - 1) + k) % s.pool.length]!);

export const solvable = jeu<S, SolvableChoice, SolvableView, R>({
  rules: Rules, variants: ["classique", "sans-envoi"], seats: { min: 2, max: 40, fill: 6 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, pool: drawTopics(o.topics, 14, r), reserve: o.seats.map(() => o.rules.reserve), tombe: o.seats.map(() => 0), envois: o.seats.map(() => 0), recues: o.seats.map(() => 0) }),
  check(s, i, raw) {
    const act = parmi(raw, "act", ["tache", "effort", "envoi", "rachat"] as const); if ((act === "rachat") !== dette(s, i)) throw new RuleError(dette(s, i) ? "en-dette" : "sans-dette");
    if (act !== "envoi") return { act }; if (s.variant === "sans-envoi") throw new RuleError("invalide");
    if (field(raw, "a") === i) throw new RuleError("soi-meme"); const a = entier(raw, "a", 0, s.reserve.length - 1); if (dette(s, a)) throw new RuleError("deja-en-dette"); return { act, a };
  },
  demand: (s, _i, c) => ({ topic: sujets(s)[c.act === "effort" ? 1 : c.act === "envoi" ? 2 : 0]!.id, difficulty: cran(s.base, c.act === "effort" || c.act === "envoi" ? 1 : 0) }),
  bot(s, i, r) { if (dette(s, i)) return { act: "rachat" }; const x = r.next(), foes = rang(s.reserve.length).filter((k) => k !== i && !dette(s, k)).sort((a, b) => s.reserve[b]! - s.reserve[a]! || a - b); if (s.variant !== "sans-envoi" && foes.length && x < 0.14) return { act: "envoi", a: r.next() < 0.5 ? foes[0]! : r.pick(foes) }; return { act: x < 0.5 ? "effort" : "tache" }; },
  joue(s, coups, _r, ev) {
    const n = facture(s), was = s.reserve.map((x) => x < 0), paid = new Set<number>(), extra = s.reserve.map(() => 0); ev.push({ k: "facture", n });
    for (const c of coups) {
      if (c.c.act === "rachat") { if (c.ok) { const k = paie(s.r.rachat, c); s.reserve[c.s]! += k; ev.push({ k: "rachat", s: c.s, n: k }); } else ev.push({ k: "rachat-rate", s: c.s }); continue; }
      if (!c.ok) { ev.push({ k: "facture-due", s: c.s, n }); continue; }
      paid.add(c.s); if (c.c.act === "effort") { const k = paie(s.r.surplus, c); s.reserve[c.s]! += k; ev.push({ k: "effort", s: c.s, n: k }); } else if (!("a" in c.c)) ev.push({ k: "tache-payee", s: c.s, n });
      else { s.envois[c.s]!++; if (extra[c.c.a]! < 2) { extra[c.c.a]!++; s.recues[c.c.a]!++; ev.push({ k: "envoi", s: c.s, o: c.c.a, n }); } else ev.push({ k: "envoi-perdu", s: c.s, o: c.c.a }); }
    }
    // un absent paie sa facture comme tout le monde
    s.reserve.forEach((_, i) => { if (was[i]) return; s.reserve[i]! -= (paid.has(i) ? 0 : n) + extra[i]! * n; if (s.reserve[i]! < 0) { s.tombe[i] = s.round; ev.push({ k: "en-dette", s: i, n: -s.reserve[i]! }); } });
    was.forEach((w, i) => { if (w && s.reserve[i]! >= 0) ev.push({ k: "de-retour", s: i }); });
  },
  finie: (s) => s.reserve.filter((x) => x >= 0).length <= 1,
  bilan(s) { const up = s.reserve.map((x) => x >= 0), alone = up.filter(Boolean).length === 1; return bilan(s, { reason: !up.some(Boolean) ? "tous-en-dette" : alone ? "dernier-debout" : "encore-debout", scores: s.reserve.map((x, i) => (!s.bien[i] ? 0 : up[i] ? 100 + x : Math.max(0, 6 * s.tombe[i]!))), won: (i) => up[i]!, exploit: (i) => up[i]! && s.tombe[i] === 0 && s.reserve[i]! >= s.r.reserve }); },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, facture: facture(s), prochaine: facture(s, s.round + 1), surplus: s.r.surplus, rachat: s.r.rachat, reserve: i === null ? 0 : s.reserve[i]!, dette: i !== null && dette(s, i), sujets: sujets(s).map(sujet), envoi: s.variant !== "sans-envoi", debout: s.reserve.filter((x) => x >= 0).length, joueurs: s.reserve.map((reserve) => ({ reserve, dette: reserve < 0 })) }),
});
