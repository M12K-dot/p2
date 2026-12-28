/**
 * La Bataille des Alliances. Une œuvre commune à finir, et chacun son intérêt.
 *
 * Une manche a trois temps : proposer une alliance avec un partage et une garantie ; signer une des offres
 * reçues ou rester seul ; puis agir, en tenant parole ou en trahissant. La garantie est bloquée à la
 * signature : le traître la perd au profit de l'autre. Chacun porte un objectif secret. À la fin, si l'œuvre
 * est achevée, tous votent le partage du fonds commun.
 */
import { RuleError, drawTopics, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { autre, bilan, mode, nombre, parmi, range, sujet, z, type Base, type Sujet } from "./commun";
import { OBJECTIFS, type Objectif, PARTAGES, type Partage, force } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(5).default(3), shortRounds: z.int().min(2).max(4).default(2), pot: z.int().min(6).max(100).default(26), seul: z.int().min(1).max(60).default(9), vol: z.int().min(50).max(100).default(85), garantieMax: z.int().min(0).max(40).default(12), depart: z.int().min(0).max(100).default(20), objectif: z.int().min(0).max(80).default(18), oeuvre: z.int().min(10).max(100).default(50), fonds: z.int().min(0).max(60).default(12),
});
type R = z.infer<typeof Rules>;
export type AlliancePhase = "offre" | "signature" | "action" | "vote";
type Offre = { a: number; part: number; garantie: number };
type Pacte = { a: number; b: number; part: number; garantie: number };
type Fiche = { allies: number[]; tenues: number; trahies: number; seul: number; points: number; bon: number; objectif: Objectif };
type S = Base & { r: R; phase: AlliancePhase; offres: (Offre | null)[]; pactes: Pacte[]; fiches: Fiche[]; oeuvre: number; but: number; sujets: Topic[] };
export type AlliancesChoice = { a: number; part: number; garantie: number } | { seul: true } | { signe: number } | { act: "tenir" | "trahir" } | { vote: Partage };
export type AlliancesView = {
  phase: AlliancePhase; round: number; rounds: number; sujet: Sujet; oeuvre: number; but: number; garantieMax: number; pot: number; seul: number; vol: number; fonds: number; bonus: number;
  moi: { objectif: Objectif; avance: number; besoin: number; recues: { de: number; part: number; garantie: number }[]; envoyee: Offre | null; pacte: { avec: number; part: number; garantie: number } | null } | null;
  joueurs: { points: number; trahies: number; tenues: number; pacte: number | null }[];
};
const besoin = (s: S, o: Objectif) => ({ fidele: 2, diplomate: s.rounds >= 3 ? 3 : 2, traitre: 1, solitaire: 1 })[o];
const avance = (f: Fiche) => ({ fidele: f.trahies ? 0 : f.tenues, diplomate: new Set(f.allies).size, traitre: f.trahies === 1 ? 1 : 0, solitaire: f.seul })[f.objectif];
const pacteDe = (s: S, i: number) => s.pactes.find((p) => p.a === i || p.b === i) ?? null;
/** Ce que touche `i` dans son pacte, en pourcentage. */
const partDe = (p: Pacte, i: number) => (p.a === i ? 100 - p.part : p.part);

