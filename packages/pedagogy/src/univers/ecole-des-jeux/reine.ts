/**
 * La Reine du jeu. Le championnat du lycée, en neuf phases, avec les mécaniques des autres modes.
 *
 * Qualification, épreuve individuelle, information cachée, enchères, alliance d'un tour, bluff, défi de
 * connaissance : tout le monde joue tout et marque des points. Les quatre premiers vont en demi-finale,
 * les deux gagnants en finale. Les autres jouent les places d'honneur au même moment : personne n'attend.
 */
import { Rng } from "../../rng";
import { RuleError, drawTopics, hit, type Demand, type Fact, type Move, type Topic } from "../moteur";
import { dose, ose, trait } from "./adversaires";
import { affirmations, bilan, enonce, liste, mode, nombre, parmi, plus, range, sujet, z, type Affirmation, type Base, type Enonce, type Sujet } from "./commun";
import { cerveauDuel, epreuveDuel, jouerDuel, lireCoup, ouvrirDuel, vainqueur, veriteDuel, vueDuel, type Duel, type DuelVue } from "./duels";
import { adjuger } from "./encheres";
import { PHASES, PRIX, type ReinePhase, force } from "./regles";

const Rules = z.object({ niveau: z.int().min(0).max(3).default(0), miseMax: z.int().min(4).max(40).default(12), budget: z.int().min(6).max(60).default(20), pacte: z.int().min(4).max(60).default(16), savoir: z.int().min(2).max(60).default(12), honneur: z.int().min(2).max(40).default(8), avantage: z.int().min(0).max(20).default(4) });
type R = z.infer<typeof Rules>;
/** Une partie courte garde les neuf phases du championnat, sauf l'épreuve individuelle et le défi de connaissance. */
const COURTE: readonly ReinePhase[] = PHASES.filter((p) => p !== "individuelle" && p !== "savoir");
type S = Base & { r: R; phases: ReinePhase[]; sujets: Topic[]; score: number[]; pioche: Fact[]; table: Affirmation[]; certif: number[]; lots: (number | null)[]; duels: Duel[]; paires: [number, number][]; finalistes: number[]; demis: number[]; place: number[]; chance: boolean[]; paroles: { tenues: number; trahies: number }[] };
export type ReineChoice = { mise: number } | { niveau: 1 | 2 | 3 } | { at: number; mise: number } | { offres: number[] } | { act: "tenir" | "trahir" } | { honneur: 1 | 2 | 3 } | Record<string, unknown>;
export type ReineView = {
  phase: ReinePhase; round: number; rounds: number; phases: ReinePhase[]; sujet: Sujet; miseMax: number; budget: number; pacte: number; savoir: number; honneur: number; moi: { rang: number; duel: DuelVue | null; face: number | null; certif: { at: number; vrai: boolean } | null; honneur: boolean; prix: string[] } | null;
  table: Enonce[]; lots: (number | null)[]; joueurs: { score: number; enLice: boolean; titre: "championne" | "finaliste" | "demi" | null; tenues: number; trahies: number }[]; paires: [number, number][];
};
const phase = (s: S) => s.phases[s.round - 1]!;
const ordre = (s: S) => range(s.score.length).sort((a, b) => s.score[b]! - s.score[a]! || s.bien[b]! - s.bien[a]! || a - b);
const duelDe = (s: S, i: number): { d: Duel; c: 0 | 1; k: number } | null => { const k = s.paires.findIndex((p) => p.includes(i)); return k < 0 || !s.duels[k] ? null : { d: s.duels[k]!, c: s.paires[k]![0] === i ? 0 : 1, k }; };
const enDuel = (p: ReinePhase) => p.startsWith("bluff") || p.startsWith("demi") || p.startsWith("finale");
const voisin = (s: S, i: number) => { const o = ordre(s), k = o.indexOf(i), j = k % 2 ? k - 1 : k + 1; return j < o.length ? o[j]! : null; };
const besoin = (n: number) => 3 + (Math.floor(n / 2) + 3) * 2;

