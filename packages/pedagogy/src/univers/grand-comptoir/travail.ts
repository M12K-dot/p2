/**
 * Le Travail forcé. L'affaire a fait faillite : on se retrouve au fond du puits, avec une ardoise à effacer.
 *
 * Un tableau de tâches courtes, renouvelé à chaque manche. Une tâche réussie paie, et chaque jeton remonte la
 * nacelle vers le jour. On peut aussi garder la paie pour un outil : on ne monte pas cette fois, mais toutes
 * les tâches suivantes paieront mieux. Qui est sorti tend la corde aux autres. Une tâche ratée ne coûte rien :
 * personne ne redescend jamais.
 */
import { RuleError, clamp, drawTopics, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, parmi, rang, sujet, z, type Socle, type Sujet } from "./commun";
import { TACHES } from "./listes";

/** Ce que chaque tâche paie, et ce qu'elle ajoute à la difficulté. */
const PAIE = [10, 14, 19, 25] as const, DUR = [-1, 0, 0, 1] as const;
const Rules = z.object({ rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(3).max(9).default(6), ardoise: z.int().min(20).max(300).default(90), shortArdoise: z.int().min(20).max(200).default(56), outil: z.int().min(1).max(20).default(6), outils: z.int().min(1).max(5).default(3), corde: z.int().min(0).max(40).default(10), cordee: z.int().min(20).max(100).default(68) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; fond: number; solde: number[]; outils: number[]; sortie: number[]; aide: number[]; eleve: boolean[] };
export type TravailChoice = { tache: number; pour: "ardoise" | "outil" | "corde" };
export type TravailView = { round: number; rounds: number; fond: number; solde: number; outils: number; outilsMax: number; dehors: boolean; corde: number; taches: (Sujet & { quoi: (typeof TACHES)[number]; paie: number })[]; joueurs: { solde: number; outils: number; dehors: boolean }[] };
const dehors = (s: S, i: number) => s.solde[i]! >= 0;
const tableau = (s: S) => rang(4).map((k) => s.pool[(3 * (s.round - 1) + k) % s.pool.length]!);

export const travail = jeu<S, TravailChoice, TravailView, R>({
  rules: Rules, variants: ["classique", "cordee"], seats: { min: 1, max: 40, fill: 4 },
  // en cordée, tout le monde sort ou personne : les guerriers attendent la réussite d'un élève
  camp: (s) => (s.variant === "cordee" ? 0 : null),
  setup(o, r, b) { const fond = Math.round((o.short ? o.rules.shortArdoise : o.rules.ardoise) * (o.variant === "cordee" ? o.rules.cordee / 100 : 1)); return { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, pool: drawTopics(o.topics, 13, r), fond, solde: o.seats.map(() => -fond), outils: o.seats.map(() => 0), sortie: o.seats.map(() => 0), aide: o.seats.map(() => 0), eleve: o.seats.map((x) => !x.bot) }; },
  check(s, i, raw) { const tache = entier(raw, "tache", 0, 3), pour = parmi(raw, "pour", ["ardoise", "outil", "corde"] as const); if (dehors(s, i) !== (pour === "corde")) throw new RuleError(dehors(s, i) ? "deja-dehors" : "invalide"); if (pour === "outil" && s.outils[i]! >= s.r.outils) throw new RuleError("assez-d-outils"); return { tache, pour }; },
  demand: (s, _i, c) => ({ topic: tableau(s)[c.tache]!.id, difficulty: cran(s.base, DUR[c.tache]!) }),
  bot: (s, i, r) => ({ tache: r.int(0, 3), pour: dehors(s, i) ? "corde" : s.round <= 2 && s.outils[i]! < 2 && r.next() < 0.7 ? "outil" : "ardoise" }),
  joue(s, coups, _r, ev) {
    const before = [...s.solde];
    for (const c of coups) {
      const i = c.s; if (!c.ok) { ev.push({ k: "tache-ratee", s: i, t: c.c.tache }); continue; }
      if (c.c.pour === "outil") { s.outils[i]!++; ev.push({ k: "outil", s: i, t: c.c.tache, n: s.outils[i]! }); continue; }
      if (c.c.pour === "corde") {
        // le plus bas d'abord ; un guerrier ne remonte jamais un élève à sa place
        const low = before.map((_, k) => k).filter((k) => k !== i && before[k]! < 0 && (s.eleve[i] || !s.eleve[k])).sort((a, b) => before[a]! - before[b]! || a - b)[0];
        s.aide[i]!++; if (low !== undefined) { s.solde[low] = s.solde[low]! + s.r.corde; ev.push({ k: "corde", s: i, o: low, n: s.r.corde }); } else ev.push({ k: "corde-libre", s: i }); continue;
      }
      const n = paie(PAIE[c.c.tache]! + s.r.outil * s.outils[i]!, c); s.solde[i]! += n; ev.push({ k: "remonte", s: i, t: c.c.tache, n });
    }
    s.solde.forEach((x, i) => { if (x >= 0 && before[i]! < 0) { s.sortie[i] = s.round; ev.push({ k: "dehors", s: i }); } });
  },
  finie: (s) => s.solde.every((_, i) => dehors(s, i)),
  bilan(s) { const all = s.solde.every((x) => x >= 0); return bilan(s, { reason: s.variant === "cordee" ? (all ? "cordee-dehors" : "cordee-au-fond") : s.solde.some((x) => x >= 0) ? "au-jour" : "au-fond", scores: s.solde.map((x, i) => (s.bien[i] ? clamp(s.fond + x, 0, 999) + 5 * (s.sortie[i] ? s.rounds - s.sortie[i]! : 0) + 8 * s.aide[i]! : 0)), won: (i) => (s.variant === "cordee" ? all : dehors(s, i)), exploit: (i) => s.aide[i]! > 0 || (s.sortie[i]! > 0 && s.sortie[i]! <= s.rounds - 2) }); },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, fond: s.fond, solde: i === null ? 0 : s.solde[i]!, outils: i === null ? 0 : s.outils[i]!, outilsMax: s.r.outils, dehors: i !== null && dehors(s, i), corde: s.r.corde, taches: tableau(s).map((t, k) => ({ ...sujet(t), quoi: TACHES[k]!, paie: PAIE[k]! + s.r.outil * (i === null ? 0 : s.outils[i]!) })), joueurs: s.solde.map((solde, k) => ({ solde, outils: s.outils[k]!, dehors: solde >= 0 })) }),
});
