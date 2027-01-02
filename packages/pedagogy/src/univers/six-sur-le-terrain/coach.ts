/**
 * Le Coach. Dans chaque équipe, quelqu'un s'assoit au bord du terrain : il ne répond pas, il conseille.
 *
 * Le mur d'en face a trois couloirs, un ouvert à trois points, un entrouvert à deux, un fermé à un. Les joueurs ne
 * le voient pas. Le coach, lui, a deux notes sûres, et c'est en les croisant qu'il trouve le couloir ouvert. Il
 * montre un couloir, et donne sa confiance à un joueur, dont la balle comptera double. Les joueurs voient son
 * geste, choisissent leur couloir, et répondent. Chacun passe au banc à son tour. Un élève seul joue la première
 * moitié, puis coache des guerriers : ils ne suivent qu'un conseil qui tombe juste.
 */
import { RuleError, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilanMatch, cran, entier, jeu, membres, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(4).max(12).default(8), ouvert: z.int().min(2).max(6).default(3), moyen: z.int().min(1).max(5).default(2), ferme: z.int().min(0).max(4).default(1), confiance: z.int().min(1).max(4).default(2) });
type R = z.infer<typeof Rules>;
/** `moins` : le couloir a est moins gardé que le b. `pas` : le couloir a n'est pas le plus ouvert. */
export type Note = { k: "moins"; a: number; b: number } | { k: "pas"; a: number };
/** `mur[c]` : 0 ouvert, 1 entrouvert, 2 fermé. */
type S = Socle & { r: R; pool: Topic[]; couloirs: Topic[]; mur: [number[], number[]]; notes: [Note[], Note[]]; score: Score; hier: ({ couloir: number; juste: boolean } | null)[]; conseils: number[]; murHier?: [number[], number[]] };
export type CoachChoice = { couloir: number; confiance: number } | { couloir: number };
export type CoachView = { round: number; rounds: number; score: Score; role: "coach" | "joueur" | null; coachs: [number, number]; couloirs: Sujet[]; notes: Note[]; vaut: [number, number, number]; fois: number; joueurs: { bien: number; faits: number }[]; /** Le mur de l'échange d'avant, des deux côtés, et le conseil donné. */ hier: { mur: [number[], number[]]; conseils: (number | null)[] } | null; relais: number };
const TOUR = 2;
/** Qui est au banc : les élèves de l'équipe, deux échanges chacun ; un élève seul n'y va qu'à la mi-temps. */
export function coachDe(s: Pick<S, "equipe" | "eleves" | "round" | "rounds">, t: number): number {
  const l = membres(s, t), e = l.filter((i) => s.eleves[i]), tour = Math.floor((s.round - 1) / TOUR);
  if (!l.length) return -1; if (!e.length) return l[l.length - 1]!; if (e.length === 1) return s.round > Math.ceil(s.rounds / 2) || l.length === 1 ? e[0]! : l.filter((i) => i !== e[0]).at(-1)!;
  return e[tour % e.length]!;
}
/** Deux notes vraies qui, croisées, ne laissent qu'un couloir ouvert possible. */
function notes(mur: readonly number[], r: Rng): Note[] {
  const o = mur.indexOf(0), [x, y] = r.shuffle(suite(3).filter((c) => c !== o)) as [number, number], vrai: Note[][] = [[{ k: "pas", a: x }, { k: "pas", a: y }], [{ k: "moins", a: o, b: x }, { k: "pas", a: y }], [{ k: "moins", a: o, b: x }, { k: "moins", a: o, b: y }], [{ k: "pas", a: x }, mur[x]! < mur[y]! ? { k: "moins", a: x, b: y } : { k: "moins", a: o, b: y }]];
  return r.shuffle(r.pick(vrai));
}
const dresse = (r: Rng): [number[], number[]] => [r.shuffle([0, 1, 2]), r.shuffle([0, 1, 2])];
/** Un élève qui coache sans autre élève à côté de lui : ses guerriers ne suivent qu'un bon conseil. */
const seulAuBanc = (s: S, t: number) => { const c = coachDe(s, t); return c >= 0 && !!s.eleves[c] && !membres(s, t).some((i) => i !== c && s.eleves[i]); };

