/**
 * Le Jeu à information cachée. Un coffre, quatre cadrans, et des indices éparpillés entre les joueurs.
 *
 * Personne ne peut l'ouvrir seul au départ. À chaque tour on agit (fouiller un cadran, vérifier un indice
 * reçu, ou tenter la combinaison) et l'on peut transmettre un indice à quelqu'un, ou à tous. Selon la
 * variante, un indice transmis peut être faux : il reste « non vérifié » jusqu'à une épreuve réussie.
 */
import { RuleError, clone, drawTopics, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { bilan, liste, mode, nombre, range, sujet, z, type Base, type Sujet } from "./commun";
import { CADRANS, CRANS, type Jeu, possibles } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(4).max(14).default(9), shortRounds: z.int().min(3).max(10).default(6), indices: z.int().min(1).max(8).default(5), ouvre: z.int().min(5).max(200).default(40), avance: z.int().min(0).max(30).default(6), rate: z.int().min(0).max(60).default(8), partage: z.int().min(0).max(20).default(3), entraide: z.int().min(0).max(60).default(12),
});
type R = z.infer<typeof Rules>;
/** « Le cadran `f` n'est pas sur le cran `o`. » `de` : qui l'a transmis ; `sur` : vérifié ou trouvé soi-même. */
type Indice = { f: number; o: number; de: number | null; sur: boolean; vrai: boolean };
type S = Base & { r: R; code: number[]; sujets: Topic[]; mains: Indice[][]; score: number[]; ouvert: (number | null)[]; dons: number[]; menti: number[] };
export type CacheeChoice = ({ act: "fouiller"; f: number } | { act: "verifier"; indice: number } | { act: "conclure"; code: number[] }) & { don?: { indice: number; a: number; faux: boolean } };
export type CacheeView = {
  round: number; rounds: number; peutMentir: boolean; cadrans: Sujet[]; gain: number; rate: number; partage: number; moi: { indices: { f: number; o: number; de: number | null; sur: boolean }[]; ouvert: boolean; code: number[] | null } | null;
  joueurs: { score: number; ouvert: number | null; dons: number; indices: number; pris: number }[];
};
const has = (l: readonly Indice[], f: number, o: number) => l.some((x) => x.f === f && x.o === o && x.sur);

