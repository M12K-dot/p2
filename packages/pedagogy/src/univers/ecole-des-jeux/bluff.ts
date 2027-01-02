/**
 * Le Bluff. Chacun tient une carte : une affirmation de cours, vraie ou fausse, et lui seul le sait.
 *
 * Trois temps par manche. On annonce sa carte « vraie » ou « fausse », en mentant si l'on veut. On enquête
 * sur la carte d'un autre : une épreuve réussie dit la vérité à soi seul. Enfin on rend son verdict : je le
 * crois, ou je l'accuse. Le bluff se perce par ses connaissances, par l'enquête ou en lisant le joueur.
 */
import { RuleError, hit, type Topic } from "../moteur";
import { dose, trait } from "./adversaires";
import { affirmations, autre, bilan, enonce, liste, mode, nombre, oui, range, z, type Affirmation, type Base, type Enonce } from "./commun";
import { ouvrir, releve, verser, type Caisse } from "./jetons";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(8).default(4), shortRounds: z.int().min(2).max(5).default(3),
  depart: z.int().min(30).max(300).default(60), miseMax: z.int().min(10).max(60).default(20), confiance: z.int().min(0).max(100).default(100), enquete: z.int().min(0).max(20).default(8),
});
type R = z.infer<typeof Rules>;
type Carte = Affirmation & { sujetId: string | null; annonce: { dit: boolean; mise: number } | null };
export type BluffPhase = "annonce" | "enquete" | "verdict";
type S = Base & { r: R; phase: BluffPhase; caisse: Caisse; paquet: Carte[]; cartes: Carte[]; su: Record<string, number[]>; passe: { mensonges: number; perces: number }[]; dernier: { seat: number; vrai: boolean; dit: boolean }[] };
/** `avis`, un par joueur : 1 je le crois, 0 je l'accuse, -1 je passe. `mise` porte sur `cible` ; les autres avis engagent le minimum. */
export type BluffChoice = { dit: boolean; mise: number } | { cible: number } | { avis: number[]; cible: number; mise: number };
export type BluffView = {
  phase: BluffPhase; round: number; rounds: number; miseMax: number; bourses: number[]; moi: { carte: Enonce; vrai: boolean; su: Record<number, boolean> } | null;
  cartes: { carte: Enonce; dit: boolean | null; mise: number }[]; passe: { mensonges: number; perces: number }[]; dernier: { seat: number; vrai: boolean; dit: boolean }[]; releve: { r: number; n: number; x: string }[];
};
const MIN = 5;
const pas = (max: number) => [5, Math.max(5, Math.round(max / 2 / 5) * 5), max];
const topicOf = (topics: readonly Topic[], a: Affirmation) => topics.find((t) => t.subject === a.subject && t.label === a.topic)?.id ?? topics.find((t) => t.subject === a.subject)?.id ?? null;

