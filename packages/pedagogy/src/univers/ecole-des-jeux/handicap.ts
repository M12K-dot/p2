/**
 * Le Match à handicap. L'un partage, l'autre choisit : l'équilibre vient des joueurs eux-mêmes.
 *
 * Quatre avantages sont posés à chaque manche. Le camp qui coupe les répartit en deux lots ; l'autre prend
 * celui qu'il préfère. Couper de travers, c'est offrir le bon côté. Pendant qu'un camp décide, l'autre
 * s'échauffe sur le sujet et gagne de l'élan. Puis les deux répondent, chacun avec ses conditions. Avance,
 * élan et filet ne comptent qu'avec au moins une bonne réponse du camp.
 */
import { RuleError, drawTopics, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { bilan, majorite, mode, moyenne, nombre, plus, range, sujet, z, type Base, type Sujet } from "./commun";
import { AVANTAGES, type Avantage } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(8).default(4), shortRounds: z.int().min(2).max(5).default(2), points: z.int().min(5).max(60).default(20), avance: z.int().min(0).max(30).default(5), dur: z.int().min(0).max(40).default(9), facile: z.int().min(0).max(2).default(1), filet: z.int().min(0).max(100).default(80), elan: z.int().min(0).max(20).default(3), temps: z.int().min(20).max(180).default(75), bonusTemps: z.int().min(0).max(30).default(5),
});
type R = z.infer<typeof Rules>;
export type HandicapPhase = "partage" | "choix" | "match";
/** À partir de là, une réponse est à moitié juste. */
type Passe = { lots: [Avantage[], Avantage[]]; points: [number, number] };
type S = Base & { r: R; phase: HandicapPhase; equipe: number[]; coupeur: 0 | 1; pose: Avantage[]; coupe: boolean[]; pris: number | null; elan: [number, number]; total: [number, number]; sujets: Topic[]; passe: Passe[] };
export type HandicapChoice = { coupe: boolean[] } | { lot: 0 | 1 } | { echauffe: true } | { niveau: 1 | 2 };
export type HandicapView = {
  phase: HandicapPhase; round: number; rounds: number; mine: number | null; coupeur: 0 | 1; pose: Avantage[]; lots: [Avantage[], Avantage[]] | null; miens: Avantage[] | null; leurs: Avantage[] | null; elan: [number, number]; total: [number, number]; sujet: Sujet; points: number; passe: Passe[]; bareme: { avance: number; dur: number; filet: number; elan: number; temps: number; bonusTemps: number };
};
const lots = (s: S): [Avantage[], Avantage[]] => [s.pose.filter((_, i) => s.coupe[i]), s.pose.filter((_, i) => !s.coupe[i])];
const du = (s: S, c: number): Avantage[] => { const l = lots(s), chooser = 1 - s.coupeur; return s.pris === null ? [] : c === chooser ? l[s.pris]! : l[1 - s.pris]!; };

