/**
 * La Réception. Un ballon qui tombe n'est pas encore perdu : il reste un instant, et quelqu'un peut plonger.
 *
 * Seule une attaque réussie envoie un ballon chez l'autre, et il met deux échanges à toucher le sol. À chaque
 * échange, on relève un des ballons de son côté, en répondant à sa question, ou on attaque. Un ballon relevé
 * tout de suite vaut un point ; un ballon que personne n'a eu la première fois, rattrapé au dernier instant, en
 * vaut deux et sa question devient plus facile. S'il touche le sol, c'est l'équipe qui l'a envoyé qui marque.
 */
import { RuleError, type Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, membres, part, tire, vrai, z, type Score, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(18).default(11), shortRounds: z.int().min(4).max(10).default(7), sol: z.int().min(1).max(5).default(2), releve: z.int().min(0).max(4).default(1), rattrape: z.int().min(1).max(5).default(2) });
type R = z.infer<typeof Rules>;
type Ballon = { id: number; cote: 0 | 1; topic: Topic; haut: number; de: number; x: number };
type S = Socle & { r: R; pool: Topic[]; balles: Ballon[]; prochain: number; suivant: Topic[]; score: Score; sauves: number[] };
export type ReceptionChoice = { sauve: number } | { attaque: true };
export type ReceptionView = { round: number; rounds: number; score: Score; balles: (Sujet & { id: number; cote: 0 | 1; /** Échanges avant le sol. */ haut: number; de: number; x: number })[]; attaque: Sujet; points: { sol: number; releve: number; rattrape: number }; plein: boolean; sauves: number[] };
/** Un camp n'a jamais plus de ballons en l'air que de bras. */
const plein = (s: S, t: number) => s.balles.filter((b) => b.cote === t).length >= Math.max(2, membres(s, t).length);

export const reception = jeu<S, ReceptionChoice, ReceptionView, R>({
  rules: Rules, variants: ["classique", "balles-rapides"], seats: { min: 2, max: 18, fill: 6 }, teams: 2,
  setup(o, r, b) { const pool = tire(o.topics, Math.max(6, o.topics.length), r); return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pool, balles: [], prochain: 1, suivant: o.seats.map(() => r.pick(pool)), score: [0, 0], sauves: o.seats.map(() => 0) }; },
  check(s, i, raw) { if (vrai(raw, "attaque")) return { attaque: true }; const id = entier(raw, "sauve", 1, 1e6), b = s.balles.find((x) => x.id === id); if (!b || b.cote !== s.equipe[i]) throw new RuleError("pas-ton-ballon"); return { sauve: id }; },
  demand(s, i, c) { if ("attaque" in c) return { topic: s.suivant[i]!.id, difficulty: cran(s.base) }; const b = s.balles.find((x) => x.id === c.sauve)!; return { topic: b.topic.id, difficulty: cran(s.base, b.haut <= 1 ? -1 : 0) }; },
  bot(s, i, r) { const l = s.balles.filter((b) => b.cote === s.equipe[i]), bas = l.filter((b) => b.haut <= 1); if (bas.length && r.next() < 0.7) return { sauve: r.pick(bas).id }; if (l.length && r.next() < 0.35) return { sauve: r.pick(l).id }; return { attaque: true }; },
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, r, ev) {
    const pris = new Set<number>();
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s, ...("sauve" in c.c ? { n: c.c.sauve } : {}) });
    for (const c of coups) {
      if (!c.ok || !("sauve" in c.c)) continue;
      const id = c.c.sauve, b = s.balles.find((x) => x.id === id)!; s.apport[c.s]! += part(1, c); if (pris.has(id)) { ev.push({ k: "a-deux", s: c.s, n: id }); continue; }
      const bas = b.haut <= 1, n = bas ? s.r.rattrape : s.r.releve; pris.add(id); s.score[b.cote] += n; s.sauves[c.s]!++; s.apport[c.s]! += 10 * n; ev.push({ k: bas ? "rattrape" : "releve", s: c.s, t: id, n });
    }
    s.balles = s.balles.filter((b) => !pris.has(b.id));
    // ce que personne n'a relevé descend d'un cran ; au sol, l'attaquant marque
    for (const b of s.balles) { b.haut--; if (b.haut <= 0) { s.score[1 - b.cote]! += s.r.sol; s.apport[b.de]! += 10 * s.r.sol; ev.push({ k: "sol", s: b.de, t: b.id, n: s.r.sol }); } }
    s.balles = s.balles.filter((b) => b.haut > 0);
    for (const c of coups) {
      if (!c.ok || !("attaque" in c.c)) continue;
      const u = (1 - s.equipe[c.s]!) as 0 | 1; s.apport[c.s]! += part(1, c); if (plein(s, u)) { ev.push({ k: "renvoye", s: c.s }); continue; }
      const id = s.prochain++; s.balles.push({ id, cote: u, topic: s.suivant[c.s]!, haut: s.variant === "balles-rapides" && id % 3 === 0 ? 1 : 2, de: c.s, x: r.int(0, 4) }); ev.push({ k: "envoie", s: c.s, t: id });
    }
  },
  suite(s, r) { s.suivant = s.suivant.map(() => r.pick(s.pool)); },
  bilan(s) { return bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.sauves[i]! >= 3 }); },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, score: [...s.score], balles: s.balles.map((b) => ({ id: b.id, cote: b.cote, haut: b.haut, de: b.de, x: b.x, topic: b.topic.label, subject: b.topic.subject })), attaque: i === null ? { topic: "", subject: "" } : { topic: s.suivant[i]!.label, subject: s.suivant[i]!.subject }, points: { sol: s.r.sol, releve: s.r.releve, rattrape: s.r.rattrape }, plein: i !== null && plein(s, 1 - s.equipe[i]!), sauves: [...s.sauves] }),
});
