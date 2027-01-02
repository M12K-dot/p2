/**
 * La Diplomatie (six cités). Chaque cité a des besoins. On propose un traité à une autre cité ; il se
 * signe si elle propose le même dans le délai. Un traité rapporte à chaque manche, et davantage s'il
 * arrive à son terme. On peut le dénoncer : il s'arrête après un préavis, et l'autre est dédommagée.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { CITES, camps, carnet, finRang, mieux, mot, nombre, noter, regard, sujets, val, type Apport, type Carnet, type Enseigne, type Sujet } from "./commun";

export const DiplomatieRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6), delay: z.int().min(1).max(4).default(2),
  term: z.int().min(0).max(10).default(4), pay: z.int().min(0).max(8).default(2), ties: z.int().min(1).max(5).default(3), feast: z.int().min(0).max(6).default(2),
});
type R = z.infer<typeof DiplomatieRules>;
/** Commerce, passage, secours : plus le traité dure, plus il faut attendre son terme. */
export const DUREES = [2, 3, 4] as const;
export type Traite = { a: number; b: number; genre: number; fin: number; /** La cité qui l'a dénoncé. */ rompu: number | null };
export type Offre = { de: number; a: number; genre: number; fin: number };
export type DiplomatieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; cite: number[]; camp: number[]; ens: Enseigne[]; besoin: number[][]; offres: Offre[]; traites: Traite[]; signes: [number, number][]; score: number[]; sujets: Topic[] };
export type DiplomatieChoice = { act: "proposer"; a: number; genre: number } | { act: "rompre"; a: number } | { act: "recevoir"; a: number };
export type DiplomatieView = { round: number; rounds: number; delay: number; term: number; pay: number; ties: number; feast: number; sujets: Sujet[]; ens: Enseigne[]; camp: number[]; /** Besoins de chaque cité ; null : encore cachés. */ besoin: (number[] | null)[]; offres: Offre[]; traites: Traite[]; scores: number[]; mine: number | null };
const lies = (s: DiplomatieState, c: number) => s.traites.filter((t) => t.a === c || t.b === c), entre = (s: DiplomatieState, a: number, b: number) => s.traites.find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
const sujet = (s: DiplomatieState, a: number) => s.sujets[(a + s.round * 2) % s.sujets.length]!;
export const diplomatie: Engine<DiplomatieState, DiplomatieChoice, DiplomatieView, R> = {
  rules: DiplomatieRules, variants: ["ouverte", "voilee"], seats: { min: 1, max: 36, fill: CITES }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o), { cite, camp } = camps(o, CITES, r);
    // chaque cité a les mêmes envies, dans un ordre différent : personne n'est avantagé
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, c: carnet(o.seats.length), cite, camp, ens: cite.map((c) => g.cites[c]!.ens), besoin: cite.map(() => r.shuffle([3, 2, 1])), offres: [], traites: [], signes: [], score: cite.map(() => 0), sujets: drawTopics(o.topics, 13, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.camp[i]!, shares: (s, a, b) => s.camp[a] === s.camp[b],
  check(s, i, raw) {
    const act = mot(raw, "act", ["proposer", "rompre", "recevoir"] as const), a = nombre(raw, "a", CITES), me = s.camp[i]!, t = entre(s, me, a); if (a === me) throw new RuleError("ta-propre-cite"); if (act === "recevoir") return { act, a };
    if (act === "rompre") { if (!t || t.rompu !== null) throw new RuleError("pas-de-traite"); return { act, a }; }
    if (t) throw new RuleError("deja-un-traite"); if (lies(s, me).length >= s.r.ties) throw new RuleError("trop-de-traites"); return { act, a, genre: nombre(raw, "genre", 3) };
  },
  demand: (s, _i, c) => ({ topic: sujet(s, c.a).id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.camp[i]!, free = s.cite.map((_, c) => c).filter((c) => c !== me && !entre(s, me, c));
    if (lies(s, me).length >= s.r.ties || !free.length) { const t = mieux(lies(s, me).filter((x) => x.rompu === null).concat(lies(s, me)), (x) => x.fin - s.besoin[me]![x.genre]! * 2, r); return t && t.rompu === null && t.fin > s.round + 1 && r.next() < 0.35 ? { act: "rompre", a: t.a === me ? t.b : t.a } : { act: "recevoir", a: (me + 1) % CITES }; }
    const opts = free.flatMap((a) => [0, 1, 2].map((genre) => ({ a, genre, v: s.besoin[me]![genre]! + (s.offres.some((x) => x.de === a && x.a === me && x.genre === genre) ? 3 : s.offres.some((x) => x.de === me && x.a === a && x.genre === genre) ? -1 : 0) + (s.variant === "voilee" ? 0 : s.besoin[a]![genre]! * 0.6) + r.next() })));
    const b = mieux(opts, (x) => x.v, r); return { act: "proposer", a: b.a, genre: b.genre };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = []; noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m)), sat = new Set(ok.map((m) => s.camp[m.seat]!));
    // une cité parle d'une seule voix : ce que ses membres qui ont réussi ont le plus demandé
    const voice = s.cite.map((_, c) => { const ms = ok.filter((m) => s.camp[m.seat] === c), by = new Map<string, number>(); for (const m of ms) { const k = JSON.stringify(m.choice); by.set(k, (by.get(k) ?? 0) + val(m)); } return by.size ? (JSON.parse(mieux([...by.keys()].sort(), (k) => by.get(k)!, r)) as DiplomatieChoice) : null; });
    voice.forEach((v, c) => { if (v?.act !== "rompre") return; const t = entre(s, c, v.a); if (!t || t.rompu !== null) return; t.rompu = c; t.fin = Math.min(t.fin, s.round + 1); ev.push({ k: "denonce", o: c, t: v.a, n: t.genre }); });
    voice.forEach((v, c) => {
      if (v?.act !== "proposer" || entre(s, c, v.a) || lies(s, c).length >= s.r.ties) return; const back = s.offres.find((x) => x.de === v.a && x.a === c && x.genre === v.genre), same = voice[v.a];
      if ((back || (same?.act === "proposer" && same.a === c && same.genre === v.genre)) && lies(s, v.a).length < s.r.ties) { s.traites.push({ a: Math.min(c, v.a), b: Math.max(c, v.a), genre: v.genre, fin: s.round + DUREES[v.genre]!, rompu: null }); s.signes.push([s.cite[c]!, s.cite[v.a]!]); s.offres = s.offres.filter((x) => !((x.de === c && x.a === v.a) || (x.de === v.a && x.a === c))); ev.push({ k: "traite", o: c, t: v.a, n: v.genre }); return; }
      s.offres = s.offres.filter((x) => !(x.de === c && x.a === v.a)); s.offres.push({ de: c, a: v.a, genre: v.genre, fin: s.round + s.r.delay }); ev.push({ k: "offre", o: c, t: v.a, n: v.genre });
    });
    voice.forEach((v, c) => { if (v?.act !== "recevoir") return; s.score[c]! += s.r.feast; ev.push({ k: "reception", o: c, t: v.a, n: s.r.feast }); });
    // un traité ne rapporte qu'à la cité dont quelqu'un a réussi dans la manche
    for (const c of sat) { const gain = sum(lies(s, c).map((t) => s.besoin[c]![t.genre]!)); if (gain) { s.score[c]! += gain; ev.push({ k: "revenu", o: c, n: gain }); } }
    for (const t of s.traites.filter((x) => x.fin <= s.round)) { if (t.rompu === null) { for (const c of [t.a, t.b]) s.score[c]! += s.r.term; ev.push({ k: "terme", o: t.a, t: t.b, n: s.r.term }); } else { const other = t.rompu === t.a ? t.b : t.a; s.score[other]! += s.r.pay; ev.push({ k: "rupture", o: t.rompu, t: other, n: s.r.pay }); } }
    s.traites = s.traites.filter((x) => x.fin > s.round); s.offres = s.offres.filter((x) => x.fin > s.round);
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finRang(s.c, s.score, (i) => s.camp[i]!, 3, "traites-tenus") };
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const mine = seat === null ? null : s.camp[seat]!;
    return { round: s.round, rounds: s.rounds, delay: s.r.delay, term: s.r.term, pay: s.r.pay, ties: s.r.ties, feast: s.r.feast, sujets: sujets(s.cite.map((_, c) => sujet(s, c))), ens: s.ens, camp: [...s.camp], besoin: s.besoin.map((b, c) => (s.variant === "voilee" && c !== mine && !(mine !== null && entre(s, mine, c)) ? null : [...b])), offres: s.offres.map((x) => ({ ...x })), traites: s.traites.map((x) => ({ ...x })), scores: [...s.score], mine };
  },
};
export const apportDiplomatie = (s: DiplomatieState, i: number): Apport[] => { const me = s.cite[s.camp[i]!]!, with_ = s.signes.filter((x) => x.includes(me)).map((x) => (x[0] === me ? x[1] : x[0])); return with_.length ? [{ k: "confiance", i: with_[i % with_.length]!, n: s.c.justes[i]! }] : []; };
