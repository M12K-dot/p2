/**
 * Le Système des Dettes. On part de peu, on emprunte pour voir plus grand, et tout prêt se rembourse.
 *
 * À chaque tour : emprunter si l'on veut, puis agir. Investir dans un projet (une épreuve décide du
 * résultat), remplir une mission de remboursement, ou renégocier un prêt. Garde-fous : l'intérêt est compté
 * une seule fois et plafonné, et un retard retire des privilèges sans faire grossir la dette. Elle ne monte
 * donc jamais après l'emprunt, et chaque mission réussie la fait baisser : on peut toujours la rembourser.
 */
import { RuleError, clamp, clone, drawTopics, field, hit, type Topic } from "../moteur";
import { Rng } from "../../rng";
import { dose, ose, trait } from "./adversaires";
import { bilan, mode, nombre, parmi, sujet, z, type Base, type Sujet } from "./commun";
import { ouvrir, releve, verser, type Caisse } from "./jetons";
import { CONTRATS, DETTE_ACTES } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(5).max(14).default(8), shortRounds: z.int().min(4).max(9).default(6), depart: z.int().min(10).max(200).default(40),
  objectif: z.int().min(40).max(600).default(130), objectifCourt: z.int().min(30).max(400).default(100), investMax: z.int().min(10).max(200).default(40),
  interet1: z.int().min(0).max(50).default(10), interet2: z.int().min(0).max(50).default(20), interet3: z.int().min(0).max(50).default(30), plafondInteret: z.int().min(0).max(100).default(50), prets: z.int().min(1).max(3).default(2),
  gain1: z.int().min(10).max(200).default(40), gain2: z.int().min(10).max(300).default(75), gain3: z.int().min(10).max(400).default(120), perte1: z.int().min(0).max(100).default(30), perte2: z.int().min(0).max(100).default(45), perte3: z.int().min(0).max(100).default(60), mission: z.int().min(20).max(100).default(50),
});
type R = z.infer<typeof Rules>;
export type Pret = { capital: number; reste: number; echeance: number; retard: boolean; repris: boolean };
type Projet = { topic: Topic; niveau: 1 | 2 | 3 };
type S = Base & { r: R; caisse: Caisse; prets: Pret[][]; projets: Projet[]; objectif: number };
export type DettesChoice = { emprunt: number; act: "projet"; projet: number; somme: number } | { emprunt: number; act: "mission" | "renegocier"; pret: number };
export type DettesView = {
  round: number; rounds: number; objectif: number; projets: (Sujet & { niveau: 1 | 2 | 3; gain: number; perte: number; foule: number })[]; contrats: { capital: number; du: number; delai: number }[]; investMax: number; bonusMission: number;
  moi: { bourse: number; prets: Pret[]; tutelle: boolean; peut: boolean } | null; joueurs: { bourse: number; dette: number; tutelle: boolean }[]; releve: { r: number; n: number; x: string }[];
};
const taux = (r: R) => [r.interet1, r.interet2, r.interet3].map((x) => Math.min(x, r.plafondInteret)), gains = (r: R) => [r.gain1, r.gain2, r.gain3], pertes = (r: R) => [r.perte1, r.perte2, r.perte3];
export const dette = (p: readonly Pret[]) => p.reduce((n, x) => n + x.reste, 0);
const tutelle = (p: readonly Pret[]) => p.some((x) => x.retard);
const projets = (topics: readonly Topic[], r: Rng): Projet[] => drawTopics(topics, 3, r).map((topic, i) => ({ topic, niveau: (i + 1) as 1 | 2 | 3 }));

