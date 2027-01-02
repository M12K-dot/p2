/**
 * La Table des Engagements. Deux camps, deux bourses.
 *
 * Une manche a deux temps. D'abord chaque camp engage des jetons et un niveau d'épreuve, en secret.
 * Puis les engagements sont montrés : on tient, on relance ou on se retire, avant de répondre.
 * Réussir seul prend l'engagement d'en face. Réussir tous les deux paie selon le niveau osé.
 * Personne ne sort faute de jetons : le lycée remet toujours de quoi jouer.
 */
import { PASS, clamp, drawTopics, type Ev, type Topic } from "../moteur";
import { dose, ose, trait } from "./adversaires";
import { bilan, majorite, mode, moyenne, nombre, parmi, sujet, z, type Base, type Sujet } from "./commun";
import { ouvrir, releve, verser, type Caisse } from "./jetons";
import { GESTES, type Geste, force } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(3).max(10).default(5), shortRounds: z.int().min(2).max(6).default(3),
  depart: z.int().min(40).max(500).default(100), miseMin: z.int().min(5).max(50).default(10), plafond: z.int().min(20).max(100).default(50), plafondFinal: z.int().min(20).max(100).default(80),
  cote1: z.number().min(1).max(3).default(1.25), cote2: z.number().min(1).max(4).default(1.6), cote3: z.number().min(1).max(5).default(2.1), relance: z.int().min(10).max(100).default(50), retrait: z.int().min(0).max(100).default(50),
});
type R = z.infer<typeof Rules>;
type Offre = { mise: number; niveau: 1 | 2 | 3 };
export type TablePasse = { offres: [Offre, Offre]; gestes: [Geste, Geste]; ok: [boolean, boolean] };
type S = Base & { r: R; phase: "engager" | "jouer"; caisse: Caisse; equipe: number[]; sujets: Topic[]; offres: [Offre, Offre] | null; reserve: number; passe: TablePasse[] };
export type TableChoice = Offre | { geste: Geste };
export type TableView = {
  phase: "engager" | "jouer"; round: number; rounds: number; final: boolean; sujet: Sujet; camps: { bourse: number; offre: Offre | null; min: number; max: number }[]; mine: number | null; cotes: number[]; reserve: number; relance: number; retrait: number;
  passe: TablePasse[]; releve: { r: number; n: number; x: string }[];
};
const bornes = (s: S, c: number) => { const b = s.caisse.soldes[c]!, p = s.round >= s.rounds ? s.r.plafondFinal : s.r.plafond, min = Math.min(b, s.r.miseMin); return { min, max: Math.max(min, Math.floor((b * p) / 100 / 5) * 5) }; };
const cotes = (r: R) => [r.cote1, r.cote2, r.cote3];

