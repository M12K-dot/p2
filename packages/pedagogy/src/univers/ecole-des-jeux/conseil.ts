/**
 * Le Conseil des élèves. Une présidence, deux conseillers, et tous ceux qui veulent leur place.
 *
 * Une session a quatre temps : deux séances de défis officiels, une élection, puis l'exercice du pouvoir.
 * Un défi se gagne en répondant mieux que celui qu'on vise ; on prend alors sa place. La présidence élue
 * choisit la loi de la session suivante, parmi celles que l'administration permet. À la dernière session,
 * l'élection devient une motion de destitution. Le prestige accumulé donne la victoire.
 */
import { PASS, RuleError, drawTopics, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { autre, bilan, mode, moyenne, nombre, oui, range, sujet, z, type Base, type Sujet } from "./commun";
import { LOIS, type Loi, force } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(5).default(3), shortRounds: z.int().min(2).max(4).default(2), defi: z.int().min(1).max(30).default(6), defense: z.int().min(0).max(20).default(4), etude: z.int().min(0).max(20).default(3),
  presidence: z.int().min(0).max(40).default(10), conseiller: z.int().min(0).max(30).default(6), parjure: z.int().min(0).max(30).default(6), portee: z.int().min(1).max(6).default(2),
  loiDouble: z.int().min(0).max(1).default(1), loiAudace: z.int().min(0).max(1).default(1), loiTreve: z.int().min(0).max(1).default(1), loiSolidaire: z.int().min(0).max(1).default(1), loiEtude: z.int().min(0).max(1).default(1),
});
type R = z.infer<typeof Rules>;
const permises = (r: R): Loi[] => LOIS.filter((l) => ({ double: r.loiDouble, audace: r.loiAudace, treve: r.loiTreve, solidaire: r.loiSolidaire, etude: r.loiEtude })[l] === 1);
export type ConseilPhase = "defi1" | "defi2" | "vote" | "pouvoir" | "motion";
/** `rang[siège]` : 0 pour la présidence, 1 et 2 pour les conseillers. */
type S = Base & { r: R; phase: ConseilPhase; rang: number[]; prestige: number[]; programme: (Loi | null)[]; loi: Loi | null; sujets: Topic[]; tour: number; candidats: number[]; elu: Loi | null; victoires: number[] };
export type ConseilChoice = { defi: number } | { garde: true } | { vote: number } | { loi: Loi } | { soutien: number } | { etude: true } | { motion: boolean };
export type ConseilView = {
  phase: ConseilPhase; round: number; rounds: number; loi: Loi | null; lois: Loi[]; sujet: Sujet; moi: { rang: number; cibles: number[]; role: "presidence" | "conseil" | "eleve" } | null; candidats: number[]; promesse: Loi | null;
  joueurs: { rang: number; prestige: number; programme: Loi | null; victoires: number }[]; bareme: { defi: number; defense: number; etude: number; presidence: number; conseiller: number; parjure: number };
};
const cibles = (s: S, i: number): number[] => {
  const mine = s.rang[i]!, reach = s.loi === "audace" ? s.r.portee + 3 : s.r.portee;
  return range(s.rang.length).filter((j) => s.rang[j]! < mine && mine - s.rang[j]! <= reach && !(s.loi === "treve" && s.phase === "defi1" && s.rang[j]! < 3)).sort((a, b) => s.rang[b]! - s.rang[a]!);
};
const top = (s: S, k: number) => range(s.rang.length).sort((a, b) => s.prestige[b]! - s.prestige[a]! || s.rang[a]! - s.rang[b]!).slice(0, k);
const swap = (s: S, a: number, b: number) => { [s.rang[a], s.rang[b]] = [s.rang[b]!, s.rang[a]!]; };
const role = (s: S, i: number) => (s.rang[i] === 0 ? "presidence" : s.rang[i]! < 3 ? "conseil" : "eleve");

