/**
 * Le Défi du Conseil. Cinq membres, cinq jeux, cinq caractères. On choisit l'ordre, on s'adapte à chacun.
 *
 * La Voilée bluffe, le Compas calcule ses enchères, la Balance négocie, la Loupe cherche le mensonge, et la
 * Couronne lit vos habitudes. Un échauffement sur le sujet du duel donne un avantage, puis le duel se joue en
 * deux temps. La Couronne ne reçoit que ceux qui ont battu deux membres. En variante « conseil humain »,
 * les élèves se font face deux par deux, avec les mêmes jeux.
 */
import { Rng } from "../../rng";
import { RuleError, drawTopics, hit, type Fact, type Topic } from "../moteur";
import { TRAITS, type Esprit, type Temperament } from "./adversaires";
import { bilan, mode, nombre, range, z, type Base } from "./commun";
import { FAITS_PAR_JEU, cerveauDuel, epreuveDuel, jouerDuel, lireCoup, ouvrirDuel, vainqueur, veriteDuel, vueDuel, type Duel, type DuelVue } from "./duels";
import { arenaSeed } from "../../tournament";
import { botScore } from "../moteur";
import { JEUX, type Jeu, force } from "./regles";

const Rules = z.object({ niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(3).max(5).default(4), shortRounds: z.int().min(2).max(4).default(3), requis: z.int().min(1).max(4).default(2), avantage: z.int().min(0).max(20).default(4), victoire: z.int().min(1).max(60).default(15), couronne: z.int().min(1).max(100).default(30), adresse: z.int().min(20).max(95).default(62) });
type R = z.infer<typeof Rules>;
/** Le caractère de chaque membre : le même d'une partie à l'autre, pour qu'on apprenne à le connaître. */
export const MEMBRES: Readonly<Record<Jeu, Temperament>> = { voile: "bluffeur", compas: "calculateur", balance: "negociateur", loupe: "analyste", couronne: "stratege" };
export type DefiPhase = "choix" | "temps1" | "temps2";
type Face = { jeu: Jeu; gagne: boolean | null; points: [number, number] };
type S = Base & { r: R; phase: DefiPhase; duels: (Duel | null)[]; passes: Face[][]; choisi: (Jeu | null)[]; pioche: Fact[]; cartouche: number; sujets: Topic[]; score: number[]; adresse: number; postures: { siennes: number[]; miennes: number[] }[]; pair: number[] };
export type DefiChoice = { membre: number } | Record<string, unknown>;
export type DefiView = {
  phase: DefiPhase; round: number; rounds: number; humain: boolean; requis: number; dernier: boolean; ouverts: number[]; membres: { jeu: Jeu; temperament: Temperament; audace: number; bluff: number; mefiance: number }[]; sujet: { topic: string; subject: string };
  moi: { duel: DuelVue | null; jeu: Jeu | null; victoires: number; passes: Face[]; face: number | null } | null; joueurs: { score: number; victoires: number; jeu: Jeu | null; couronne: boolean }[]; carnet: Face | null;
};
const wins = (s: S, i: number) => s.passes[i]!.filter((x) => x.gagne).length;
const dispo = (s: S, i: number) => JEUX.map((j, k) => k).filter((k) => !s.passes[i]!.some((x) => x.jeu === JEUX[k]) && (JEUX[k] !== "couronne" || wins(s, i) >= s.r.requis || s.round >= s.rounds));
/** Au dernier tour, la Couronne attend ceux qui l'ont méritée ; les autres finissent contre un membre. */
const forcee = (s: S, i: number) => s.round >= s.rounds && wins(s, i) >= s.r.requis && dispo(s, i).includes(4);
const humain = (s: S) => s.variant === "conseil-humain" && s.pair.length > 1;
const cote = (s: S, i: number): 0 | 1 => (humain(s) ? (s.pair[i]! > i ? 0 : 1) : 0);
const vu = (s: S, i: number): Duel | null => (humain(s) && cote(s, i) === 1 ? s.duels[s.pair[i]!]! : s.duels[i]!);