export const handicap = mode<S, HandicapChoice, HandicapView, R>({
  rules: Rules, variants: ["classique", "cinq-avantages"], seats: { min: 1, max: 20, fill: 2 }, teams: 2, tunable: ["rounds", "shortRounds", "avance", "dur", "filet", "elan", "niveau"],
  setup(o, r, base) { const rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...base, rounds, r: o.rules, phase: "partage", equipe: o.seats.map((x) => x.team), coupeur: r.int(0, 1) as 0 | 1, pose: r.shuffle(AVANTAGES).slice(0, o.variant === "cinq-avantages" ? 5 : 4), coupe: [], pris: null, elan: [0, 0], total: [0, 0], sujets: drawTopics(o.topics, rounds, r), passe: [] }; },
  check(s, i, raw) {
    const cuts = s.equipe[i] === s.coupeur;
    if (s.phase === "match") return { niveau: nombre(raw, "niveau", 1, 2) as 1 | 2 };
    if (s.phase === "partage" && cuts) { const c = field(raw, "coupe"); if (!Array.isArray(c) || c.length !== s.pose.length || c.some((x) => typeof x !== "boolean")) throw new RuleError("invalide"); if (c.every(Boolean) || !c.some(Boolean)) throw new RuleError("lot-vide"); return { coupe: c as boolean[] }; }
    if (s.phase === "choix" && !cuts) return { lot: nombre(raw, "lot", 0, 1) as 0 | 1 };
    if (field(raw, "echauffe") !== true) throw new RuleError("invalide"); return { echauffe: true };
  },
  demand(s, i, c) {
    const topic = s.sujets[s.round - 1]!.id;
    if ("echauffe" in c) return { topic, difficulty: 1 };
    if (!("niveau" in c)) return null;
    const own = du(s, s.equipe[i]!); return { topic, difficulty: plus(plus(s.base, c.niveau - 1), (own.includes("dur") ? 1 : 0) - (own.includes("facile") ? s.r.facile : 0)) };
  },
  meneur: (s, i) => s.equipe[i]!,
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), a = t.esprit.a, cuts = v.mine === v.coupeur, value = (x: Avantage) => ({ avance: v.bareme.avance, facile: 4 * (1.2 - a) + 1, dur: a * v.bareme.dur - (1 - a) * 6, filet: (1.1 - a) * v.points * (v.bareme.filet / 400), indice: 2.5, temps: v.bareme.bonusTemps * 0.6 })[x], sum = (l: readonly Avantage[]) => l.reduce((n, x) => n + value(x), 0);
    if (v.phase === "match") return { niveau: a + k.audace * 0.25 > 0.85 ? 2 : 1 };
    if (v.phase === "partage" && cuts) {
      // il cherche la coupe la plus égale ; un hésitant se contente d'une coupe approchante
      const all = range(2 ** v.pose.length - 2).map((m) => v.pose.map((_, i) => ((m + 1) >> i) % 2 === 1)), gap = (c: boolean[]) => Math.abs(sum(v.pose.filter((_, i) => c[i])) - sum(v.pose.filter((_, i) => !c[i])));
      return { coupe: all.sort((x, y) => gap(x) - gap(y))[t.r.int(0, [4, 2, 0][t.esprit.n - 1]!)]! };
    }
    if (v.phase === "choix" && !cuts) return { lot: sum(v.lots![0]) >= sum(v.lots![1]) ? 0 : 1 };
    return { echauffe: true };
  },
  resolve(s, moves, r, ev) {
    const of = (c: number) => moves.filter((m) => s.equipe[m.seat] === c && m.choice), warm = (c: 0 | 1) => { const w = of(c).filter((m) => "echauffe" in m.choice!); if (w.length && moyenne(w.map((m) => m.score)) >= 0.6) { s.elan[c] += s.r.elan; ev.push({ k: "elan", t: c, n: s.r.elan }); } };
    if (s.phase === "partage") {
      const cuts = of(s.coupeur).flatMap((m) => ("coupe" in m.choice! ? [m.choice.coupe] : []));
      s.coupe = s.pose.map((_, i) => (cuts.length ? cuts.filter((c) => c[i]).length * 2 > cuts.length : i % 2 === 0)); if (s.coupe.every(Boolean) || !s.coupe.some(Boolean)) s.coupe = s.pose.map((_, i) => i % 2 === 0);
      warm((1 - s.coupeur) as 0 | 1); ev.push({ k: "coupe", t: s.coupeur }); s.phase = "choix"; return null;
    }
    if (s.phase === "choix") {
      const chooser = (1 - s.coupeur) as 0 | 1; s.pris = majorite(of(chooser).flatMap((m) => ("lot" in m.choice! ? [m.choice.lot] : [])), [0, 1]); warm(s.coupeur); ev.push({ k: "prend", t: chooser, n: s.pris }); s.phase = "match"; return null;
    }
    const pts = [0, 1].map((c) => {
      const own = du(s, c), who = of(c); if (!who.length) return 0;
      const each = who.map((m) => { const lvl = (m.choice as { niveau: 1 | 2 }).niveau, P = s.r.points * (lvl === 2 ? 1.35 : 1) + (own.includes("dur") ? s.r.dur : 0), q = own.includes("indice") ? m.score : m.strength; return (m.score >= 0.6 ? P * q + (own.includes("temps") && (m.ms === undefined || m.ms <= s.r.temps * 1000) ? s.r.bonusTemps : 0) : 0); }), juste = who.some(hit);
      // avance, élan et filet s'ajoutent à une réussite du camp : ils ne rapportent rien à eux seuls
      const filet = juste && own.includes("filet") ? ((s.r.points + (own.includes("dur") ? s.r.dur : 0)) * s.r.filet) / 100 : 0;
      return Math.round(Math.max(moyenne(each), filet) + (juste ? (own.includes("avance") ? s.r.avance : 0) + s.elan[c as 0 | 1] : 0));
    }) as [number, number];
    pts.forEach((n, t) => { s.total[t as 0 | 1] += n; ev.push({ k: "points", t, n }); }); ev.push(pts[0] === pts[1] ? { k: "manche-nulle" } : { k: "manche", t: pts[0] > pts[1] ? 0 : 1 });
    s.passe.push({ lots: [du(s, 0), du(s, 1)], points: pts });
    if (s.round >= s.rounds) {
      const T = s.total, m = [0, 1].map((c) => s.passe.filter((p) => p.points[c]! > p.points[1 - c]!).length), best = T[0] !== T[1] ? (T[0] > T[1] ? 0 : 1) : m[0]! !== m[1]! ? (m[0]! > m[1]! ? 0 : 1) : null;
      return bilan(s, { reason: best === null ? "egalite" : `camp-${best}`, scores: s.equipe.map((c) => T[c as 0 | 1]), won: (i) => best !== null && s.equipe[i] === best && T[best] > 0, ordre: s.equipe.map((c) => (best === null || c === best ? 1 : 2)) });
    }
    s.round++; s.phase = "partage"; s.coupeur = (1 - s.coupeur) as 0 | 1; s.pose = r.shuffle(AVANTAGES).slice(0, s.pose.length); s.coupe = []; s.pris = null; s.elan = [0, 0]; return null;
  },
  view(s, i) {
    const mine = i === null ? null : s.equipe[i]!;
    return { phase: s.phase, round: s.round, rounds: s.rounds, mine, coupeur: s.coupeur, pose: s.pose, lots: s.phase === "partage" ? null : lots(s), miens: s.phase === "match" && mine !== null ? du(s, mine) : null, leurs: s.phase === "match" && mine !== null ? du(s, 1 - mine) : null, elan: s.elan, total: s.total, sujet: sujet(s.sujets[s.round - 1]!), points: s.r.points, passe: s.passe, bareme: { avance: s.r.avance, dur: s.r.dur, filet: s.r.filet, elan: s.r.elan, temps: s.r.temps, bonusTemps: s.r.bonusTemps } };
  },
});
