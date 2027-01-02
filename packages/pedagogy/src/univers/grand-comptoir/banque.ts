/**
 * La Banque. À tour de rôle, on tient le guichet : on fixe le taux et le plafond, et les autres viennent, ou pas.
 *
 * Un tour a deux temps. Au premier, les banquiers affichent leurs conditions pendant que les autres préparent
 * un projet, qui rapportera plus. Au second, chacun emprunte à la banque de son choix pour lancer son projet,
 * ou se passe de banque. Un projet réussi paie l'intérêt au banquier, si celui-ci tient bien ses comptes. Un
 * projet raté rend simplement la somme : personne n'y perd, personne n'y gagne. Trop cher, on reste seul au guichet.
 */
import { RuleError, clamp, drawTopics, field, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, rang, sujet, z, type Socle, type Sujet } from "./commun";
import { SOMMES, TAUX } from "./listes";

const Rules = z.object({ tours: z.int().min(2).max(6).default(4), shortTours: z.int().min(2).max(4).default(3), depart: z.int().min(0).max(100).default(20), poche: z.int().min(0).max(50).default(15), rendement: z.int().min(20).max(150).default(60), prepare: z.int().min(0).max(80).default(20), seul: z.int().min(5).max(60).default(20), guichet: z.int().min(0).max(40).default(12) });
type R = z.infer<typeof Rules>;
type Offre = { taux: number; plafond: number; ouverte: boolean };
type S = Socle & { r: R; pool: Topic[]; tours: number; tour: number; phase: "guichet" | "projet"; bourse: number[]; offres: (Offre | null)[]; prepare: boolean[]; clients: number[] };
export type BanqueChoice = { taux: number; plafond: number } | { prepare: number } | { compte: number } | { banque: number | null; somme: number };
export type BanqueView = { round: number; rounds: number; tour: number; tours: number; phase: "guichet" | "projet"; bourse: number; banquier: boolean; prepare: boolean; sujets: Sujet[]; poche: number; rendement: number; bonus: number; seul: number; guichet: number; offres: { seat: number; taux: number; plafond: number; ouverte: boolean }[]; joueurs: { bourse: number; banquier: boolean }[] };
/** Chacun tient le guichet une fois par partie. */
const banquier = (s: S, i: number) => i % s.tours === s.tour % s.tours;
const sujets = (s: S) => rang(3).map((k) => s.pool[(3 * (s.round - 1) + k) % s.pool.length]!);
const profit = (s: S, i: number, k: number) => ((SOMMES[k]! + s.r.poche) * (s.r.rendement + (s.prepare[i] ? s.r.prepare : 0))) / 100;
const interet = (o: Offre, k: number) => Math.round((SOMMES[k]! * TAUX[o.taux]!) / 100);