export const defi = mode<S, DefiChoice, DefiView, R>({
  rules: Rules, variants: ["classique", "conseil-humain"], seats: { min: 1, max: 6, fill: 2 }, tunable: ["rounds", "shortRounds", "requis", "adresse", "niveau"],
  // de quoi servir les deux duels qui demandent des affirmations, pour chaque siège
  facts: (o) => o.seats * (FAITS_PAR_JEU.voile + FAITS_PAR_JEU.loupe),
  setup(o, r, base) {
    const n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds, pair = range(n).map((i) => (i % 2 ? i - 1 : i + 1 < n ? i + 1 : i));
    if ((o.facts?.length ?? 0) < n * 6) throw new RuleError("sans-affirmation");
    return { ...base, rounds, r: o.rules, phase: "choix", duels: o.seats.map(() => null), passes: o.seats.map(() => []), choisi: o.seats.map(() => null), pioche: o.facts!.slice(0, n * 6), cartouche: 0, sujets: drawTopics(o.topics, rounds * 5, r), score: o.seats.map(() => 0), adresse: o.rules.adresse / 100, postures: o.seats.map(() => ({ siennes: [], miennes: [] })), pair };
  },
  check(s, i, raw) {
    if (s.phase === "choix") { const k = nombre(raw, "membre", 0, 4); if (forcee(s, i) && k !== 4) throw new RuleError("couronne-attend"); if (!dispo(s, i).includes(k)) throw new RuleError(JEUX[k] === "couronne" ? "couronne-fermee" : "deja-affronte"); return { membre: k }; }
    const d = vu(s, i); if (!d) throw new RuleError("invalide"); return lireCoup(d, cote(s, i), raw) as Record<string, unknown>;
  },
  demand(s, i, c) { if (s.phase === "choix") return { topic: s.sujets[((s.round - 1) * 5 + (c as { membre: number }).membre) % s.sujets.length]!.id, difficulty: 1 }; const d = vu(s, i); return d ? epreuveDuel(d) : null; },
  verite(s, key) { const [i, c, k] = key.split("/") as [string, string, string]; const d = s.duels[Number(i)]; return d ? veriteDuel(d, Number(c) as 0 | 1, k) : true; },
  cerveau(v, t) {
    if (v.phase === "choix") return { membre: v.dernier && v.ouverts.includes(4) ? 4 : t.r.pick(v.ouverts.filter((k) => k !== 4).length ? v.ouverts.filter((k) => k !== 4) : v.ouverts) };
    const at = v.moi!.face !== null && v.moi!.face < t.me ? `${v.moi!.face}/1` : `${t.me}/0`; return cerveauDuel(v.moi!.duel!, t, at);
  },
  resolve(s, moves, r, ev) {
    const n = s.score.length, by = new Map(moves.map((m) => [m.seat, m])), duo = humain(s);
    if (s.phase === "choix") {
      const pull = (k: number) => { const out = range(k).map((j) => s.pioche[(s.cartouche + j) % s.pioche.length]!); s.cartouche += k; return out; };
      for (const i of range(n)) {
        // à deux, celui qui est du premier côté propose le jeu, l'autre le propose à la manche suivante
        const lead = duo ? (s.round % 2 ? Math.min(i, s.pair[i]!) : Math.max(i, s.pair[i]!)) : i, c = by.get(lead)?.choice as { membre: number } | null | undefined, want = c ? c.membre : (forcee(s, lead) ? 4 : dispo(s, lead)[0]!);
        s.choisi[i] = JEUX[duo && !dispo(s, i).includes(want) ? dispo(s, i)[0]! : want]!;
      }
      for (const i of range(n)) {
        if (duo && s.pair[i]! < i) { s.choisi[i] = s.choisi[s.pair[i]!]!; s.duels[i] = null; continue; }
        const jeu = s.choisi[i]!, d = ouvrirDuel(jeu, s.sujets[((s.round - 1) * 5 + JEUX.indexOf(jeu)) % s.sujets.length]!, s.base, pull(FAITS_PAR_JEU[jeu]), r); s.duels[i] = d; ev.push({ k: "affronte", s: i, x: jeu });
        for (const [k, c] of duo && s.pair[i] !== i ? ([[i, 0], [s.pair[i]!, 1]] as const) : ([[i, 0]] as const)) { const m = by.get(k); if (m && m.choice && hit(m)) { d.points[c] += s.r.avantage; d.justes[c]++; ev.push({ k: "avantage", s: k, n: s.r.avantage }); } }
      }
      s.phase = "temps1"; return null;
    }
    for (const i of range(n)) {
      const d = s.duels[i]; if (!d) continue; const m = by.get(i), mate = duo && s.pair[i] !== i ? s.pair[i]! : null, own = { choix: m?.choice ?? null, score: m?.score ?? 0, force: m?.strength ?? 0 };
      const other = mate !== null ? { choix: by.get(mate)?.choice ?? null, score: by.get(mate)?.score ?? 0, force: by.get(mate)?.strength ?? 0 } : membre(s, d, i);
      const out = jouerDuel(d, [own, other]); for (const f of out.faits) ev.push({ k: f.k, ...(f.cote === 0 ? { s: i } : mate !== null ? { s: mate } : { o: i }), n: f.n, x: f.x, ...(f.k === "d-certifie" ? { to: [f.cote === 0 ? i : mate ?? i] } : {}) });
      if (!out.fini) continue;
      const w = vainqueur(d);
      for (const [k, c] of mate !== null ? ([[i, 0], [mate, 1]] as const) : ([[i, 0]] as const)) {
        const won = w === c, mine = d.points[c], his = d.points[1 - c]!; s.passes[k]!.push({ jeu: d.jeu, gagne: w === null ? null : won, points: [mine, his] }); s.score[k]! += mine + (won ? (d.jeu === "couronne" ? s.r.couronne : s.r.victoire) : 0);
        s.postures[k] = { siennes: [...s.postures[k]!.siennes, ...d.postures[1 - c]!].slice(-6), miennes: [...s.postures[k]!.miennes, ...d.postures[c]!].slice(-6) }; ev.push({ k: won ? "duel-gagne" : w === null ? "duel-nul" : "duel-perdu", s: k, x: d.jeu, n: mine });
      }
    }
    if (s.phase === "temps1") { s.phase = "temps2"; return null; }
    if (s.round >= s.rounds) { const crown = range(n).map((i) => s.passes[i]!.some((x) => x.jeu === "couronne" && x.gagne)); return bilan(s, { reason: crown.some(Boolean) ? "couronne-tombee" : "conseil-debout", scores: s.score, won: (i) => crown[i]! || wins(s, i) >= Math.max(s.r.requis, Math.ceil(s.rounds * 0.75)) }); }
    s.round++; s.phase = "choix"; s.duels = s.duels.map(() => null); s.choisi = s.choisi.map(() => null); return null;
  },
  view(s, i) {
    const d = i === null ? null : vu(s, i), t = s.sujets[(s.round - 1) * 5 % s.sujets.length]!;
    return {
      phase: s.phase, round: s.round, rounds: s.rounds, humain: humain(s), requis: s.r.requis, dernier: s.round >= s.rounds, ouverts: i === null ? [] : forcee(s, i) ? [4] : dispo(s, i), membres: JEUX.map((jeu) => { const m = TRAITS[MEMBRES[jeu]]; return { jeu, temperament: MEMBRES[jeu], audace: m.audace, bluff: m.bluff, mefiance: m.mefiance }; }), sujet: { topic: t.label, subject: t.subject },
      moi: i === null ? null : { duel: d ? vueDuel(d, cote(s, i), s.postures[i]!) : null, jeu: d?.jeu ?? null, victoires: wins(s, i), passes: s.passes[i]!, face: humain(s) && s.pair[i] !== i ? s.pair[i]! : null },
      joueurs: s.score.map((score, k) => ({ score, victoires: wins(s, k), jeu: s.choisi[k]!, couronne: s.passes[k]!.some((x) => x.jeu === "couronne" && x.gagne === true) })), carnet: i === null ? null : s.passes[i]!.at(-1) ?? null,
    };
  },
});
/** Le coup d'un membre du conseil : décidé depuis sa propre vue du duel, avec son caractère. */
function membre(s: S, d: Duel, i: number) {
  const r = new Rng(arenaSeed(s.seed, "membre", s.round, d.temps, i)), esprit: Esprit = { t: MEMBRES[d.jeu], a: s.adresse + (d.jeu === "couronne" ? 0.12 : 0), n: s.ia[i]!.n };
  const sait = (key: string) => { const x = new Rng(arenaSeed(s.seed, "membre-sait", s.round, i, key)).next(), truth = veriteDuel(d, 1, key.split("/").at(-1)!), knows = esprit.a * 0.8; return x < knows ? truth : x < knows + (1 - knows) * 0.3 ? !truth : null; };
  const choix = lireCoup(d, 1, cerveauDuel(vueDuel(d, 1, { siennes: s.postures[i]!.miennes, miennes: s.postures[i]!.siennes }), { me: 1, esprit, r, sait }, "m")), q = epreuveDuel(d), score = q ? botScore(esprit.a, q.difficulty, r) : 1;
  return { choix, score, force: score };
}
