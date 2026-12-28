/**
 * Les Enchères. Un seul budget pour toute la partie, et des ventes qui se suivent.
 *
 * À chaque vente, trois avantages. On répartit ses offres sans connaître celles des autres ; en vente
 * publique, on les voit ensuite et l'on peut surenchérir une fois. Puis vient l'épreuve, où les avantages
 * servent. Seuls les points d'épreuve comptent, et un peu ce qu'il reste : acheter trop tôt se paie plus tard.
 * Une égalité va à celui qui a le moins de points, puis à celui qui a le moins dépensé : jamais au hasard.
 */
import { RuleError, drawTopics, type Topic } from "../moteur";
import { ose, trait } from "./adversaires";
import { bilan, liste, mode, nombre, plus, range, sujet, z, type Base, type Sujet } from "./commun";
import { ouvrir, releve, verser, type Caisse } from "./jetons";
import { LOTS, type Lot } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(8).default(5), shortRounds: z.int().min(2).max(5).default(3), budget: z.int().min(20).max(500).default(100), points1: z.int().min(1).max(60).default(10), points2: z.int().min(1).max(80).default(16), points3: z.int().min(1).max(120).default(24), reste: z.int().min(0).max(20).default(6), temps: z.int().min(20).max(180).default(75), bonusTemps: z.int().min(0).max(30).default(4),
});
type R = z.infer<typeof Rules>;
/** Attribue chaque lot. `rang` départage : plus petit d'abord. Pur, sans hasard. */
export function adjuger(offres: readonly (readonly number[])[], rang: readonly number[]): { gagnant: number | null; prix: number }[] {
  return range(offres[0]?.length ?? 0).map((l) => { const best = Math.max(0, ...offres.map((o) => o[l]!)); if (!best) return { gagnant: null, prix: 0 }; const who = offres.map((o, i) => ({ i, n: o[l]! })).filter((x) => x.n === best).sort((a, b) => rang[a.i]! - rang[b.i]!)[0]!; return { gagnant: who.i, prix: best }; });
}
export type EncheresPhase = "vente" | "surenchere" | "epreuve";
type S = Base & { r: R; phase: EncheresPhase; caisse: Caisse; lots: Lot[][]; offres: number[][]; ventes: { lot: Lot; gagnant: number | null; prix: number }[]; score: number[]; sujets: Topic[]; choixSujets: Topic[][] };
export type EncheresChoice = { offres: number[] } | { niveau: 1 | 2 | 3; matiere?: number };
export type EncheresView = {
  phase: EncheresPhase; round: number; rounds: number; lots: Lot[]; prochains: Lot[]; ventes: { lot: Lot; gagnant: number | null; prix: number }[]; sujet: Sujet; points: number[]; reste: number; temps: number; matieres: Sujet[];
  moi: { budget: number; offres: number[] | null; lots: Lot[]; brouille: boolean } | null; joueurs: { budget: number; score: number; offres: number[] | null }[]; releve: { r: number; n: number; x: string }[];
};
const mine = (s: S, i: number) => s.ventes.filter((v) => v.gagnant === i).map((v) => v.lot);
const leader = (s: S, not: number) => range(s.score.length).filter((i) => i !== not).sort((a, b) => s.score[b]! - s.score[a]! || s.caisse.soldes[b]! - s.caisse.soldes[a]!)[0];
const brouille = (s: S, i: number) => { const by = s.ventes.find((v) => v.lot === "brouillage")?.gagnant; return by !== null && by !== undefined && leader(s, by) === i; };
const pts = (r: R) => [r.points1, r.points2, r.points3];