export const conseil = mode<S, ConseilChoice, ConseilView, R>({
  rules: Rules, variants: ["classique", "contestation"], seats: { min: 4, max: 12, fill: 6 }, tunable: ["rounds", "shortRounds", "loiDouble", "loiAudace", "loiTreve", "loiSolidaire", "loiEtude", "niveau"],
  setup(o, r, base) {
    const n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds, order = r.shuffle(range(n)), lois = permises(o.rules), rang = o.seats.map(() => 0);
    // les élèves entrent par le bas : les premières places reviennent d'abord aux guerriers de l'arène
    [...order.filter((i) => o.seats[i]!.bot), ...order.filter((i) => !o.seats[i]!.bot)].forEach((seat, k) => { rang[seat] = k; });
    return { ...base, rounds, r: o.rules, phase: "defi1", rang, prestige: o.seats.map(() => 0), programme: range(n).map((i) => (lois.length ? lois[(i + r.int(0, lois.length - 1)) % lois.length]! : null)), loi: null, sujets: drawTopics(o.topics, rounds * 4, r), tour: 0, candidats: [], elu: null, victoires: o.seats.map(() => 0) };
  },
  check(s, i, raw) {
    switch (s.phase) {
      case "defi1": case "defi2": { if (field(raw, "garde") === true) return { garde: true }; const j = autre(raw, "defi", s.rang.length, i); if (!cibles(s, i).includes(j)) throw new RuleError("hors-portee"); return { defi: j }; }
      case "vote": { const j = nombre(raw, "vote", 0, s.rang.length - 1); if (!s.candidats.includes(j)) throw new RuleError("pas-candidat"); if (j === i && s.candidats.length > 1) throw new RuleError("soi-meme"); return { vote: j }; }
      case "pouvoir": {
        const who = role(s, i);
        if (who === "presidence" && permises(s.r).length) { const l = permises(s.r).find((x) => x === field(raw, "loi")); if (!l) throw new RuleError("loi-interdite"); return { loi: l }; }
        if (who === "conseil") return { soutien: autre(raw, "soutien", s.rang.length, i) };
        if (field(raw, "etude") !== true) throw new RuleError("invalide"); return { etude: true };
      }
      case "motion": return { motion: oui(raw, "motion") };
    }
  },
  demand: (s, _i, c) => ("vote" in c || "loi" in c || "soutien" in c ? null : { topic: s.sujets[s.tour % s.sujets.length]!.id, difficulty: "defi" in c ? (Math.min(3, s.base + 1) as 1 | 2 | 3) : s.base }),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, J = v.joueurs;
    if (v.phase === "defi1" || v.phase === "defi2") {
      if (!me.cibles.length || t.esprit.a + k.audace * 0.4 < 0.7) return { garde: true };
      // l'audacieux vise haut, le prudent la place juste au-dessus
      return { defi: me.cibles[k.audace > 0.65 ? me.cibles.length - 1 : 0]! };
    }
    if (v.phase === "vote") { const list = v.candidats.filter((j) => j !== t.me), low = me.rang > J.length / 2, fav = (l: Loi | null) => (l === "solidaire" ? (low ? 3 : 0) : l === "audace" ? (low ? 2 : 0) : l === "treve" ? (low ? 0 : 3) : l === "double" ? k.audace * 3 : 1); return { vote: [...(list.length ? list : v.candidats)].sort((a, b) => fav(J[b]!.programme) - fav(J[a]!.programme) || (k.mefiance > 0.5 ? J[a]!.prestige - J[b]!.prestige : J[b]!.prestige - J[a]!.prestige))[0]! }; }
    if (v.phase === "motion") return { motion: me.role === "eleve" ? t.r.next() < 0.45 + k.audace * 0.4 : me.role === "conseil" ? t.r.next() > k.loyaute : false };
    if (me.role === "presidence" && v.lois.length) return { loi: v.promesse && k.loyaute > 0.35 ? v.promesse : v.lois.includes("treve") ? "treve" : v.lois[0]! };
    if (me.role === "conseil") return { soutien: range(J.length).filter((j) => j !== t.me).sort((a, b) => J[a]!.prestige - J[b]!.prestige)[0] ?? 0 };
    return { etude: true };
  },
  resolve(s, moves, _r, ev) {
    const gain = (i: number, n: number, x: string) => { const k = Math.round(n * (s.loi === "solidaire" && s.rang[i]! >= Math.ceil(s.rang.length / 2) ? 1.5 : 1)); s.prestige[i] = Math.max(0, s.prestige[i]! + k); if (k) ev.push({ k: k > 0 ? "prestige" : "perd-prestige", s: i, n: Math.abs(k), x }); };
    const by = new Map(moves.map((m) => [m.seat, m])), force = (i: number) => by.get(i)?.strength ?? 0;
    s.tour++;
    if (s.phase === "defi1" || s.phase === "defi2") {
      const before = [...s.rang], twice = s.loi === "double" ? 2 : 1;
      for (const m of moves) if (m.choice && "garde" in m.choice && hit(m)) gain(m.seat, (s.loi === "etude" ? 2 : 1) * s.r.etude * m.strength, "etude");
      for (const j of range(s.rang.length).sort((a, b) => before[b]! - before[a]!)) {
        const foes = moves.filter((m) => m.choice && "defi" in m.choice && m.choice.defi === j).sort((a, b) => b.strength - a.strength || before[b.seat]! - before[a.seat]!), best = foes[0];
        if (!best) continue;
        for (const f of foes) ev.push({ k: hit(f) ? "defie" : "defi-rate", s: f.seat, o: j }); // un défi raté ne part pas
        // il faut répondre mieux que lui, ou aussi bien quand la place est convoitée par plusieurs
        if (hit(best) && (best.strength > force(j) || (best.strength === force(j) && (s.variant === "contestation" || foes.filter(hit).length > 1)))) { swap(s, best.seat, j); s.victoires[best.seat]!++; ev.push({ k: "renverse", s: best.seat, o: j }); gain(best.seat, s.r.defi * twice, "defi"); }
        else { if (hit(best)) ev.push({ k: "resiste", s: j, o: best.seat }); if ((by.get(j)?.score ?? 0) >= PASS && by.get(j)?.choice) gain(j, s.r.defense * twice, "defense"); for (const f of foes) if (hit(f)) gain(f.seat, 2, "etude"); }
      }
      if (s.phase === "defi1") { s.phase = "defi2"; return null; }
      if (s.round >= s.rounds) { s.phase = "motion"; ev.push({ k: "motion" }); return null; }
      s.candidats = top(s, Math.min(3, s.rang.length)); s.phase = "vote"; ev.push({ k: "candidats" }); return null;
    }
    if (s.phase === "vote") {
      const voix = s.candidats.map((c) => moves.filter((m) => m.choice && "vote" in m.choice && m.choice.vote === c).length), max = Math.max(...voix);
      // égalité : la candidature qui a le plus de prestige l'emporte, puis celle qui vient du plus bas
      const elu = s.candidats.filter((_, k) => voix[k] === max).sort((a, b) => s.prestige[b]! - s.prestige[a]! || s.rang[b]! - s.rang[a]!)[0]!, old = s.rang.indexOf(0);
      s.candidats.forEach((c, k) => ev.push({ k: "voix", s: c, n: voix[k] })); if (elu !== old) swap(s, elu, old); s.elu = s.programme[elu] ?? null; ev.push({ k: "elu", s: elu }); gain(elu, 4, "election");
      s.phase = "pouvoir"; return null;
    }
    if (s.phase === "pouvoir") {
      const chief = s.rang.indexOf(0), c = by.get(chief)?.choice, loi = c && "loi" in c ? c.loi : s.elu;
      if (loi && s.elu && loi !== s.elu) { ev.push({ k: "parjure", s: chief }); gain(chief, -s.r.parjure, "parjure"); }
      for (const m of moves) { if (!m.choice) continue; if ("etude" in m.choice && hit(m)) gain(m.seat, s.r.etude * m.strength, "etude"); if ("soutien" in m.choice) { ev.push({ k: "soutient", s: m.seat, o: m.choice.soutien }); gain(m.choice.soutien, 3, "soutien"); gain(m.seat, 2, "soutien"); } }
      session(s, gain); s.loi = loi ?? null; if (loi) ev.push({ k: "loi", x: loi });
      s.round++; s.phase = "defi1"; s.elu = null; s.candidats = []; s.programme = s.programme.map((p, i) => { const l = permises(s.r); return l.length ? l[(l.indexOf(p ?? l[0]!) + 1 + (i % 2)) % l.length]! : null; });
      return null;
    }
    // la motion : la moyenne des réponses de chaque camp, donc le nombre ne suffit pas
    const chief = s.rang.indexOf(0), pour = moves.filter((m) => m.choice && "motion" in m.choice && m.choice.motion && m.seat !== chief), contre = moves.filter((m) => m.choice && "motion" in m.choice && (!m.choice.motion || m.seat === chief));
    const a = moyenne(pour.map((m) => m.strength)) * (pour.length ? 1 : 0), b = moyenne(contre.map((m) => m.strength)), falls = pour.length > 0 && a > b;
    ev.push({ k: falls ? "destituee" : "maintenue", s: chief, n: pour.length });
    for (const m of falls ? pour : contre) if (hit(m)) gain(m.seat, s.r.defi, "motion");
    if (falls) { const next = top(s, s.rang.length).find((i) => i !== chief)!; swap(s, next, chief); ev.push({ k: "elu", s: next }); }
    session(s, gain);
    return bilan(s, { reason: falls ? "destitution" : "fin-de-session", scores: s.prestige });
  },
  view(s, i) {
    const chief = s.rang.indexOf(0);
    return {
      phase: s.phase, round: s.round, rounds: s.rounds, loi: s.loi, lois: permises(s.r), sujet: sujet(s.sujets[s.tour % s.sujets.length]!), candidats: s.candidats, promesse: s.phase === "pouvoir" ? s.programme[chief] ?? null : null, moi: i === null ? null : { rang: s.rang[i]!, cibles: cibles(s, i), role: role(s, i) },
      joueurs: s.rang.map((rang, k) => ({ rang, prestige: s.prestige[k]!, programme: s.programme[k] ?? null, victoires: s.victoires[k]! })), bareme: { defi: s.r.defi, defense: s.r.defense, etude: s.r.etude, presidence: s.r.presidence, conseiller: s.r.conseiller, parjure: s.r.parjure },
    };
  },
});
/** Fin de session : chaque place rapporte son prestige. */
function session(s: S, gain: (i: number, n: number, x: string) => void) { s.rang.forEach((k, i) => gain(i, k === 0 ? s.r.presidence : k < 3 ? s.r.conseiller : 1, "place")); }