export const bluff = mode<S, BluffChoice, BluffView, R>({
  rules: Rules, variants: ["classique", "sans-filet"], seats: { min: 3, max: 8, fill: 4 }, tunable: ["rounds", "shortRounds", "miseMax", "niveau"],
  facts: (o) => o.seats * (o.short ? o.rules.shortRounds : o.rules.rounds),
  setup(o, r, base) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, n = o.seats.length;
    // à chaque manche, à peu près autant de cartes vraies que de fausses, réparties au hasard des sièges
    const faux = range(rounds).flatMap(() => r.shuffle(range(n).map((i) => i % 2 === 0))), paquet = affirmations(o.facts, rounds * n, r, (i) => faux[i]!).map((a) => ({ ...a, sujetId: topicOf(o.topics, a), annonce: null }));
    return { ...base, rounds, r: o.rules, phase: "annonce", caisse: ouvrir(o.seats.map(() => o.rules.depart)), paquet, cartes: paquet.slice(0, n).map((c) => ({ ...c })), su: {}, passe: o.seats.map(() => ({ mensonges: 0, perces: 0 })), dernier: [] };
  },
  check(s, i, raw) {
    const n = s.cartes.length;
    if (s.phase === "annonce") return { dit: oui(raw, "dit"), mise: nombre(raw, "mise", 0, s.r.miseMax) };
    if (s.phase === "enquete") return { cible: autre(raw, "cible", n, i) };
    const avis = liste(raw, "avis", n, -1, 1).map((x, j) => (j === i ? -1 : x)), cible = autre(raw, "cible", n, i);
    if (avis[cible] === -1) throw new RuleError("cible-sans-avis");
    return { avis, cible, mise: nombre(raw, "mise", 0, s.r.miseMax) };
  },
  demand: (s, _i, c) => (s.phase === "enquete" && "cible" in c ? { topic: s.cartes[c.cible]!.sujetId, difficulty: s.base } : null),
  verite: (s, key) => s.cartes[Number(key.split("/")[1])]!.vrai,
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), P = pas(v.miseMax), others = range(v.cartes.length).filter((j) => j !== t.me);
    if (v.phase === "annonce") {
      // mentir rapporte plus si l'on est cru ; un joueur mené s'y risque davantage
      const behind = v.bourses[t.me]! < Math.max(...v.bourses), lie = t.r.next() < k.bluff + (behind ? 0.1 : -0.05);
      return { dit: lie ? !v.moi!.vrai : v.moi!.vrai, mise: dose(5, v.miseMax, lie ? k.audace * 0.8 : 0.3 + k.audace * 0.6, 5) };
    }
    const croit = (j: number) => v.moi!.su[j] ?? t.sait(`${v.round}/${j}`);
    if (v.phase === "enquete") { const flou = others.filter((j) => croit(j) === null); return { cible: [...(flou.length ? flou : others)].sort((a, b) => v.cartes[b]!.mise - v.cartes[a]!.mise)[t.esprit.n === 1 ? 0 : t.r.int(0, Math.min(1, (flou.length || others.length) - 1))]! }; }
    // sûr de lui, il juge ; dans le doute, il se fie au passé du joueur ou passe son tour sur cette carte
    const louche = (j: number) => (v.round > 1 ? v.passe[j]!.mensonges / (v.round - 1) : 0.45) * 0.6 + k.mefiance * 0.4, avis = v.cartes.map((c, j) => { if (j === t.me) return -1; const x = croit(j); return x !== null ? Number(x === c.dit) : k.audace > 0.55 ? Number(louche(j) <= 0.5) : -1; });
    const cible = [...others].sort((a, b) => Number(v.moi!.su[b] !== undefined) - Number(v.moi!.su[a] !== undefined) || Number(croit(b) !== null) - Number(croit(a) !== null) || Number(avis[a] === 1) - Number(avis[b] === 1) || v.cartes[b]!.mise - v.cartes[a]!.mise)[0]!;
    if (avis[cible] === -1) avis[cible] = Number(louche(cible) <= 0.5);
    return { avis, cible, mise: v.moi!.su[cible] !== undefined ? P[2]! : croit(cible) !== null ? dose(5, v.miseMax, 0.3 + k.audace * 0.6, 5) : 5 };
  },
  resolve(s, moves, _r, ev) {
    const n = s.cartes.length;
    if (s.phase === "annonce") {
      for (const i of range(n)) { const c = moves.find((m) => m.seat === i)?.choice as { dit: boolean; mise: number } | null | undefined; s.cartes[i]!.annonce = c ? { dit: c.dit, mise: c.mise } : { dit: s.cartes[i]!.vrai, mise: 0 }; ev.push({ k: "annonce", s: i, x: s.cartes[i]!.annonce!.dit ? "vrai" : "faux", n: s.cartes[i]!.annonce!.mise }); }
      s.phase = "enquete"; return null;
    }
    if (s.phase === "enquete") {
      for (const m of moves) {
        if (!m.choice) continue; const j = (m.choice as { cible: number }).cible;
        ev.push({ k: "interroge", s: m.seat, o: j });
        if (hit(m)) { s.su[m.seat] = [...(s.su[m.seat] ?? []), j]; verser(s.caisse, s.round, null, m.seat, s.r.enquete, "enquete"); ev.push({ k: "decouvre", s: m.seat, o: j, x: s.cartes[j]!.vrai ? "vrai" : "faux", to: [m.seat] }); }
      }
      s.phase = "verdict"; return null;
    }
    const ment = (j: number) => s.cartes[j]!.annonce!.dit !== s.cartes[j]!.vrai, vise = new Set<number>();
    s.dernier = s.cartes.map((c, seat) => ({ seat, vrai: c.vrai, dit: c.annonce!.dit }));
    for (const j of range(n)) if (ment(j)) s.passe[j]!.mensonges++;
    for (const m of moves) {
      if (!m.choice || !("avis" in m.choice)) continue;
      const c = m.choice;
      for (const j of range(n)) {
        if (c.avis[j] === -1 || j === m.seat) continue; vise.add(j);
        const lie = ment(j), accuse = c.avis[j] === 0, risk = Math.min(j === c.cible ? c.mise : MIN, s.caisse.soldes[m.seat]!);
        if (accuse && lie) { const got = verser(s.caisse, s.round, j, m.seat, risk, "perce"); verser(s.caisse, s.round, null, m.seat, MIN, "perce"); s.passe[j]!.perces++; ev.push({ k: "perce", s: m.seat, o: j, n: got + MIN }); }
        else if (accuse) ev.push({ k: "accuse-a-tort", s: m.seat, o: j, n: verser(s.caisse, s.round, m.seat, j, risk, "tort") });
        else if (lie) ev.push({ k: "trompe", s: m.seat, o: j, n: verser(s.caisse, s.round, m.seat, j, risk, "trompe") });
        else { const part = (risk * s.r.confiance) / 100; ev.push({ k: "confiance", s: m.seat, o: j, n: verser(s.caisse, s.round, null, m.seat, part, "confiance") }); verser(s.caisse, s.round, null, j, part / 2, "confiance"); }
      }
    }
    for (const j of range(n)) if (!vise.has(j)) { const got = verser(s.caisse, s.round, null, j, s.cartes[j]!.annonce!.mise / (ment(j) ? 1 : 2), "tranquille"); if (got) ev.push({ k: "tranquille", s: j, n: got }); }
    // « sans filet » : un mensonge percé coûte aussi l'engagement de l'annonce
    if (s.variant === "sans-filet") for (const j of range(n)) if (ment(j) && ev.some((e) => e.k === "perce" && e.o === j)) ev.push({ k: "amende", s: j, n: verser(s.caisse, s.round, j, null, s.cartes[j]!.annonce!.mise, "amende") });
    ev.push({ k: "revele" });
    if (s.round >= s.rounds) return bilan(s, { reason: "derniere-carte", scores: s.caisse.soldes });
    s.round++; s.phase = "annonce"; s.su = {}; s.cartes = s.paquet.slice((s.round - 1) * n, s.round * n).map((c) => ({ ...c }));
    return null;
  },
  view: (s, i) => ({
    phase: s.phase, round: s.round, rounds: s.rounds, miseMax: s.r.miseMax, bourses: [...s.caisse.soldes], passe: s.passe.map((x) => ({ ...x })), dernier: s.dernier, releve: i === null ? [] : releve(s.caisse, i),
    moi: i === null ? null : { carte: enonce(strip(s.cartes[i]!)), vrai: s.cartes[i]!.vrai, su: Object.fromEntries((s.su[i] ?? []).map((j) => [j, s.cartes[j]!.vrai])) },
    cartes: s.cartes.map((c) => ({ carte: enonce(strip(c)), dit: c.annonce?.dit ?? null, mise: c.annonce?.mise ?? 0 })),
  }),
});
const strip = ({ topic, subject, ask, left, dit, vrai }: Carte): Affirmation => ({ topic, subject, ask, left, dit, vrai });