export const encheres = mode<S, EncheresChoice, EncheresView, R>({
  rules: Rules, variants: ["secretes", "publiques"], seats: { min: 2, max: 8, fill: 4 }, tunable: ["rounds", "shortRounds", "budget", "temps", "niveau"],
  setup(o, r, base) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds; let bag: Lot[] = [];
    // chaque avantage passe avant qu'un autre ne revienne
    const lots = range(rounds).map(() => { const out: Lot[] = []; while (out.length < 3) { if (!bag.length) bag = r.shuffle(LOTS); const x = bag.find((l) => !out.includes(l)); if (x) { out.push(x); bag = bag.filter((l) => l !== x); } else bag = []; } return out; });
    return { ...base, rounds, r: o.rules, phase: "vente", caisse: ouvrir(o.seats.map(() => o.rules.budget)), lots, offres: o.seats.map(() => [0, 0, 0]), ventes: [], score: o.seats.map(() => 0), sujets: drawTopics(o.topics, rounds, r), choixSujets: range(rounds).map(() => drawTopics(o.topics, 3, r)) };
  },
  check(s, i, raw) {
    if (s.phase !== "epreuve") {
      const offres = liste(raw, "offres", 3, 0, s.r.budget), cash = s.caisse.soldes[i]!;
      if (offres.reduce((a, b) => a + b, 0) > cash) throw new RuleError("budget");
      if (s.phase === "surenchere" && offres.some((x, k) => x < s.offres[i]![k]!)) throw new RuleError("offre-baissee");
      return { offres };
    }
    const niveau = nombre(raw, "niveau", 1, 3) as 1 | 2 | 3;
    return mine(s, i).includes("matiere") && typeof raw === "object" && raw !== null && "matiere" in raw ? { niveau, matiere: nombre(raw, "matiere", 0, 2) } : { niveau };
  },
  demand: (s, i, c) => ("niveau" in c ? { topic: (c.matiere !== undefined ? s.choixSujets[s.round - 1]![c.matiere]! : s.sujets[s.round - 1]!).id, difficulty: plus(c.niveau, brouille(s, i) ? 1 : 0) } : null),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, left = v.rounds - v.round + 1;
    if (v.phase === "epreuve") { const p = v.points; return { niveau: ose(t.esprit, k, p.map((x) => x * (me.lots.includes("double") ? 2 : 1)), me.lots.includes("chance") ? p.map((x) => -x / 2) : [2, 3, 4]), ...(me.lots.includes("matiere") ? { matiere: t.r.int(0, 2) } : {}) }; }
    const value = (l: Lot) => ({ double: 1, chance: 0.35 + (1 - t.esprit.a), indice: 0.4, matiere: 0.45, regle: 0.3 + (1 - t.esprit.a) * 0.6, temps: 0.3, brouillage: v.joueurs[t.me]!.score >= Math.max(...v.joueurs.map((j) => j.score)) ? 0.15 : 0.45 })[l];
    // il garde de quoi suivre les ventes restantes, sauf s'il est audacieux
    const envelope = Math.min(me.budget, (me.budget / left) * (0.7 + k.audace * 0.9)), w = v.lots.map((l) => value(l) * (0.75 + t.r.next() * 0.5)), sum = w.reduce((a, b) => a + b, 0), focus = t.esprit.n === 3 ? 1.6 : 1;
    const offres = w.map((x) => Math.floor(envelope * (x / sum) ** focus)), had = me.offres;
    if (v.phase === "surenchere" && had) {
      let cash = me.budget - had.reduce((a, b) => a + b, 0);
      return { offres: had.map((x, l) => { const top = Math.max(...v.joueurs.map((j, i) => (i === t.me ? 0 : j.offres?.[l] ?? 0))), need = top + 1 + t.r.int(0, 3) - x; if (need > 0 && need <= cash && x + need <= envelope * value(v.lots[l]!) * 1.4) { cash -= need; return x + need; } return x; }) };
    }
    while (offres.reduce((a, b) => a + b, 0) > me.budget) offres[offres.indexOf(Math.max(...offres))]!--;
    return { offres };
  },
  resolve(s, moves, _r, ev) {
    const n = s.score.length;
    if (s.phase !== "epreuve") {
      for (const m of moves) if (m.choice && "offres" in m.choice) s.offres[m.seat] = m.choice.offres;
      if (s.phase === "vente" && s.variant === "publiques") { s.phase = "surenchere"; ev.push({ k: "offres" }); return null; }
      const spent = s.caisse.soldes.map((x) => s.r.budget - x), order = range(n).sort((a, b) => s.score[a]! - s.score[b]! || spent[a]! - spent[b]! || ((a + s.round) % n) - ((b + s.round) % n)), rang = range(n).map((i) => order.indexOf(i));
      s.ventes = adjuger(s.offres, rang).map((x, l) => ({ lot: s.lots[s.round - 1]![l]!, ...x }));
      s.ventes.forEach((v, t) => { if (v.gagnant === null) { ev.push({ k: "invendu", t, x: v.lot }); return; } verser(s.caisse, s.round, v.gagnant, null, v.prix, v.lot); ev.push({ k: "adjuge", s: v.gagnant, t, n: v.prix, x: v.lot }); });
      s.phase = "epreuve"; return null;
    }
    for (const m of moves) {
      if (!m.choice || !("niveau" in m.choice)) continue;
      const own = mine(s, m.seat), P = pts(s.r)[m.choice.niveau - 1]!, ok = m.score >= (own.includes("regle") ? 0.4 : 0.6), q = own.includes("indice") ? m.score : m.strength, quick = own.includes("temps") || (m.ms !== undefined && m.ms <= s.r.temps * 1000);
      const won = Math.round((ok ? P * Math.max(q, own.includes("regle") ? 0.7 : 0) + (quick ? s.r.bonusTemps : 0) : own.includes("chance") ? P / 2 : 0) * (own.includes("double") ? 2 : 1));
      s.score[m.seat]! += won; ev.push({ k: ok ? "marque" : won ? "sauve" : "echoue", s: m.seat, n: won });
    }
    if (s.round >= s.rounds) { const total = s.score.map((x, i) => x + Math.floor((s.caisse.soldes[i]! * s.r.reste) / 100)); return bilan(s, { reason: "derniere-vente", scores: total }); }
    s.round++; s.phase = "vente"; s.offres = s.offres.map(() => [0, 0, 0]); s.ventes = []; return null;
  },
  view: (s, i) => ({
    phase: s.phase, round: s.round, rounds: s.rounds, lots: s.lots[s.round - 1]!, prochains: s.lots[s.round] ?? [], ventes: s.ventes, sujet: sujet(s.sujets[s.round - 1]!), points: pts(s.r), reste: s.r.reste, temps: s.r.temps, matieres: i !== null && mine(s, i).includes("matiere") ? s.choixSujets[s.round - 1]!.map(sujet) : [],
    moi: i === null ? null : { budget: s.caisse.soldes[i]!, offres: s.phase === "surenchere" ? s.offres[i]! : null, lots: s.phase === "epreuve" ? mine(s, i) : [], brouille: s.phase === "epreuve" && brouille(s, i) },
    // en vente publique, les offres se voient une fois toutes posées ; en vente secrète, jamais
    joueurs: s.score.map((score, k) => ({ score, budget: s.caisse.soldes[k]!, offres: s.phase === "surenchere" ? s.offres[k]! : null })), releve: i === null ? [] : releve(s.caisse, i),
  }),
});