export const table = mode<S, TableChoice, TableView, R>({
  rules: Rules, variants: ["classique", "ouverte"], seats: { min: 1, max: 20, fill: 2 }, teams: 2, tunable: ["rounds", "shortRounds", "depart", "plafond", "niveau"],
  setup(o, r, base) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    return { ...base, rounds, r: o.rules, phase: "engager", caisse: ouvrir([o.rules.depart, o.rules.depart]), equipe: o.seats.map((x) => x.team), sujets: drawTopics(o.topics, rounds, r), offres: null, reserve: 0, passe: [] };
  },
  check(s, i, raw) {
    if (s.phase === "jouer") return { geste: parmi(raw, "geste", GESTES) };
    const { min, max } = bornes(s, s.equipe[i]!);
    return { mise: nombre(raw, "mise", min, max), niveau: nombre(raw, "niveau", 1, 3) as 1 | 2 | 3 };
  },
  demand: (s, i, c) => ("geste" in c && c.geste !== "retirer" ? { topic: s.sujets[s.round - 1]!.id, difficulty: s.offres![s.equipe[i]!]!.niveau } : null),
  meneur: (s, i) => s.equipe[i]!,
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.camps[v.mine!]!, foe = v.camps[1 - v.mine!]!;
    if (v.phase === "engager") {
      const niveau = ose(t.esprit, k, v.cotes.map((c) => c), [1, 1, 1]), retard = clamp((foe.bourse - me.bourse) / Math.max(20, foe.bourse), -0.4, 0.6);
      return { mise: dose(me.min, me.max, k.audace * 0.7 + (t.esprit.a - 0.5) * 0.4 + (v.final ? retard : retard * 0.4), 5), niveau };
    }
    // une grosse mise d'en face sur un niveau élevé vient souvent d'un camp sûr de lui
    const sur = t.esprit.a - 0.07 * (me.offre!.niveau - 1), danger = foe.offre!.mise / Math.max(1, me.offre!.mise);
    if (sur < 0.5 && danger > 1.4 && t.r.next() < 0.6 - k.audace * 0.4) return { geste: "retirer" };
    return { geste: sur + k.audace * 0.35 + (k.bluff - 0.4) * 0.2 > 0.98 ? "relancer" : "tenir" };
  },
  resolve(s, moves, _r, ev) {
    const of = (c: number) => moves.filter((m) => s.equipe[m.seat] === c && m.choice);
    if (s.phase === "engager") {
      const pick = (c: number): Offre => {
        const own = of(c).map((m) => m.choice as Offre), { min, max } = bornes(s, c);
        // sans réponse à temps : le plus petit engagement
        return own.length ? { mise: dose(min, max, max > min ? (moyenne(own.map((x) => x.mise)) - min) / (max - min) : 0, 5), niveau: majorite(own.map((x) => x.niveau), [1, 2, 3]) } : { mise: min, niveau: 1 };
      };
      s.offres = [pick(0), pick(1)]; s.phase = "jouer";
      s.offres.forEach((o, t) => ev.push({ k: "engage", t, n: o.mise, x: String(o.niveau) }));
      return null;
    }
    const o = s.offres!, C = cotes(s.r), geste = [0, 1].map((c) => majorite(of(c).map((m) => (m.choice as { geste: Geste }).geste), of(c).length ? GESTES : ["retirer", "tenir", "relancer"])) as [Geste, Geste];
    const joue = (c: number) => of(c).filter((m) => (m.choice as { geste: Geste }).geste !== "retirer"), force = [0, 1].map((c) => moyenne(joue(c).map((m) => m.strength))), ok = [0, 1].map((c) => geste[c] !== "retirer" && moyenne(joue(c).map((m) => m.score)) >= PASS) as [boolean, boolean];
    const mise = [0, 1].map((c) => (geste[c] === "relancer" ? Math.min(s.caisse.soldes[c]!, Math.round(o[c as 0 | 1].mise * (1 + s.r.relance / 100))) : o[c as 0 | 1].mise));
    geste.forEach((g, t) => ev.push({ k: g, t, n: mise[t] }));
    for (const c of [0, 1] as const) if (geste[c] === "retirer") { const back = geste[1 - c] === "retirer" ? null : 1 - c, n = verser(s.caisse, s.round, c, back, (mise[c]! * s.r.retrait) / 100, "retrait"); if (back === null) s.reserve += n; }
    [0, 1].forEach((c) => { if (geste[c] !== "retirer") ev.push({ k: ok[c] ? "reussit" : "echoue", t: c, n: Math.round(force[c]! * 100) }); });
    if (ok[0] && ok[1]) for (const c of [0, 1]) verser(s.caisse, s.round, null, c, mise[c]! * (C[o[c as 0 | 1].niveau - 1]! - 1) * force[c]! + 2, "epreuve");
    else for (const c of [0, 1]) {
      if (ok[c]) { if (geste[1 - c] !== "retirer") verser(s.caisse, s.round, 1 - c, c, mise[1 - c]!, "prise"); verser(s.caisse, s.round, null, c, mise[c]! * (C[o[c as 0 | 1].niveau - 1]! - 1) * force[c]! + s.reserve, "epreuve"); if (s.reserve) ev.push({ k: "reserve", t: c, n: s.reserve }); s.reserve = 0; }
      else if (geste[c] !== "retirer" && !ok[1 - c]) s.reserve += verser(s.caisse, s.round, c, null, mise[c]! / 2, "reserve");
    }
    s.passe.push({ offres: [o[0], o[1]], gestes: geste, ok });
    ev.push(...[0, 1].map((t): Ev => ({ k: "bourse", t, n: s.caisse.soldes[t]! })));
    if (s.round >= s.rounds) {
      const b = s.caisse.soldes, right = [0, 1].map((c) => s.passe.filter((p) => p.ok[c as 0 | 1]).length), best = b[0]! !== b[1]! ? (b[0]! > b[1]! ? 0 : 1) : right[0]! !== right[1]! ? (right[0]! > right[1]! ? 0 : 1) : null;
      return bilan(s, { reason: best === null ? "egalite" : `camp-${best}`, scores: s.equipe.map((c) => b[c]!), won: (i) => best !== null && s.equipe[i] === best, ordre: s.equipe.map((c) => (best === null || c === best ? 1 : 2)) });
    }
    for (const c of [0, 1]) if (s.caisse.soldes[c]! < s.r.miseMin) { verser(s.caisse, s.round, null, c, s.r.miseMin - s.caisse.soldes[c]!, "secours"); ev.push({ k: "secours", t: c }); }
    s.round++; s.phase = "engager"; s.offres = null;
    return null;
  },
  view(s, i) {
    const mine = i === null ? null : s.equipe[i]!;
    return {
      phase: s.phase, round: s.round, rounds: s.rounds, final: s.round >= s.rounds, sujet: sujet(s.sujets[Math.min(s.round, s.rounds) - 1]!), mine, cotes: cotes(s.r), reserve: s.reserve, relance: s.r.relance, retrait: s.r.retrait,
      camps: [0, 1].map((c) => ({ bourse: s.caisse.soldes[c]!, offre: s.offres?.[c as 0 | 1] ?? null, ...bornes(s, c) })),
      // table ouverte : on voit aussi comment l'autre camp a joué toutes les manches passées ; sinon, la dernière seulement
      passe: s.variant === "ouverte" ? s.passe : s.passe.slice(-1), releve: mine === null ? [] : releve(s.caisse, mine),
    };
  },
});