export const banque = jeu<S, BanqueChoice, BanqueView, R>({
  rules: Rules, variants: ["classique", "un-seul-taux"], seats: { min: 4, max: 40, fill: 6 },
  setup(o, r, b) { const tours = o.short ? o.rules.shortTours : o.rules.tours; return { ...b, rounds: tours * 2, r: o.rules, pool: drawTopics(o.topics, 14, r), tours, tour: 0, phase: "guichet", bourse: o.seats.map(() => o.rules.depart), offres: o.seats.map(() => null), prepare: o.seats.map(() => false), clients: o.seats.map(() => 0) }; },
  check(s, i, raw) {
    const boss = banquier(s, i);
    if (s.phase === "guichet") return boss ? { taux: s.variant === "un-seul-taux" ? 1 : entier(raw, "taux", 0, 2), plafond: entier(raw, "plafond", 0, 2) } : { prepare: entier(raw, "prepare", 0, 2) };
    if (boss) return { compte: entier(raw, "compte", 0, 2) };
    const b = field(raw, "banque"); if (b === null) return { banque: null, somme: 0 };
    const at = entier(raw, "banque", 0, s.bourse.length - 1), o = s.offres[at], somme = entier(raw, "somme", 0, 2); if (!o) throw new RuleError("pas-un-guichet"); if (somme > o.plafond) throw new RuleError("au-dela-du-plafond"); return { banque: at, somme };
  },
  demand(s, _i, c) { const t = sujets(s); return "taux" in c ? { topic: t[0]!.id, difficulty: s.base } : "prepare" in c ? { topic: t[c.prepare]!.id, difficulty: s.base } : "compte" in c ? { topic: t[c.compte]!.id, difficulty: s.base } : { topic: t[c.banque === null ? 0 : c.somme]!.id, difficulty: c.banque === null ? s.base : cran(s.base, c.somme - (s.base === 1 ? 0 : 1)) }; },
  bot(s, i, r) {
    if (s.phase === "guichet") return banquier(s, i) ? { taux: s.variant === "un-seul-taux" ? 1 : r.pick([0, 1, 1, 1, 2]), plafond: r.pick([1, 2, 2]) } : { prepare: r.int(0, 2) };
    if (banquier(s, i)) return { compte: r.int(0, 2) };
    let best = { v: s.r.seul * 0.95, c: { banque: null, somme: 0 } as BanqueChoice };
    s.offres.forEach((o, at) => { if (o && at !== i) for (let k = 0; k <= o.plafond; k++) { const v = (profit(s, i, k) - interet(o, k)) * (1 - 0.12 * k) * (0.8 + 0.4 * r.next()); if (v > best.v) best = { v, c: { banque: at, somme: k } }; } }); return best.c;
  },
  joue(s, coups, _r, ev) {
    if (s.phase === "guichet") {
      s.offres = s.bourse.map((_, i) => (banquier(s, i) ? { taux: s.variant === "un-seul-taux" ? 1 : 0, plafond: 0, ouverte: false } : null)); s.prepare = s.prepare.map(() => false);
      for (const c of coups) {
        if ("taux" in c.c) { if (c.ok) { s.offres[c.s] = { taux: c.c.taux, plafond: c.c.plafond, ouverte: true }; s.bourse[c.s]! += s.r.guichet; ev.push({ k: "affiche", s: c.s, n: TAUX[c.c.taux]!, t: SOMMES[c.c.plafond]! }); } else ev.push({ k: "ardoise-floue", s: c.s }); }
        else { if (c.ok) s.prepare[c.s] = true; ev.push({ k: c.ok ? "projet-pret" : "projet-flou", s: c.s }); }
      }
      return;
    }
    const tient = new Set(coups.filter((c) => "compte" in c.c && c.ok).map((c) => c.s));
    for (const c of coups) if ("compte" in c.c) ev.push({ k: c.ok ? "comptes-justes" : "comptes-faux", s: c.s });
    for (const c of coups) {
      if (!("banque" in c.c)) continue; const at = c.c.banque;
      if (!c.ok) { ev.push({ k: "projet-rate", s: c.s, ...(at === null ? {} : { o: at }) }); continue; }
      if (at === null) { const n = paie(s.r.seul, c); s.bourse[c.s]! += n; ev.push({ k: "seul", s: c.s, n }); continue; }
      const o = s.offres[at]!, due = tient.has(at) ? interet(o, c.c.somme) : 0, n = Math.max(1, paie(profit(s, c.s, c.c.somme), c) - due); s.bourse[c.s]! += n; ev.push({ k: "projet", s: c.s, o: at, n, t: SOMMES[c.c.somme]! });
      if (due) { s.bourse[at]! += due; s.clients[at]!++; ev.push({ k: "interet", s: at, o: c.s, n: due }); }
    }
  },
  suite(s) { if (s.phase === "guichet") s.phase = "projet"; else { s.phase = "guichet"; s.tour++; s.offres = s.offres.map(() => null); s.prepare = s.prepare.map(() => false); } },
  bilan: (s) => bilan(s, { reason: "guichets-fermes", scores: s.bourse.map((b, i) => (s.bien[i] ? b : 0)), exploit: (i) => s.clients[i]! >= 2 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, tour: s.tour + 1, tours: s.tours, phase: s.phase, bourse: i === null ? 0 : s.bourse[i]!, banquier: i !== null && banquier(s, i), prepare: i !== null && s.prepare[i]!, sujets: sujets(s).map(sujet), poche: s.r.poche, rendement: s.r.rendement, bonus: s.r.prepare, seul: s.r.seul, guichet: s.r.guichet, offres: s.offres.flatMap((o, seat) => (o ? [{ seat, taux: TAUX[o.taux]!, plafond: clamp(o.plafond, 0, 2), ouverte: o.ouverte }] : [])), joueurs: s.bourse.map((bourse, k) => ({ bourse, banquier: banquier(s, k) })) }),
});
