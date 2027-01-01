/**
 * Le Pari intellectuel. Avant de répondre, on dit combien on réussira.
 *
 * Une donne s'ouvre par une annonce : un nombre, et des jetons pris sur une réserve qui doit durer toute la
 * partie. Suivent trois questions (deux en partie courte). La bonne réponse qui atteint l'annonce multiplie
 * les jetons ; chaque réussite en plus rend la mise une fois. Une annonce manquée ne rapporte rien et ne
 * coûte rien de plus. Rien ne se gagne jamais sur un raté : on ne peut donc pas annoncer zéro.
 */
import { clamp, drawTopics, levelOf, type Topic } from "../moteur";
import { bilan, mode, nombre, premier, sujet, z, type Base, type Sujet } from "./commun";
import { VALEURS } from "./listes";

const Rules = z.object({ donnes: z.int().min(1).max(6).default(4), shortDonnes: z.int().min(1).max(4).default(3), jetons: z.int().min(1).max(6).default(3), hardi: z.int().min(0).max(6).default(1) });
type R = z.infer<typeof Rules>;
type Main = { reserve: number; dit: number | null; mise: number; faits: number; pts: number; tenues: number };
export type PariState = Base & { r: R; taille: number; donnes: number; topics: Topic[]; m: Main[] };
export type PariChoice = { dit: number; mise: number } | { t: number };
export type PariView = { annonce: boolean; donne: number; donnes: number; tour: number; taille: number; sujets: Sujet[]; valeurs: readonly number[]; reserve: number; maxMise: number; joueurs: { dit: number | null; mise: number; faits: number; pts: number; tenues: number }[] };
const donne = (s: PariState) => Math.floor((s.round - 1) / (s.taille + 1)), tour = (s: PariState) => (s.round - 1) % (s.taille + 1);
const MAX = 5;
/** On garde au moins un jeton pour chaque donne à venir. */
const maxMise = (s: PariState, i: number) => clamp(s.m[i]!.reserve - (s.donnes - donne(s) - 1), 1, MAX);
const sujets = (s: PariState) => [0, 1, 2].map((k) => s.topics[(s.round * 3 + k) % s.topics.length]!);
/** Ce que rapporte une donne : l'annonce atteinte, puis la mise pour chaque réussite en plus. */
export const rapport = (taille: number, dit: number, faits: number, mise: number) => (faits < dit ? 0 : VALEURS[taille]![dit]! * mise + (faits - dit) * mise);

export const pari = mode<PariState, PariChoice, PariView, R>({
  rules: Rules, variants: ["classique", "silence"], seats: { min: 1, max: 24, fill: 3 },
  setup(o, r, b) {
    const taille = o.short ? 2 : 3, donnes = o.short ? o.rules.shortDonnes : o.rules.donnes;
    return { ...b, r: o.rules, taille, donnes, rounds: (taille + 1) * donnes, topics: drawTopics(o.topics, Math.max(3, Math.min(12, o.topics.length)), r), m: o.seats.map(() => ({ reserve: o.rules.jetons * donnes, dit: null, mise: 0, faits: 0, pts: 0, tenues: 0 })) };
  },
  quiz: (s) => tour(s) > 0,
  check: (s, i, raw) => (tour(s) ? { t: nombre(raw, "t", 0, 2) } : { dit: nombre(raw, "dit", 1, s.taille), mise: nombre(raw, "mise", 1, maxMise(s, i)) }),
  demand: (s, _i, c) => ("t" in c ? { topic: sujets(s)[c.t]!.id, difficulty: levelOf(s.base - 1 + c.t) } : null),
  bot(s, i, r) {
    if (tour(s)) return { t: r.next() < s.ia[i]! - 0.4 ? 2 : r.int(0, 1) };
    return { dit: clamp(Math.round((s.ia[i]! + (r.next() - 0.5) * 0.4) * s.taille), 1, s.taille), mise: clamp(r.int(s.r.jetons - 1, s.r.jetons + 1), 1, maxMise(s, i)) };
  },
  play(s, coups, _r, ev, last) {
    for (const { seat, c } of coups) {
      const me = s.m[seat]!; if ("t" in c) { me.faits++; me.pts += c.t * s.r.hardi; ev.push({ k: "reussi", s: seat, n: me.faits });
        if (me.dit !== null && me.faits >= me.dit) { const juste = me.faits === me.dit, n = rapport(s.taille, me.dit, me.faits, me.mise) - (juste ? 0 : rapport(s.taille, me.dit, me.faits - 1, me.mise)); me.pts += n; if (juste) me.tenues++; ev.push({ k: juste ? "tenu" : "depasse", s: seat, n, t: me.dit }); }
        continue;
      }
      me.dit = c.dit; me.mise = c.mise; me.reserve -= c.mise; ev.push({ k: "annonce", s: seat, n: c.dit, t: c.mise, ...(s.variant === "silence" ? { to: [seat] } : {}) });
    }
    if (tour(s) === s.taille) for (const [i, me] of s.m.entries()) {
      if (me.dit !== null && me.faits < me.dit) ev.push({ k: "manque", s: i, n: 0, t: me.dit });
      me.dit = null; me.mise = 0; me.faits = 0;
    }
    if (!last) return null; const pts = s.m.map((x) => x.pts); return bilan(s, { reason: "paris-regles", won: premier(pts), scores: pts });
  },
  view(s, i) {
    const cache = (k: number) => s.variant === "silence" && !s.over && k !== i;
    return { annonce: tour(s) === 0, donne: donne(s) + 1, donnes: s.donnes, tour: tour(s), taille: s.taille, sujets: sujets(s).map(sujet), valeurs: VALEURS[s.taille]!, reserve: i === null ? 0 : s.m[i]!.reserve, maxMise: i === null ? 0 : maxMise(s, i), joueurs: s.m.map((x, k) => ({ dit: cache(k) ? null : x.dit, mise: cache(k) ? 0 : x.mise, faits: cache(k) ? 0 : x.faits, pts: x.pts, tenues: x.tenues })) };
  },
});
