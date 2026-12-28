/**
 * La Révolution. L'Ordre établi tient quatre bastions et le Palais. Trois bannières veulent les prendre.
 *
 * On choisit sa bannière, puis à chaque tour un bastion à attaquer, ou à défendre s'il est déjà pris. Un
 * bastion tenu rapporte du pouvoir, partagé entre les membres qui réussissent : une petite bannière gagne plus par tête,
 * une grande prend plus vite. On peut changer de camp en y laissant la moitié de son pouvoir. L'Ordre
 * contre-attaque là où il l'annonce. Quand il ne tient plus que deux bastions, le Palais s'ouvre.
 */
import { RuleError, drawTopics, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { bilan, mode, nombre, range, sujet, z, type Base, type Sujet } from "./commun";
import { BANNIERES, force } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6), bastion: z.int().min(8).max(100).default(18), palais: z.int().min(10).max(160).default(30), force: z.int().min(2).max(40).default(10), synchro: z.number().min(1).max(2).default(1.25),
  rente: z.int().min(2).max(60).default(12), contre: z.int().min(0).max(60).default(10), prime: z.int().min(0).max(200).default(60), seuil: z.int().min(10).max(300).default(50), seuilCourt: z.int().min(10).max(200).default(32),
});
type R = z.infer<typeof Rules>;
type Place = { topic: Topic; pv: number; max: number; tenu: number | null; apport: number[] };
type S = Base & { r: R; places: Place[]; banniere: (number | null)[]; pouvoir: number[]; trahisons: number[]; cible: number; seuil: number; u: number };
export type RevolutionChoice = { banniere: number } | { at: number; banniere?: number };
export type RevolutionView = {
  choix: boolean; round: number; rounds: number; cible: number | null; ouvert: boolean; rente: number; seuil: number; ma: number | null; lieux: (Sujet & { pv: number; max: number; tenu: number | null; ferme: boolean })[];
  joueurs: { banniere: number | null; pouvoir: number; trahisons: number }[]; effectifs: number[];
};
const PALAIS = 4;
const ouvert = (s: S) => s.places.slice(0, PALAIS).filter((p) => p.tenu === null).length <= 2;