export const reine = mode<S, ReineChoice, ReineView, R>({
  rules: Rules, variants: ["classique", "revanche"], seats: { min: 4, max: 16, fill: 8 }, tunable: ["miseMax", "budget", "pacte", "niveau"], facts: (o) => besoin(o.seats),
  setup(o, r, base) {
    const n = o.seats.length, phases = [...(o.short ? COURTE : PHASES)]; if ((o.facts?.length ?? 0) < besoin(n)) throw new RuleError("sans-affirmation");
    const lie = r.int(0, 2), table = affirmations(o.facts, 3, r, (i) => i === lie);
    return { ...base, rounds: phases.length, r: o.rules, phases, sujets: drawTopics(o.topics, phases.length, r), score: o.seats.map(() => 0), pioche: o.facts!.slice(3), table, certif: o.seats.map((_, i) => i % 3), lots: [], duels: [], paires: [], finalistes: [], demis: [], place: [], chance: o.seats.map(() => false), paroles: o.seats.map(() => ({ tenues: 0, trahies: 0 })) };
  },
  check(s, i, raw) {
    const p = phase(s);
    if (enDuel(p)) { const x = duelDe(s, i); return x ? (lireCoup(x.d, x.c, raw) as Record<string, unknown>) : { honneur: nombre(raw, "honneur", 1, 3) as 1 | 2 | 3 }; }
    if (p === "qualification") return { mise: nombre(raw, "mise", 2, s.r.miseMax) };
    if (p === "individuelle" || p === "savoir") return { niveau: nombre(raw, "niveau", 1, 3) as 1 | 2 | 3 };
    if (p === "cachee") return { at: nombre(raw, "at", 0, 2), mise: nombre(raw, "mise", 1, 3) };
    if (p === "encheres") { const offres = liste(raw, "offres", 3, 0, s.r.budget); if (offres.reduce((a, b) => a + b, 0) > s.r.budget) throw new RuleError("budget"); return { offres }; }
    return { act: parmi(raw, "act", ["tenir", "trahir"] as const) };
  },
  demand(s, i, c) {
    // le lot « allègement » rend toutes les épreuves suivantes plus faciles d'un cran
    const p = phase(s), topic = s.sujets[s.round - 1]!.id, doux = (q: Demand | null) => (q && s.chance[i] ? { ...q, difficulty: plus(q.difficulty, -1) } : q);
    if (enDuel(p)) { const x = duelDe(s, i); return doux(x ? epreuveDuel(x.d) : { topic, difficulty: (c as { honneur: 1 | 2 | 3 }).honneur }); }
    if (p === "cachee" || p === "encheres") return null;
    return doux({ topic, difficulty: "niveau" in c ? (c.niveau as 1 | 2 | 3) : s.base });
  },
  verite(s, key) { const [k, c, i] = key.split("/") as [string, string, string]; if (k === "t") return s.table[Number(i)]!.vrai; const d = s.duels[Number(k)]; return d ? veriteDuel(d, Number(c) as 0 | 1, i) : true; },
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, late = me.rang > 4;
    if (me.duel) { const i = v.paires.findIndex((p) => p.includes(t.me)); return cerveauDuel(me.duel, t, `${i}/${v.paires[i]![0] === t.me ? 0 : 1}`); }
    switch (v.phase) {
      case "qualification": return { mise: dose(2, v.miseMax, t.esprit.a * 0.6 + k.audace * 0.5 - 0.1) };
      case "individuelle": case "savoir": return { niveau: ose(t.esprit, k, [1, 1.6, 2.2], late ? [0.2, 0.3, 0.3] : [0.4, 0.6, 0.8]) };
      case "cachee": { const c = me.certif!, sure = c.vrai ? undefined : c.at; if (sure !== undefined) return { at: sure, mise: 3 }; const rest = range(3).filter((i) => i !== c.at), guess = rest.find((i) => t.sait(`t/0/${i}`) === false) ?? rest.find((i) => t.sait(`t/0/${i}`) === null) ?? rest[0]!; return { at: guess, mise: t.sait(`t/0/${guess}`) === false ? 2 : 1 }; }
      case "encheres": { const w = [1, late ? 0.6 : 1.1 - t.esprit.a * 0.5, 0.5].map((x) => x * (0.6 + t.r.next() * 0.8)), sum = w.reduce((a, b) => a + b, 0), cash = v.budget * (0.5 + k.audace * 0.5); return { offres: w.map((x) => Math.floor((cash * x) / sum)) }; }
      case "alliance": return { act: k.loyaute + (t.r.next() - 0.5) * 0.3 < 0.4 ? "trahir" : "tenir" };
      default: return { honneur: ose(t.esprit, k, [1, 1.6, 2.2], [0.3, 0.4, 0.5]) };
    }
  },
  resolve(s, moves, r, ev) {
    const p = phase(s), n = s.score.length, by = new Map(moves.map((m) => [m.seat, m])), add = (i: number, k: number, name = "marque") => { const x = Math.round(k); s.score[i] = Math.max(0, s.score[i]! + x); if (x) ev.push({ k: x > 0 ? name : "perd", s: i, n: Math.abs(x) }); };
    const pull = (k: number) => { const out = range(k).map((j) => s.pioche[j % s.pioche.length]!); s.pioche = [...s.pioche.slice(k), ...s.pioche.slice(0, k)]; return out; };
    const each = <T>(f: (m: Move<ReineChoice>, c: T) => void) => { for (const m of moves) if (m.choice) f(m, m.choice as T); };
    if (enDuel(p)) {
      each<{ honneur?: number }>((m, c) => { if (typeof c.honneur === "number" && !duelDe(s, m.seat)) { if (hit(m)) add(m.seat, s.r.honneur * m.strength * (1 + 0.5 * (c.honneur - 1)), "honneur"); else ev.push({ k: "echoue", s: m.seat }); } });
      s.duels.forEach((d, k) => {
        const [a, b] = s.paires[k]!, coup = (i: number) => { const m = by.get(i); return { choix: m?.choice ?? null, score: m?.score ?? 0, force: m?.strength ?? 0 }; }, out = jouerDuel(d, [coup(a), coup(b)]);
        for (const f of out.faits) ev.push({ k: f.k, s: f.cote ? b : a, n: f.n, x: f.x, ...(f.k === "d-certifie" ? { to: [f.cote ? b : a] } : {}) });
        if (!out.fini) return;
        // une demi-finale ou une finale à égalité revient à celui qui a répondu juste le plus souvent, puis au mieux classé
        const w = vainqueur(d), o = ordre(s), win = w !== null ? (w ? b : a) : s.bien[a]! !== s.bien[b]! ? (s.bien[a]! > s.bien[b]! ? a : b) : o.indexOf(a) < o.indexOf(b) ? a : b, lose = win === a ? b : a;
        if (p === "bluff2") { add(a, d.points[0] / 2); add(b, d.points[1] / 2); return; }
        ev.push({ k: p === "demi2" ? "qualifie" : "sacre", s: win, o: lose });
        if (p === "demi2") { s.finalistes.push(win); s.demis.push(lose); } else s.place = [win, lose];
      });
    } else if (p === "qualification") each<{ mise: number }>((m, c) => (hit(m) ? add(m.seat, 6 + c.mise * m.strength) : add(m.seat, -Math.floor(c.mise / 3))));
    else if (p === "individuelle" || p === "savoir") each<{ niveau: number }>((m, c) => { const P = (p === "savoir" ? s.r.savoir : 10) * [1, 1.6, 2.2][c.niveau - 1]!; if (hit(m)) add(m.seat, P * m.strength); else ev.push({ k: "echoue", s: m.seat }); });
    else if (p === "cachee") { each<{ at: number; mise: number }>((m, c) => (s.table[c.at]!.vrai ? add(m.seat, -2 * c.mise) : add(m.seat, 5 + 3 * c.mise, "devine"))); ev.push({ k: "revele", t: s.table.findIndex((x) => !x.vrai) }); }
    else if (p === "encheres") {
      const offres = range(n).map((i) => (by.get(i)?.choice as { offres?: number[] } | null | undefined)?.offres ?? [0, 0, 0]), o = ordre(s).reverse();
      const got = adjuger(offres, range(n).map((i) => o.indexOf(i))); s.lots = got.map((x) => x.gagnant); got.forEach((x, t) => { if (x.gagnant !== null) ev.push({ k: "adjuge", s: x.gagnant, t, n: x.prix, x: PRIX[t]! }); });
      // ce qui n'est pas dépensé vaut quelques points : acheter reste un choix
      offres.forEach((_, i) => add(i, (s.r.budget - got.filter((x) => x.gagnant === i).reduce((a, x) => a + x.prix, 0)) / 4, "economise")); if (s.lots[0] !== null) add(s.lots[0]!, s.r.avantage * 2); if (s.lots[1] !== null) s.chance[s.lots[1]!] = true;
    } else if (p === "alliance") {
      const o = ordre(s), act = (i: number) => (by.get(i)?.choice as { act?: string } | null | undefined)?.act === "trahir", f = (i: number) => { const m = by.get(i); return m && m.choice && hit(m) ? m.strength : 0; };
      for (let k = 0; k < o.length; k += 2) {
        const a = o[k]!, b = o[k + 1]; if (b === undefined) { add(a, s.r.pacte * 0.5 * f(a)); continue; } const pot = s.r.pacte * (f(a) + f(b)), [x, y] = [act(a) && f(a) > 0, act(b) && f(b) > 0], won = (i: number, k: number) => { if (f(i) > 0) add(i, k); };
        s.paroles[a]![x ? "trahies" : "tenues"]++; s.paroles[b]![y ? "trahies" : "tenues"]++;
        if (x && y) { ev.push({ k: "double-trahison", s: a, o: b }); won(a, pot * 0.15); won(b, pot * 0.15); } else if (x || y) { const [t, v] = x ? [a, b] : [b, a]; ev.push({ k: "trahit", s: t, o: v }); won(t, pot * 0.7); won(v, pot * 0.1); } else { ev.push({ k: "tient", s: a, o: b }); won(a, pot / 2); won(b, pot / 2); }
      }
    }
    if (s.round >= s.rounds) {
      const o = ordre(s), rest = o.filter((i) => !s.place.includes(i) && !s.demis.includes(i)), demis = o.filter((i) => s.demis.includes(i)), final = [...s.place, ...demis, ...rest], ranks = range(n).map((i) => final.indexOf(i) + 1);
      // le score affiché suit les places : les points du titre s'ajoutent à la fin
      const bonus = [40, 25, 12, 12]; s.score = s.score.map((x, i) => x + (ranks[i]! <= 4 ? bonus[ranks[i]! - 1]! : 0));
      return bilan(s, { reason: "couronnement", scores: s.score, won: (i) => ranks[i] === 1, ordre: ranks });
    }
    s.round++; const next = phase(s), o = ordre(s), T = s.sujets[s.round - 1]!;
    const pose = (pairs: [number, number][], jeu: (k: number) => Duel["jeu"]) => { s.paires = pairs; s.duels = pairs.map((_, k) => ouvrirDuel(jeu(k), T, next.startsWith("bluff") ? s.base : plus(s.base, 1), pull(4), new Rng(r.int(1, 2 ** 30)))); };
    if (next === "bluff1") pose(range(Math.floor(n / 2)).map((k) => [o[k]!, o[n - 1 - k]!]), () => "voile");
    else if (next === "demi1") { pose([[o[0]!, o[3]!], [o[1]!, o[2]!]], (k) => (s.variant === "revanche" ? (["loupe", "compas"] as const)[k]! : "couronne")); ev.push({ k: "demi-finales" }); if (s.lots[0] !== null && s.lots[0] !== undefined) { const x = duelDe(s, s.lots[0]); if (x) x.d.points[x.c] += s.r.avantage; } }
    else if (next === "finale1") { pose([[s.finalistes[0]!, s.finalistes[1]!]], () => (s.variant === "revanche" ? "couronne" : "loupe")); ev.push({ k: "finale" }); }
    else if (!next.endsWith("2")) { s.paires = []; s.duels = []; }
    return null;
  },
  view(s, i) {
    const p = phase(s), x = i === null ? null : duelDe(s, i), after = s.finalistes.length === 2, live = (k: number) => (after ? s.finalistes.includes(k) : p.startsWith("demi") ? s.paires.some((q) => q.includes(k)) : true);
    return {
      phase: p, round: s.round, rounds: s.rounds, phases: s.phases, sujet: sujet(s.sujets[s.round - 1]!), miseMax: s.r.miseMax, budget: s.r.budget, pacte: s.r.pacte, savoir: s.r.savoir, honneur: s.r.honneur, table: p === "cachee" ? s.table.map(enonce) : [], lots: s.lots, paires: enDuel(p) ? s.paires : [],
      moi: i === null ? null : { rang: ordre(s).indexOf(i) + 1, duel: x && enDuel(p) ? vueDuel(x.d, x.c) : null, face: enDuel(p) ? (x ? s.paires[x.k]![1 - x.c]! : null) : p === "alliance" ? voisin(s, i) : null, certif: p === "cachee" ? { at: s.certif[i]!, vrai: s.table[s.certif[i]!]!.vrai } : null, honneur: enDuel(p) && !x, prix: s.lots.flatMap((w, k) => (w === i ? [PRIX[k]!] : [])) },
      joueurs: s.score.map((score, k) => ({ score, enLice: live(k), titre: s.place[0] === k ? "championne" : s.place[1] === k ? "finaliste" : s.demis.includes(k) ? "demi" : null, tenues: s.paroles[k]!.tenues, trahies: s.paroles[k]!.trahies })),
    };
  },
});