export const alliances = mode<S, AlliancesChoice, AlliancesView, R>({
  rules: Rules, variants: ["classique", "parole-publique"], seats: { min: 4, max: 12, fill: 6 }, tunable: ["rounds", "shortRounds", "pot", "garantieMax", "vol", "oeuvre", "niveau"],
  setup(o, r, base) {
    const n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds, bag = r.shuffle(range(n).map((i) => OBJECTIFS[i % 4]!));
    return { ...base, rounds: rounds + 1, r: o.rules, phase: "offre", offres: o.seats.map(() => null), pactes: [], fiches: bag.map((objectif) => ({ allies: [], tenues: 0, trahies: 0, seul: 0, points: o.rules.depart, bon: 0, objectif })), oeuvre: 0, but: Math.max(1, Math.round((n * rounds * o.rules.oeuvre) / 100)), sujets: drawTopics(o.topics, rounds, r) };
  },
  check(s, i, raw) {
    const n = s.fiches.length;
    switch (s.phase) {
      case "offre": if (field(raw, "seul") === true) return { seul: true }; return { a: autre(raw, "a", n, i), part: nombre(raw, "part", 20, 80), garantie: nombre(raw, "garantie", 0, Math.min(s.r.garantieMax, s.fiches[i]!.points)) };
      case "signature": { if (field(raw, "seul") === true) return { seul: true }; const j = autre(raw, "signe", n, i); if (s.offres[j]?.a !== i) throw new RuleError("pas-d-offre"); if (s.offres[j]!.garantie > s.fiches[i]!.points) throw new RuleError("garantie"); return { signe: j }; }
      case "action": return { act: parmi(raw, "act", ["tenir", "trahir"] as const) };
      case "vote": return { vote: parmi(raw, "vote", PARTAGES) };
    }
  },
  demand: (s, _i, c) => ("act" in c ? { topic: s.sujets[s.round - 1]!.id, difficulty: s.base } : null),
  // le camp, c'est le pacte : un guerrier allié n'agit que si l'élève a réussi
  camp: (s, i) => { const p = s.phase === "action" ? pacteDe(s, i) : null; return p && s.pactes.indexOf(p); },
  shares: (s, a, b) => s.variant === "parole-publique" && s.phase === "action" && pacteDe(s, a) !== null && pacteDe(s, a) === pacteDe(s, b),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, J = v.joueurs, trust = (j: number) => (J[j]!.tenues + 1) / (J[j]!.tenues + J[j]!.trahies * 2 + 2), others = range(J.length).filter((j) => j !== t.me);
    if (v.phase === "offre") {
      if (me.objectif === "solitaire" && me.avance < me.besoin && t.r.next() < 0.5) return { seul: true };
      const a = [...others].sort((x, y) => trust(y) - trust(x) + (t.r.next() - 0.5) * 0.5)[0]!;
      return { a, part: k.loyaute > 0.6 ? 50 : k.audace > 0.6 ? 40 : 50, garantie: Math.min(J[t.me]!.points, k.mefiance > 0.45 ? v.garantieMax : Math.round(v.garantieMax / 2)) };
    }
    if (v.phase === "signature") {
      if (me.objectif === "solitaire" && me.avance < me.besoin) return { seul: true };
      const best = me.recues.filter((o) => o.garantie <= J[t.me]!.points).map((o) => ({ o, w: o.part / 100 + trust(o.de) * (0.4 + k.mefiance) + o.garantie / 60 })).sort((x, y) => y.w - x.w)[0];
      return best && best.w > 0.75 ? { signe: best.o.de } : { seul: true };
    }
    if (v.phase === "vote") { const top = Math.max(...J.map((x) => x.points)); return { vote: J[t.me]!.points >= top * 0.8 ? "merite" : !J[t.me]!.trahies && J.some((x) => x.trahies) ? "fideles" : "egal" }; }
    if (!me.pacte) return { act: "tenir" };
    const g = me.pacte.garantie, tempt = (v.pot * v.vol) / 100 - (v.pot * me.pacte.part) / 100 - g, want = me.objectif === "traitre" ? (J[t.me]!.trahies ? -0.6 : 0.55) : me.objectif === "fidele" ? -0.6 : 0;
    return { act: 1 - k.loyaute + want + tempt / 80 - (v.round < v.rounds - 1 ? 0.12 : 0) > 0.78 ? "trahir" : "tenir" };
  },
  resolve(s, moves, _r, ev) {
    const F = s.fiches, by = new Map(moves.map((m) => [m.seat, m]));
    if (s.phase === "offre") { s.offres = F.map((_, i) => { const c = by.get(i)?.choice; return c && "a" in c ? { a: c.a, part: c.part, garantie: c.garantie } : null; }); s.offres.forEach((o, i) => { if (o) ev.push({ k: "propose", s: i, o: o.a, to: [i, o.a] }); }); ev.push({ k: "offres", n: s.offres.filter(Boolean).length }); s.phase = "signature"; return null; }
    if (s.phase === "signature") {
      const taken = new Set<number>(), sign = moves.flatMap((m) => (m.choice && "signe" in m.choice ? [{ b: m.seat, a: m.choice.signe }] : []));
      // deux signatures croisées d'abord ; ensuite, qui a le moins de points passe en premier
      const mutual = (x: { a: number; b: number }) => Number(sign.some((y) => y.a === x.b && y.b === x.a));
      for (const x of sign.sort((p, q) => mutual(q) - mutual(p) || F[p.b]!.points - F[q.b]!.points || p.b - q.b)) {
        if (taken.has(x.a) || taken.has(x.b)) continue; const o = s.offres[x.a]!; if (o.garantie > Math.min(F[x.a]!.points, F[x.b]!.points)) continue;
        taken.add(x.a).add(x.b); s.pactes.push({ a: x.a, b: x.b, part: o.part, garantie: o.garantie }); F[x.a]!.points -= o.garantie; F[x.b]!.points -= o.garantie; F[x.a]!.allies.push(x.b); F[x.b]!.allies.push(x.a); ev.push({ k: "pacte", s: x.a, o: x.b });
      }
      s.phase = "action"; return null;
    }
    if (s.phase === "action") {
      const good = (i: number) => { const m = by.get(i); return !!m && m.choice !== null && hit(m); }, force = (i: number) => (good(i) ? by.get(i)!.strength : 0), veut = (i: number) => { const c = by.get(i)?.choice; return !!c && "act" in c && c.act === "trahir"; }, betray = (i: number) => veut(i) && good(i); // une trahison ratée ne part pas
      for (const i of range(F.length)) { if (good(i)) { F[i]!.bon++; s.oeuvre++; } }
      for (const p of s.pactes) {
        const pot = Math.round((s.r.pot * (force(p.a) + force(p.b))) / 2 + (good(p.a) && good(p.b) ? s.r.pot * 0.25 : 0)), [x, y] = [betray(p.a), betray(p.b)];
        const give = (i: number, n: number) => { F[i]!.points += Math.round(n); ev.push({ k: "gagne", s: i, n: Math.round(n) }); };
        if (x && y) { for (const i of [p.a, p.b]) { F[i]!.trahies++; give(i, pot * 0.2); } ev.push({ k: "double-trahison", s: p.a, o: p.b }); }
        else if (x || y) { const t = x ? p.a : p.b, v = x ? p.b : p.a; F[t]!.trahies++; if (good(v)) F[v]!.tenues++; ev.push({ k: "trahit", s: t, o: v }); give(t, (pot * s.r.vol) / 100); give(v, (good(v) ? (pot * (100 - s.r.vol)) / 100 : 0) + p.garantie * 2); }
        else { for (const i of [p.a, p.b]) { if (good(i)) F[i]!.tenues++; else if (by.get(i)?.choice) ev.push({ k: "main-vide", s: i }); give(i, (good(i) ? (pot * partDe(p, i)) / 100 : 0) + p.garantie); } ev.push({ k: "tient", s: p.a, o: p.b }); }
      }
      for (const i of range(F.length)) if (!pacteDe(s, i)) { if (good(i)) { F[i]!.seul++; F[i]!.points += Math.round(s.r.seul * force(i)); ev.push({ k: "seul", s: i, n: Math.round(s.r.seul * force(i)) }); } else ev.push({ k: "seul-rate", s: i }); }
      ev.push({ k: "oeuvre", n: s.oeuvre }); s.pactes = []; s.offres = F.map(() => null); s.round++;
      if (s.round < s.rounds) { s.phase = "offre"; return null; }
      if (s.oeuvre >= s.but) { s.phase = "vote"; ev.push({ k: "oeuvre-finie" }); return null; }
      ev.push({ k: "oeuvre-manquee" }); return fin(s, ev);
    }
    const votes = moves.flatMap((m) => (m.choice && "vote" in m.choice ? [m.choice.vote] : [])), best = [...PARTAGES].sort((a, b) => votes.filter((v) => v === b).length - votes.filter((v) => v === a).length)[0]!, fund = s.r.fonds * F.length;
    const w = F.map((f) => (!f.bon ? 0 : best === "egal" ? 1 : best === "merite" ? f.bon : f.trahies ? 0 : 1)), sum = w.reduce((a, b) => a + b, 0) || 1; F.forEach((f, i) => { f.points += Math.round((fund * w[i]!) / sum); }); ev.push({ k: "partage", x: best });
    return fin(s, ev);
  },
  view(s, i) {
    const p = i === null ? null : pacteDe(s, i), f = i === null ? null : s.fiches[i]!;
    return {
      phase: s.phase, round: s.round, rounds: s.rounds, sujet: sujet(s.sujets[Math.min(s.round, s.sujets.length) - 1]!), oeuvre: s.oeuvre, but: s.but, garantieMax: s.r.garantieMax, pot: s.r.pot, seul: s.r.seul, vol: s.r.vol, fonds: s.r.fonds, bonus: s.r.objectif,
      moi: i === null || !f ? null : { objectif: f.objectif, avance: avance(f), besoin: besoin(s, f.objectif), envoyee: s.offres[i]!, recues: s.phase === "signature" ? s.offres.flatMap((o, de) => (o?.a === i ? [{ de, part: o.part, garantie: o.garantie }] : [])) : [], pacte: p ? { avec: p.a === i ? p.b : p.a, part: partDe(p, i), garantie: p.garantie } : null },
      joueurs: s.fiches.map((x, k) => { const q = pacteDe(s, k); return { points: x.points, trahies: x.trahies, tenues: x.tenues, pacte: q ? (q.a === k ? q.b : q.a) : null }; }),
    };
  },
});
function fin(s: S, ev: { push(x: { k: string; s: number; x: string; n: number }): unknown }) {
  s.fiches.forEach((f, i) => { const done = avance(f) >= besoin(s, f.objectif); if (done) f.points += s.r.objectif; ev.push({ k: done ? "objectif" : "objectif-rate", s: i, x: f.objectif, n: done ? s.r.objectif : 0 }); });
  return bilan(s, { reason: s.oeuvre >= s.but ? "oeuvre-finie" : "oeuvre-manquee", scores: s.fiches.map((f) => f.points) });
}