export const revolution = mode<S, RevolutionChoice, RevolutionView, R>({
  rules: Rules, variants: ["classique", "deux-bannieres"], seats: { min: 3, max: 16, fill: 6 }, tunable: ["rounds", "shortRounds", "bastion", "palais", "contre", "niveau"],
  setup(o, r, base) {
    // les bastions sont calculés pour six : un groupe plus grand a des murs plus épais
    const u = o.seats.length / 6, topics = drawTopics(o.topics, 5, r), rounds = (o.short ? o.rules.shortRounds : o.rules.rounds) + 1;
    return { ...base, rounds, r: o.rules, u, places: topics.map((topic, i) => { const max = Math.round((i === PALAIS ? o.rules.palais : o.rules.bastion) * Math.max(0.5, u)); return { topic, pv: max, max, tenu: null, apport: o.seats.map(() => 0) }; }), banniere: o.seats.map(() => null), pouvoir: o.seats.map(() => 0), trahisons: o.seats.map(() => 0), cible: 0, seuil: o.short ? o.rules.seuilCourt : o.rules.seuil };
  },
  check(s, i, raw) {
    const max = (s.variant === "deux-bannieres" ? 2 : BANNIERES) - 1;
    if (s.round === 1) return { banniere: nombre(raw, "banniere", 0, max) };
    const at = nombre(raw, "at", 0, PALAIS), to = field(raw, "banniere") === undefined ? undefined : nombre(raw, "banniere", 0, max);
    if (at === PALAIS && !ouvert(s)) throw new RuleError("palais-ferme");
    return { at, ...(to !== undefined && to !== s.banniere[i] ? { banniere: to } : {}) };
  },
  demand: (s, _i, c) => ("at" in c ? { topic: s.places[c.at]!.topic.id, difficulty: c.at === PALAIS ? (Math.min(3, s.base + 1) as 1 | 2 | 3) : s.base } : null),
  camp: (s, i) => s.banniere[i]!, meneur: (s, i) => s.banniere[i]!,
  shares: (s, a, b) => s.round > 1 && s.banniere[a] !== null && s.banniere[a] === s.banniere[b],
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), nb = v.effectifs.length;
    if (v.choix) return { banniere: t.r.int(0, nb - 1) };
    const mine = v.ma ?? 0, held = (b: number) => v.lieux.filter((l) => l.tenu === b).length, share = (b: number) => (held(b) * v.rente) / Math.max(1, v.effectifs[b]!), better = range(nb).sort((a, b) => share(b) - share(a))[0]!;
    const quit = better !== mine && share(better) > share(mine) + 4 && k.loyaute < 0.35 && v.joueurs[t.me]!.pouvoir < 12 ? better : undefined, side = quit ?? mine;
    const danger = v.cible !== null && v.lieux[v.cible]!.tenu === side && v.lieux[v.cible]!.pv < v.lieux[v.cible]!.max * 0.6;
    const goals = v.lieux.map((l, i) => ({ l, i })).filter((x) => !x.l.ferme && x.l.tenu !== side).sort((a, b) => a.l.pv - b.l.pv), at = danger && t.r.next() < 0.6 ? v.cible! : v.ouvert && t.r.next() < 0.35 + k.audace * 0.4 ? PALAIS : goals[t.r.next() < 0.7 ? 0 : t.r.int(0, goals.length - 1)]?.i ?? 0;
    return { at, ...(quit !== undefined ? { banniere: quit } : {}) };
  },
  resolve(s, moves, r, ev) {
    if (s.round === 1) {
      for (const i of range(s.banniere.length)) { const c = moves.find((m) => m.seat === i)?.choice; s.banniere[i] = c && "banniere" in c ? c.banniere! : i % (s.variant === "deux-bannieres" ? 2 : BANNIERES); ev.push({ k: "rejoint", s: i, t: s.banniere[i]! }); }
      s.cible = r.int(0, 3); s.round++; return null;
    }
    for (const m of moves) if (m.choice && "at" in m.choice && m.choice.banniere !== undefined) {
      const loss = Math.floor(s.pouvoir[m.seat]! / 2), left = range(s.banniere.length).filter((j) => j !== m.seat && s.banniere[j] === s.banniere[m.seat]);
      s.pouvoir[m.seat]! -= loss; for (const j of left) s.pouvoir[j]! += Math.floor(loss / left.length); s.trahisons[m.seat]!++; ev.push({ k: "change-de-camp", s: m.seat, t: m.choice.banniere }); s.banniere[m.seat] = m.choice.banniere;
    }
    const open = ouvert(s), juste = new Set(moves.filter((m) => m.choice && "at" in m.choice && hit(m)).map((m) => m.seat));
    for (const at of range(5)) {
      const p = s.places[at]!, here = moves.filter((m) => m.choice && "at" in m.choice && m.choice.at === at);
      if (at === PALAIS && !open) continue;
      for (const b of range(BANNIERES)) {
        const own = here.filter((m) => s.banniere[m.seat] === b), good = own.filter(hit), bonus = good.length >= 2 ? s.r.synchro : 1; if (good.length >= 2) ev.push({ k: "synchro", t: at, n: b });
        for (const m of own) { if (!hit(m)) { ev.push({ k: "repousse", s: m.seat, t: at }); continue; } const n = Math.round(s.r.force * m.strength * bonus); if (p.tenu === b) { p.pv = Math.min(p.max, p.pv + n); s.pouvoir[m.seat]! += 2; ev.push({ k: "defend", s: m.seat, t: at, n }); } else { p.apport[m.seat]! += n; ev.push({ k: "attaque", s: m.seat, t: at, n }); } }
      }
      const hurt = here.filter((m) => hit(m) && s.banniere[m.seat] !== p.tenu).reduce((n, m) => n + Math.round(s.r.force * m.strength), 0);
      p.pv -= hurt;
      if (p.pv <= 0) {
        const part = range(BANNIERES).map((b) => range(s.banniere.length).filter((i) => s.banniere[i] === b && b !== p.tenu).reduce((n, i) => n + p.apport[i]!, 0)), win = part.indexOf(Math.max(...part));
        p.tenu = win; p.pv = Math.round(p.max * 0.6); ev.push({ k: at === PALAIS ? "palais-pris" : "bastion-pris", t: at, n: win });
        for (const i of range(s.banniere.length)) if (s.banniere[i] === win) s.pouvoir[i]! += Math.round(((at === PALAIS ? s.r.prime : 10) * p.apport[i]!) / Math.max(1, part[win]!)) + (juste.has(i) ? 2 : 0);
        p.apport = p.apport.map(() => 0);
      }
    }
    // la rente d'un bastion va aux membres qui ont réussi leur assaut ou leur garde de la manche
    const palais = s.places[PALAIS]!.tenu;
    for (const b of range(BANNIERES)) { const who = range(s.banniere.length).filter((i) => s.banniere[i] === b), held = s.places.slice(0, PALAIS).filter((p) => p.tenu === b).length; if (held && who.length) { for (const i of who) if (juste.has(i)) s.pouvoir[i]! += Math.max(1, Math.round((held * s.r.rente * Math.max(1, s.u)) / who.length)); ev.push({ k: "rente", t: b, n: held }); } }
    if (palais === null) {
      const c = s.places[s.cible]!, blow = Math.round(s.r.contre * Math.max(0.5, s.u));
      if (c.tenu !== null) { c.pv -= blow; ev.push({ k: "contre-attaque", t: s.cible, n: blow }); if (c.pv <= 0) { c.tenu = null; c.pv = Math.round(c.max * 0.7); ev.push({ k: "bastion-perdu", t: s.cible }); } } else c.pv = Math.min(c.max, c.pv + Math.round(blow / 3));
    }
    if (palais !== null) return bilan(s, { reason: `banniere-${palais}`, scores: s.pouvoir, won: (i) => s.banniere[i] === palais && s.bien[i]! * 2 >= s.faits[i]! && s.bien[i]! > 0 });
    if (s.round >= s.rounds) return bilan(s, { reason: "ordre-tient", scores: s.pouvoir, won: (i) => s.pouvoir[i]! >= s.seuil });
    if (!open && ouvert(s)) ev.push({ k: "palais-ouvert" });
    s.round++; const held = range(PALAIS).filter((i) => s.places[i]!.tenu !== null); s.cible = held.length ? held[Math.floor(r.next() * held.length)]! : r.int(0, 3); ev.push({ k: "menace", t: s.cible });
    return null;
  },
  view: (s, i) => ({
    choix: s.round === 1, round: s.round, rounds: s.rounds, cible: s.round === 1 ? null : s.cible, ouvert: ouvert(s), rente: Math.round(s.r.rente * Math.max(1, s.u)), seuil: s.seuil, ma: i === null ? null : s.banniere[i]!,
    lieux: s.places.map((p, k) => ({ ...sujet(p.topic), pv: Math.max(0, p.pv), max: p.max, tenu: p.tenu, ferme: k === PALAIS && !ouvert(s) })), joueurs: s.banniere.map((banniere, k) => ({ banniere, pouvoir: s.pouvoir[k]!, trahisons: s.trahisons[k]! })),
    effectifs: range(s.variant === "deux-bannieres" ? 2 : BANNIERES).map((b) => s.banniere.filter((x) => x === b).length),
  }),
});