export const coach = jeu<S, CoachChoice, CoachView, R>({
  rules: Rules, variants: ["classique", "sans-confiance"], seats: { min: 2, max: 24, fill: 8 }, teams: 2,
  // le coach ne répond pas : s'il est le seul élève, sa réussite, c'est son conseil (voir `joue`)
  camp: (s, i) => (seulAuBanc(s, s.equipe[i]!) ? null : s.equipe[i]!),
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  setup(o, r, b) { const pool = tire(o.topics, Math.max(3, o.topics.length), r), mur = dresse(r); return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pool, couloirs: pool.slice(0, 3), mur, notes: [notes(mur[1], r), notes(mur[0], r)], score: [0, 0], hier: [null, null], conseils: o.seats.map(() => 0) }; },
  check(s, i, raw) {
    const t = s.equipe[i]!, couloir = entier(raw, "couloir", 0, 2); if (coachDe(s, t) !== i) return { couloir };
    const confiance = entier(raw, "confiance", 0, s.equipe.length - 1); if (s.equipe[confiance] !== t || (confiance === i && membres(s, t).length > 1)) throw new RuleError("pas-ton-joueur"); return { couloir, confiance };
  },
  demand: (s, _i, c) => ("confiance" in c ? null : { topic: s.couloirs[c.couloir]!.id, difficulty: cran(s.base) }),
  bot(s, i, r) {
    const t = s.equipe[i]! as 0 | 1, u = 1 - t, c = coachDe(s, t), ouvert = s.mur[u]!.indexOf(0), dit = new Rngc(s, t).next() < 0.8 ? ouvert : (ouvert + 1) % 3;
    if (c !== i) return { couloir: !s.eleves[c] && r.next() < 0.75 ? dit : r.int(0, 2) };
    const l = membres(s, t).filter((x) => x !== i); return { couloir: dit, confiance: l.length ? [...l].sort((a, b) => s.bien[b]! - s.bien[a]! || a - b)[0]! : i };
  },
  joue(s, coups, _r, ev) {
    const mur = s.mur.map((l) => [...l]) as [number[], number[]], dits: S["hier"] = [null, null];
    for (const t of [0, 1] as const) {
      const u = 1 - t, c = coachDe(s, t), k = coups.find((x) => x.s === c), dit = k && "confiance" in k.c ? k.c : null, vaut = [s.r.ouvert, s.r.moyen, s.r.ferme], juste = !!dit && mur[u]![dit.couloir] === 0;
      if (dit) { dits[t] = { couloir: dit.couloir, juste }; ev.push({ k: juste ? "bon-conseil" : "conseil", s: c, t: dit.couloir, o: dit.confiance }); if (juste) s.conseils[c]!++; }
      if (seulAuBanc(s, t) && !juste) { ev.push({ k: "sans-conseil", s: c, to: [c] }); continue; }
      for (const x of coups) {
        if (s.equipe[x.s] !== t || "confiance" in x.c) continue; if (!x.ok) { ev.push({ k: "rate", s: x.s }); continue; }
        const g = mur[u]![x.c.couloir]!, double = s.variant !== "sans-confiance" && dit?.confiance === x.s, n = vaut[g]! * (double ? s.r.confiance : 1);
        s.score[t] += n; s.apport[x.s]! += part(n, x); if (dit?.couloir === x.c.couloir) s.apport[c]! += 5; if (n) ev.push({ k: double ? "confiance" : g === 0 ? "ouvert" : g === 1 ? "entrouvert" : "ferme", s: x.s, t: x.c.couloir, n }); else ev.push({ k: "mur", s: x.s, t: x.c.couloir });
      }
      if (juste) s.apport[c]! += 15;
    }
    s.hier = dits; s.murHier = mur;
  },
  suite(s, r) { s.mur = dresse(r); s.notes = [notes(s.mur[1], r), notes(s.mur[0], r)]; if (s.round % 3 === 1) s.couloirs = tire(s.pool, 3, r); },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne", exploit: (i) => s.conseils[i]! >= 2 || s.apport[i]! === Math.max(...membres(s, s.equipe[i]!).map((k) => s.apport[k]!)) }),
  view(s, i) {
    const t = i === null ? 0 : s.equipe[i]! as 0 | 1, c = i === null ? -1 : coachDe(s, t), role = i === null ? null : c === i ? "coach" : "joueur";
    return { round: s.round, rounds: s.rounds, score: [...s.score], role, coachs: [coachDe(s, 0), coachDe(s, 1)], couloirs: s.couloirs.map(sujet), notes: role === "coach" ? s.notes[t] : [], vaut: [s.r.ouvert, s.r.moyen, s.r.ferme], fois: s.variant === "sans-confiance" ? 1 : s.r.confiance, joueurs: s.bien.map((bien, k) => ({ bien, faits: s.faits[k]! })), hier: s.murHier ? { mur: s.murHier, conseils: s.hier.map((x) => x?.couloir ?? null) } : null, relais: i === null ? 0 : Math.max(0, suite(s.rounds - s.round + 1).findIndex((k) => coachDe({ ...s, round: s.round + k }, t) === i)) };
  },
});
/** Le coach guerrier et ses joueurs lisent le même conseil : il sort du même tirage. */
class Rngc { constructor(private s: S, private t: number) {} next() { const x = Math.sin((this.s.round * 31 + this.t * 17 + this.s.mur[0].join("").length + this.s.mur[this.t as 0 | 1].reduce((a, b, k) => a + b * (k + 3), 0)) * 12.9898) * 43758.5453; return x - Math.floor(x); } }