export const cachee = mode<S, CacheeChoice, CacheeView, R>({
  rules: Rules, variants: ["confiance", "mefiance"], seats: { min: 1, max: 8, fill: 4 }, tunable: ["rounds", "shortRounds", "indices", "rate", "niveau"],
  setup(o, r, base) {
    const n = o.seats.length, code = range(CADRANS).map(() => r.int(0, CRANS - 1)), all = r.shuffle(range(CADRANS).flatMap((f) => range(CRANS).filter((x) => x !== code[f]).map((x) => ({ f, o: x })))), mains: Indice[][] = o.seats.map(() => []);
    // chacun reçoit autant d'indices, tous vrais ; ensemble ils ne suffisent pas toujours, il faudra fouiller
    for (let k = 0; k < n * o.rules.indices; k++) { const me = mains[k % n]!, x = all[(k + Math.floor(k / all.length)) % all.length]!; if (!has(me, x.f, x.o)) me.push({ ...x, de: null, sur: true, vrai: true }); }
    return { ...base, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, code, sujets: drawTopics(o.topics, CADRANS, r), mains, score: o.seats.map(() => 0), ouvert: o.seats.map(() => null), dons: o.seats.map(() => 0), menti: o.seats.map(() => 0) };
  },
  active: (s, i) => s.ouvert[i] === null,
  check(s, i, raw) {
    const mine = s.mains[i]!, act = field(raw, "act"), d = field(raw, "don"); let don: { indice: number; a: number; faux: boolean } | undefined;
    if (d !== undefined && d !== null) { const a = nombre(d, "a", -1, s.mains.length - 1), faux = field(d, "faux") === true; if (a === i) throw new RuleError("soi-meme"); if (faux && s.variant !== "mefiance") throw new RuleError("parole"); if (!mine.length) throw new RuleError("sans-indice"); don = { indice: nombre(d, "indice", 0, mine.length - 1), a, faux }; }
    const extra = don ? { don } : {};
    if (act === "fouiller") return { act, f: nombre(raw, "f", 0, CADRANS - 1), ...extra };
    if (act === "verifier") { const k = nombre(raw, "indice", 0, Math.max(0, mine.length - 1)); if (!mine[k] || mine[k]!.sur) throw new RuleError("deja-sur"); return { act, indice: k, ...extra }; }
    if (act === "conclure") return { act, code: liste(raw, "code", CADRANS, 0, CRANS - 1), ...extra };
    throw new RuleError("invalide");
  },
  demand: (s, i, c) => (c.act === "conclure" ? null : { topic: s.sujets[c.act === "fouiller" ? c.f : s.mains[i]![c.indice]!.f]!.id, difficulty: s.base }),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, sure = me.indices.filter((x) => x.sur || (!v.peutMentir && x.de !== null)), open = range(CADRANS).map((f) => possibles(sure, f)), combos = open.reduce((n, x) => n * Math.max(1, x.length), 1), last = v.round >= v.rounds;
    const mates = range(v.joueurs.length).filter((j) => j !== t.me && v.joueurs[j]!.ouvert === null), give = sure.length && mates.length && t.r.next() < 0.35 + k.loyaute * 0.55 ? { don: { indice: me.indices.indexOf(t.r.pick(sure)), a: k.loyaute > 0.6 && t.r.next() < 0.4 ? -1 : [...mates].sort((a, b) => v.joueurs[b]!.dons - v.joueurs[a]!.dons)[0]!, faux: v.peutMentir && t.r.next() < k.bluff * 0.4 } } : {};
    if (combos === 1 || (combos === 2 && (last || k.audace > 0.8)) || (last && combos <= 6)) return { act: "conclure", code: open.map((x) => (x.length ? t.r.pick(x) : 0)), ...give };
    const doubt = me.indices.findIndex((x) => !x.sur && open[x.f]!.length > 1 && open[x.f]!.includes(x.o)); if (doubt >= 0 && t.r.next() < 0.3 + k.mefiance * 0.4) return { act: "verifier", indice: doubt, ...give };
    return { act: "fouiller", f: range(CADRANS).sort((a, b) => open[b]!.length - open[a]!.length)[0]!, ...give };
  },
  resolve(s, moves, r, ev) {
    const gifts: { a: number; x: Indice }[] = [];
    for (const m of moves) {
      const c = m.choice, mine = s.mains[m.seat]!; if (!c) continue;
      // l'indice accompagne une action réussie : après une erreur, il reste dans la main
      if (c.don && (c.act === "conclure" || hit(m))) {
        const x = mine[c.don.indice]!, to = c.don.a === -1 ? range(s.mains.length).filter((j) => j !== m.seat && s.ouvert[j] === null) : [c.don.a].filter((j) => s.ouvert[j] === null);
        // un faux indice écarte le bon cran : c'est le seul mensonge qui trompe vraiment
        const o = c.don.faux ? s.code[x.f]! : x.o; for (const a of to) gifts.push({ a, x: { f: x.f, o, de: m.seat, sur: false, vrai: o !== s.code[x.f] } });
        if (to.length) { s.dons[m.seat]!++; if (c.don.faux) s.menti[m.seat]!++; else s.score[m.seat]! += s.r.partage; ev.push({ k: "transmet", s: m.seat, ...(c.don.a >= 0 ? { o: c.don.a } : {}) }); }
      }
      if (c.act === "fouiller") {
        const free = range(CRANS).filter((o) => o !== s.code[c.f] && !has(mine, c.f, o));
        if (!hit(m)) ev.push({ k: "rien", s: m.seat, t: c.f }); else if (!free.length) { s.score[m.seat]! += 2; ev.push({ k: "cadran-sur", s: m.seat, t: c.f, to: [m.seat] }); } else { const o = r.pick(free), old = mine.find((x) => x.f === c.f && x.o === o); if (old) old.sur = true; else mine.push({ f: c.f, o, de: null, sur: true, vrai: true }); s.score[m.seat]! += 2; ev.push({ k: "trouve", s: m.seat, t: c.f, n: o, to: [m.seat] }); ev.push({ k: "fouille", s: m.seat, t: c.f }); }
      }
      if (c.act === "verifier") { const x = mine[c.indice]!; if (!hit(m)) ev.push({ k: "rien", s: m.seat, t: x.f }); else if (x.vrai) { x.sur = true; s.score[m.seat]! += 2; ev.push({ k: "confirme", s: m.seat, t: x.f, to: [m.seat] }); } else { const liar = x.de; s.mains[m.seat] = mine.filter((y) => y !== x); s.score[m.seat]! += 5; if (liar !== null) { s.score[liar] = Math.max(0, s.score[liar]! - 5); ev.push({ k: "mensonge", s: m.seat, o: liar }); } } }
      if (c.act === "conclure") { if (c.code.every((x, f) => x === s.code[f])) { s.ouvert[m.seat] = s.round; s.score[m.seat]! += s.r.ouvre + s.r.avance * (s.rounds - s.round); ev.push({ k: "ouvre", s: m.seat }); } else { s.score[m.seat] = Math.max(0, s.score[m.seat]! - s.r.rate); ev.push({ k: "bloque", s: m.seat, n: s.r.rate }); } }
    }
    for (const g of gifts) { const l = s.mains[g.a]!; if (!l.some((x) => x.f === g.x.f && x.o === g.x.o)) { l.push(g.x); ev.push({ k: "recoit", s: g.a, o: g.x.de!, to: [g.a] }); } }
    if (s.round >= s.rounds || s.ouvert.every((x) => x !== null)) {
      const n = s.ouvert.filter((x) => x !== null).length; if (n * 2 >= s.ouvert.length && s.ouvert.length > 1) s.ouvert.forEach((x, i) => { if (x !== null || s.dons[i]! > s.menti[i]!) s.score[i]! += s.r.entraide; });
      ev.push({ k: "code", x: s.code.join("") });
      return bilan(s, { reason: n ? "coffre-ouvert" : "coffre-ferme", scores: s.score, won: (i) => s.ouvert[i] !== null });
    }
    s.round++; return null;
  },
  view: (s, i) => ({
    round: s.round, rounds: s.rounds, peutMentir: s.variant === "mefiance", cadrans: s.sujets.map(sujet), gain: s.r.ouvre + s.r.avance * (s.rounds - s.round), rate: s.r.rate, partage: s.r.partage,
    moi: i === null ? null : { indices: s.mains[i]!.map(({ f, o, de, sur }) => ({ f, o, de, sur })), ouvert: s.ouvert[i] !== null, code: s.ouvert[i] !== null ? clone(s.code) : null },
    joueurs: s.score.map((score, k) => ({ score, ouvert: s.ouvert[k]!, dons: s.dons[k]!, indices: s.mains[k]!.length, pris: s.mains[k]!.filter((x) => x.de !== null).length })),
  }),
});
