/**
 * Le Match multidisciplinaire. Le terrain est coupé en zones, une matière chacune, et chaque joueur couvre la sienne.
 *
 * On choisit sa matière au début. Ensuite, toutes les questions viennent d'elle : on attaque une zone d'en face,
 * ou on garde la sienne. Une attaque juste marque un point, sauf si le joueur d'en face gardait sa zone et a
 * réussi : il la relève, et c'est lui qui marque. Un gardien ne relève qu'un ballon : à deux sur la même zone,
 * le deuxième passe. Une zone que personne ne couvre vaut double.
 */
import type { Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, membres, part, suite, tire, vrai, z, type Score, type Socle } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), zones: z.int().min(3).max(6).default(6), libre: z.int().min(1).max(4).default(2) });
type R = z.infer<typeof Rules>;
type Zone = { subject: string; label: string; topics: Topic[] };
type S = Socle & { r: R; zones: Zone[]; tient: number[]; score: Score; gardes: number[]; tirs: number[] };
export type MatieresChoice = { matiere: number } | { vise: number } | { garde: true };
export type MatieresView = { round: number; rounds: number; phase: "matiere" | "jeu"; score: Score; zones: { subject: string; /** Un chapitre, quand la classe a trop peu de matières pour en donner une par zone. */ label: string }[]; tient: number[]; mienne: number | null; chapitre: string; joueurs: { bien: number; faits: number; gardes: number }[]; libre: number; orphelines: [number[], number[]] };
const orphelines = (s: S, t: number) => suite(s.zones.length).filter((k) => !membres(s, t).some((i) => s.tient[i] === k));
const leTopic = (s: S, i: number) => { const l = s.zones[Math.max(0, s.tient[i]!)]!.topics; return l[(s.round + i) % l.length]!; };

export const matieres = jeu<S, MatieresChoice, MatieresView, R>({
  rules: Rules, variants: ["classique", "zones-tournantes"], seats: { min: 2, max: 24, fill: 12 }, teams: 2,
  setup(o, r, b) {
    const codes = r.shuffle([...new Set(o.topics.map((t) => t.subject))]).slice(0, o.rules.zones);
    const zones: Zone[] = codes.length >= 3 ? codes.map((subject) => ({ subject, label: "", topics: r.shuffle(o.topics.filter((t) => t.subject === subject)) })) : tire(o.topics, 3, r).map((t) => ({ subject: t.subject, label: t.label, topics: [t] }));
    return { ...b, r: o.rules, rounds: 1 + (o.short ? o.rules.shortRounds : o.rules.rounds), zones, tient: o.seats.map(() => -1), score: [0, 0], gardes: o.seats.map(() => 0), tirs: o.seats.map(() => 0) };
  },
  check: (s, _i, raw) => (s.round === 1 ? { matiere: entier(raw, "matiere", 0, s.zones.length - 1) } : vrai(raw, "garde") ? { garde: true } : { vise: entier(raw, "vise", 0, s.zones.length - 1) }),
  demand: (s, i, c) => ("matiere" in c ? null : { topic: leTopic(s, i).id, difficulty: cran(s.base) }),
  bot(s, i, r) {
    if (s.round === 1) return { matiere: r.int(0, s.zones.length - 1) };
    if (r.next() < 0.34) return { garde: true };
    const l = orphelines(s, 1 - s.equipe[i]!); return { vise: l.length && r.next() < 0.5 ? r.pick(l) : r.int(0, s.zones.length - 1) };
  },
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, _r, ev) {
    if (s.round === 1) {
      const veut = new Map(coups.flatMap((c) => ("matiere" in c.c ? [[c.s, c.c.matiere] as const] : [])));
      for (const t of [0, 1]) { const pris = s.zones.map(() => 0), l = membres(s, t), pose = (i: number, k: number) => { s.tient[i] = k; pris[k]!++; }; for (const i of l) { const k = veut.get(i); if (k !== undefined && pris[k] === Math.min(...pris)) pose(i, k); } for (const i of l) if (s.tient[i]! < 0) { const d = veut.get(i) ?? 0, n = s.zones.length; pose(i, suite(n).map((k) => (d + k) % n).find((k) => pris[k] === Math.min(...pris))!); } }
      s.equipe.forEach((_, i) => ev.push({ k: "couvre", s: i, x: s.zones[s.tient[i]!]!.subject, t: s.tient[i]! })); return;
    }
    const seul = [orphelines(s, 0), orphelines(s, 1)];
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s }); else if ("garde" in c.c) s.apport[c.s]! += part(1, c);
    for (const t of [0, 1] as const) {
      const u = (1 - t) as 0 | 1, tirs = coups.filter((c) => c.ok && "vise" in c.c && s.equipe[c.s] === t), gardes = coups.filter((c) => c.ok && "garde" in c.c && s.equipe[c.s] === u);
      for (const c of tirs) {
        const k = (c.c as { vise: number }).vise, g = gardes.findIndex((x) => s.tient[x.s] === k); s.tirs[c.s]!++;
        if (g >= 0) { const d = gardes.splice(g, 1)[0]!; s.score[u]++; s.apport[d.s]! += 10; s.gardes[d.s]!++; s.apport[c.s]! += part(1, c); ev.push({ k: "releve", s: d.s, o: c.s, t: k, n: 1 }); }
        else { const n = seul[u]!.includes(k) ? s.r.libre : 1; s.score[t] += n; s.apport[c.s]! += part(1 + n, c); ev.push({ k: n > 1 ? "zone-libre" : "marque", s: c.s, t: k, n }); }
      }
    }
  },
  suite(s) { if (s.variant === "zones-tournantes" && s.round > 2 && s.round % 3 === 2) s.tient = s.tient.map((k) => (k + 1) % s.zones.length); },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.gardes[i]! >= 2 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, phase: s.round === 1 ? "matiere" : "jeu", score: [...s.score], zones: s.zones.map(({ subject, label }) => ({ subject, label })), tient: [...s.tient], mienne: i === null || s.tient[i]! < 0 ? null : s.tient[i]!, chapitre: i === null || s.round === 1 ? "" : leTopic(s, i).label, joueurs: s.bien.map((bien, k) => ({ bien, faits: s.faits[k]!, gardes: s.gardes[k]! })), libre: s.r.libre, orphelines: s.round === 1 ? [[], []] : [orphelines(s, 0), orphelines(s, 1)] }),
});
