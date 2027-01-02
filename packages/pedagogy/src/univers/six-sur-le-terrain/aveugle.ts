/**
 * Le Passe aveugle. L'un lit l'énoncé, l'autre pas ; entre les deux, seulement des signes.
 *
 * Chaque échange a deux temps, et chacun tient les deux rôles à la fois. D'abord, je lis un énoncé et ses quatre
 * réponses, je trouve la bonne, et je la décris à mon partenaire avec un ou deux signes de la liste. Ma question
 * de cours décide si ma voix porte : ratée, aucun signe ne part. Ensuite, devant ses quatre réponses à lui, sans
 * l'énoncé, chacun frappe celle que les signes lui montrent. Juste : trois points, quatre si un seul signe a
 * suffi. Puis l'énoncé et la bonne réponse sont montrés aux deux.
 */
import { RuleError, field, type Enonce } from "../moteur";
import type { Rng } from "../../rng";
import { bilanCamps, cran, entier, jeu, part, suite, z, type Socle } from "./commun";
import { SIGNES, restent, utiles, type Signe } from "./listes";

const Rules = z.object({ echanges: z.int().min(3).max(8).default(5), shortEchanges: z.int().min(2).max(6).default(3), juste: z.int().min(1).max(6).default(3), seul: z.int().min(0).max(4).default(1), seuil: z.number().min(0.2).max(1).default(0.5), seuilDeux: z.number().min(0.2).max(1).default(0.6) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; cartes: Carte[]; signes: (Signe[] | null)[]; points: number[]; echanges: number; hier: { lu: number; donne: number | null; bon: number; signes: Signe[] }[]; buts: number[]; justes: number[] };
export type AveugleChoice = { signes: Signe[] } | { frappe: number };
/** Un énoncé et le titre de son sujet, seul montré à l'écran. */
type Carte = Enonce & { titre: string };
type Montre = { texte: string; subject: string; topic: string; reponses: string[] };
export type AveugleView = {
  round: number; rounds: number; phase: "signes" | "frappe"; echange: number; echanges: number; autre: number | null; but: number; paires: { points: number; but: number; sieges: number[] }[]; mienne: number | null; points: { juste: number; seul: number };
  /** Temps des signes : ce que je lis, et les signes qui peuvent aider. */ lis: Montre | null; permis: Signe[];
  /** Temps de la frappe : ses réponses, sans l'énoncé, et les signes reçus ; null : sa voix n'a pas porté. */ devant: { subject: string; reponses: string[] } | null; recus: Signe[] | null;
  /** L'échange d'avant, tout montré : ce que j'ai frappé, et ce que mon partenaire a frappé. */ hier: (Montre & { par: number; donne: number | null; bon: number; signes: Signe[] })[];
};
const paire = (i: number) => Math.floor(i / 2), autre = (i: number) => i ^ 1;
const phase = (s: S) => (s.round % 2 ? "signes" : "frappe"), echange = (s: S) => Math.ceil(s.round / 2);
/** L'énoncé que lit le siège `i` à cet échange ; seul sans partenaire, il lit le sien. */
const lu = (s: S, i: number, e = echange(s)) => (e - 1) * s.equipe.length + i;
const devant = (s: S, i: number) => (autre(i) < s.equipe.length ? autre(i) : i);
const montre = (c: Carte): Montre => ({ texte: c.texte, subject: c.subject, topic: c.titre, reponses: [...c.reponses] });
/** Les meilleurs signes pour cette réponse : ceux qui laissent le moins de doute. */
function bonsSignes(c: Enonce, r: Rng): Signe[] {
  const l = utiles(c.reponses).filter((x) => restent(c.reponses, [x])[c.bon]), n = (q: Signe[]) => restent(c.reponses, q).filter(Boolean).length;
  const paires = l.flatMap((a, i) => [[a], ...l.slice(i + 1).map((b) => [a, b])]).sort((a, b) => n(a) - n(b) || a.length - b.length); if (!paires.length) return [];
  const top = n(paires[0]!); return r.pick(paires.filter((q) => n(q) === top && q.length === paires[0]!.length));
}

export const aveugle = jeu<S, AveugleChoice, AveugleView, R>({
  rules: Rules, variants: ["classique", "un-seul-signe"], seats: { min: 1, max: 24, fill: 2 }, by: 2, room: (n) => n + (n % 2),
  camp: (_s, i) => paire(i),
  enonces: (o) => o.seats * (o.short ? o.rules.shortEchanges : o.rules.echanges),
  setup(o, _r, b) {
    const n = o.seats.length, e = o.short ? o.rules.shortEchanges : o.rules.echanges, cartes = (o.enonces ?? []).slice(0, n * e).map((x): Carte => ({ ...x, titre: o.topics.find((t) => t.id === x.topic)?.label ?? "" })); if (!cartes.length) throw new RuleError("sans-enonce");
    return { ...b, r: o.rules, rounds: 2 * e, echanges: e, cartes: suite(n * e).map((k) => cartes[k % cartes.length]!), signes: suite(n).map(() => null), points: suite(Math.ceil(n / 2)).map(() => 0), hier: [], buts: suite(Math.ceil(n / 2)).map((k) => Math.ceil(2 * e * o.rules.juste * (o.seats.filter((x, i) => !x.bot && paire(i) === k).length > 1 ? o.rules.seuilDeux : o.rules.seuil))), justes: suite(n).map(() => 0) };
  },
  check(s, i, raw) {
    if (phase(s) === "frappe") return { frappe: entier(raw, "frappe", 0, s.cartes[lu(s, devant(s, i))]!.reponses.length - 1) };
    const l = field(raw, "signes"), max = s.variant === "un-seul-signe" ? 1 : 2, permis = utiles(s.cartes[lu(s, i)]!.reponses);
    if (!Array.isArray(l) || !l.length || new Set(l).size !== l.length) throw new RuleError("invalide"); if (l.length > max) throw new RuleError("trop-de-signes");
    return { signes: l.map((x) => { const q = SIGNES.find((y) => y === x); if (!q || !permis.includes(q)) throw new RuleError("invalide"); return q; }) };
  },
  demand(s, i, c) { if ("frappe" in c) return null; return { topic: s.cartes[lu(s, i)]!.topic, difficulty: cran(s.base) }; },
  bot(s, i, r) {
    if (phase(s) === "frappe") { const d = devant(s, i), c = s.cartes[lu(s, d)]!, sg = s.signes[d] ?? [], l = restent(c.reponses, sg).flatMap((x, k) => (x ? [k] : [])); return { frappe: l.length ? r.pick(l) : r.int(0, c.reponses.length - 1) }; }
    const c = s.cartes[lu(s, i)]!, l = bonsSignes(c, r), u = utiles(c.reponses); return { signes: (l.length ? l : [u[0]!]).slice(0, s.variant === "un-seul-signe" ? 1 : 2) };
  },
  joue(s, coups, _r, ev) {
    const n = s.equipe.length;
    if (phase(s) === "signes") { s.signes = suite(n).map(() => null); for (const c of coups) if ("signes" in c.c) { if (!c.ok) { ev.push({ k: "rate", s: c.s }); continue; } s.signes[c.s] = c.c.signes; s.apport[c.s]! += part(1, c); ev.push({ k: "signe", s: c.s, o: devant(s, c.s), n: c.c.signes.length }); } return; }
    const juste = (c: (typeof coups)[number]) => "frappe" in c.c && c.c.frappe === s.cartes[lu(s, devant(s, c.s))]!.bon;
    // comme partout : un guerrier ne marque que si un élève de sa paire a touché juste au même tour
    const mene = new Set(coups.filter((c) => s.eleves[c.s] && juste(c)).map((c) => paire(c.s))), tenu = (i: number) => !s.eleves[i] && s.eleves.some((e, k) => e && paire(k) === paire(i)) && !mene.has(paire(i));
    s.hier = suite(n).map((i) => { const d = devant(s, i), c = coups.find((x) => x.s === i); return { lu: lu(s, d), donne: c && "frappe" in c.c ? c.c.frappe : null, bon: s.cartes[lu(s, d)]!.bon, signes: s.signes[d] ?? [] }; });
    for (const c of coups) {
      if (!juste(c)) { ev.push({ k: "a-cote", s: c.s }); continue; } if (tenu(c.s)) { ev.push({ k: "attend", s: c.s }); continue; }
      const g = devant(s, c.s), sg = s.signes[g], v = s.r.juste + (sg?.length === 1 ? s.r.seul : 0); s.points[paire(c.s)]! += v; s.justes[c.s]!++; s.apport[c.s]! += 10 * v; if (sg && g !== c.s) s.apport[g]! += 10; ev.push({ k: "touche", s: c.s, o: g, n: v, t: paire(c.s) });
    }
  },
  bilan(s) { const camps = s.points.map((_, k) => [2 * k, 2 * k + 1].filter((i) => i < s.equipe.length)), ok = s.points.some((p, k) => p >= s.buts[k]!); return bilanCamps(s, { reason: ok ? "bien-guides" : "mal-entendus", camps, scores: s.points.map((p) => [p]), won: (_rang, k) => s.points[k]! >= s.buts[k]!, exploit: (i) => s.justes[i] === s.echanges }); },
  view(s, i) {
    const p = phase(s), moi = i !== null, d = moi ? devant(s, i) : 0, vu = (x: S["hier"][number], par: number) => ({ ...montre(s.cartes[x.lu]!), par, donne: x.donne, bon: x.bon, signes: x.signes });
    return {
      round: s.round, rounds: s.rounds, phase: p, echange: echange(s), echanges: s.echanges, autre: moi && autre(i) < s.equipe.length ? autre(i) : null, but: s.buts[moi ? paire(i) : 0]!, paires: s.points.map((points, k) => ({ points, but: s.buts[k]!, sieges: [2 * k, 2 * k + 1].filter((x) => x < s.equipe.length) })), mienne: moi ? paire(i) : null, points: { juste: s.r.juste, seul: s.r.seul },
      lis: moi && p === "signes" && !s.fini ? montre(s.cartes[lu(s, i)]!) : null, permis: moi && p === "signes" ? utiles(s.cartes[lu(s, i)]!.reponses) : [],
      devant: moi && p === "frappe" && !s.fini ? { subject: s.cartes[lu(s, d)]!.subject, reponses: [...s.cartes[lu(s, d)]!.reponses] } : null, recus: moi && p === "frappe" ? s.signes[d] ?? null : null,
      hier: moi && s.hier.length && (p === "signes" || s.fini) ? [...new Set([i, d])].map((k) => vu(s.hier[k]!, k)) : [],
    };
  },
});