export const dettes = mode<S & { topics: Topic[] }, DettesChoice, DettesView, R>({
  rules: Rules, variants: ["classique", "rigueur"], seats: { min: 1, max: 8, fill: 4 }, tunable: ["rounds", "shortRounds", "objectif", "objectifCourt", "interet1", "interet2", "interet3", "niveau"],
  setup(o, r, base) { return { ...base, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, caisse: ouvrir(o.seats.map(() => o.rules.depart)), prets: o.seats.map(() => []), topics: o.topics, projets: projets(o.topics, r), objectif: o.short ? o.rules.objectifCourt : o.rules.objectif }; },
  check(s, i, raw) {
    const mine = s.prets[i]!, emprunt = field(raw, "emprunt") === undefined ? 0 : nombre(raw, "emprunt", 0, 3), act = parmi(raw, "act", DETTE_ACTES);
    if (emprunt && tutelle(mine)) throw new RuleError("sous-tutelle");
    if (emprunt && mine.length >= s.r.prets) throw new RuleError("trop-de-prets");
    if (act !== "projet") {
      const k = nombre(raw, "pret", 0, 3), p = mine[k];
      if (!p) throw new RuleError("sans-dette");
      if (act === "renegocier" && p.repris) throw new RuleError("deja-renegocie");
      return { emprunt, act, pret: k };
    }
    const projet = nombre(raw, "projet", 0, 2), cash = s.caisse.soldes[i]! + (emprunt ? CONTRATS[emprunt - 1]!.capital : 0);
    if (projet === 2 && tutelle(mine)) throw new RuleError("sous-tutelle");
    return { emprunt, act, projet, somme: nombre(raw, "somme", 0, Math.min(cash, s.r.investMax)) };
  },
  demand: (s, _i, c) => (c.act === "projet" ? { topic: s.projets[c.projet]!.topic.id, difficulty: s.projets[c.projet]!.niveau } : { topic: null, difficulty: s.base }),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, left = v.rounds - v.round, late = me.prets.findIndex((p) => p.retard), soon = me.prets.findIndex((p) => p.echeance <= v.round && p.reste > me.bourse);
    if (late >= 0 && (k.loyaute > 0.3 || left < 2)) return { emprunt: 0, act: "mission", pret: late };
    if (soon >= 0) return me.prets[soon]!.repris ? { emprunt: 0, act: "mission", pret: soon } : { emprunt: 0, act: "renegocier", pret: soon };
    const niveau = Math.min(me.tutelle ? 2 : 3, ose(t.esprit, k, v.projets.map((p) => p.gain), v.projets.map((p) => p.perte)));
    // emprunter ne vaut la peine que s'il reste assez de tours pour en tirer plus que l'intérêt
    const want = me.peut && left >= 3 && me.bourse < v.investMax && t.esprit.a > 0.5 ? (k.audace > 0.7 && left >= 4 ? 3 : k.audace > 0.35 ? 2 : 1) : 0, cash = me.bourse + (want ? v.contrats[want - 1]!.capital : 0), keep = me.prets.filter((p) => p.echeance <= v.round + 1).reduce((n, p) => n + p.reste, 0);
    return { emprunt: want, act: "projet", projet: niveau - 1, somme: dose(0, Math.min(cash, v.investMax), clamp(0.45 + k.audace * 0.6 - keep / Math.max(1, cash) * 0.4, 0.2, 1), 5) };
  },
  resolve(s, moves, r, ev) {
    const foule = [0, 1, 2].map((p) => moves.filter((m) => m.choice?.act === "projet" && m.choice.projet === p).length);
    for (const m of moves) {
      const c = m.choice, mine = s.prets[m.seat]!; if (!c) continue;
      if (c.emprunt) {
        const o = CONTRATS[c.emprunt - 1]!, du = Math.round(o.capital * (1 + taux(s.r)[c.emprunt - 1]! / 100));
        verser(s.caisse, s.round, null, m.seat, o.capital, "pret"); mine.push({ capital: o.capital, reste: du, echeance: s.round + o.delai, retard: false, repris: false }); ev.push({ k: "emprunte", s: m.seat, n: o.capital });
      }
      if (c.act === "projet") {
        const p = s.projets[c.projet]!, crowd = Math.max(0.7, 1 - 0.1 * (foule[c.projet]! - 1));
        if (hit(m)) ev.push({ k: "projet-reussi", s: m.seat, t: c.projet, n: verser(s.caisse, s.round, null, m.seat, (c.somme * gains(s.r)[p.niveau - 1]! * m.strength * crowd) / 100 + 4 * p.niveau, "projet") });
        else ev.push({ k: "projet-rate", s: m.seat, t: c.projet, n: verser(s.caisse, s.round, m.seat, null, (c.somme * pertes(s.r)[p.niveau - 1]!) / 100, "perte") });
      } else {
        const p = mine[c.pret]!;
        if (c.act === "mission") { const cut = hit(m) ? Math.min(p.reste, Math.ceil(Math.max(10, (p.capital * s.r.mission) / 100))) : 0; p.reste -= cut; ev.push({ k: cut ? "mission-reussie" : "mission-ratee", s: m.seat, n: cut }); }
        else { p.repris = true; if (hit(m)) { const extra = Math.max(0, p.reste - p.capital); p.echeance += 2; p.retard = false; p.reste -= Math.floor(extra / 2); ev.push({ k: "renegocie", s: m.seat }); } else ev.push({ k: "refuse", s: m.seat }); }
      }
    }
    // les échéances : on prend ce qu'il y a ; ce qui manque met sous tutelle, sans intérêt de plus
    s.prets.forEach((mine, i) => {
      for (const p of mine) {
        if (p.reste > 0 && (p.echeance <= s.round || p.retard)) {
          const paid = verser(s.caisse, s.round, i, null, Math.min(p.reste, s.variant === "rigueur" || !p.retard ? p.reste : Math.ceil(s.caisse.soldes[i]! / 2)), "remboursement"); p.reste -= paid;
          if (paid) ev.push({ k: "rembourse", s: i, n: paid });
          if (p.reste > 0 && !p.retard) { p.retard = true; ev.push({ k: "tutelle", s: i }); }
        }
      }
      const was = tutelle(mine); s.prets[i] = mine.filter((p) => p.reste > 0); if (was && !tutelle(s.prets[i]!)) ev.push({ k: "libre", s: i });
    });
    if (s.round >= s.rounds) {
      const value = s.caisse.soldes.map((b, i) => Math.max(0, b - dette(s.prets[i]!)));
      return bilan(s, { reason: value.some((x) => x >= s.objectif) ? "objectif" : "objectif-manque", scores: value, won: (i) => value[i]! >= s.objectif && !tutelle(s.prets[i]!) });
    }
    s.round++; s.projets = projets(s.topics, r);
    return null;
  },
  view: (s, i) => ({
    round: s.round, rounds: s.rounds, objectif: s.objectif, investMax: s.r.investMax, bonusMission: s.r.mission, contrats: CONTRATS.map((c, k) => ({ capital: c.capital, delai: c.delai, du: Math.round(c.capital * (1 + taux(s.r)[k]! / 100)) })),
    projets: s.projets.map((p) => ({ ...sujet(p.topic), niveau: p.niveau, gain: gains(s.r)[p.niveau - 1]!, perte: pertes(s.r)[p.niveau - 1]!, foule: 10 })),
    moi: i === null ? null : { bourse: s.caisse.soldes[i]!, prets: clone(s.prets[i]!), tutelle: tutelle(s.prets[i]!), peut: !tutelle(s.prets[i]!) && s.prets[i]!.length < s.r.prets },
    joueurs: s.prets.map((p, k) => ({ bourse: s.caisse.soldes[k]!, dette: dette(p), tutelle: tutelle(p) })), releve: i === null ? [] : releve(s.caisse, i),
  }),
});
