/**
 * La Taupe (rôle caché). On creuse ensemble, et quelqu'un renseigne le gardien.
 *
 * Trois chantiers. À chaque manche, on CREUSE à l'un d'eux, ou on SURVEILLE un camarade pour
 * savoir s'il vient de renseigner. La taupe a l'air de creuser comme les autres ; quand elle
 * renseigne et réussit, le chantier où elle se trouve est scellé : tout le travail de la manche y est
 * perdu, et un peu de la galerie s'effondre. Tout le monde apprend quel chantier a parlé, et qui s'y
 * trouvait. Le conseil vote toutes les trois manches : bien vue, la taupe ne parle plus et ne peut que
 * gêner une galerie, devant tout le monde ; mal vu, un innocent passe une manche au salon. Chaque vote
 * est gardé avec ce que le votant savait, pour le dire au bilan.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, lieu, rate, r2, tire, verbe, type Agent, type Lieu } from "./commun";

export const TaupeRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(7), every: z.int().min(2).max(5).default(3), /** Longueur du tunnel, par creuseur et par manche. */ tunnel: z.number().min(0.1).max(1).default(0.43), /** Part d'une manche de travail qui s'effondre dans une galerie scellée. */ fall: z.number().min(0).max(3).default(0.7), found: z.int().min(0).max(30).default(12),
});
type R = z.infer<typeof TaupeRules>;
export const CHANTIERS = 3;
export type Conseil = { round: number; votes: { by: number; on: number | null; /** Galeries scellées où se trouvait la personne visée, au moment du vote. */ seen: number; /** Le votant l'avait vue renseigner. */ saw: boolean }[]; leaks: number; out: number | null; mole: boolean };
type Digger = Agent & { mole: boolean; shown: boolean; away: boolean; known: { round: number; who: number; mole: boolean }[]; leaks: number; /** Dernière manche où elle a renseigné. */ last: number };
export type TaupeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; council: boolean; posts: Topic[]; done: number[]; need: number; /** La taupe est le seul élève : les guerriers creusent sans l'attendre. */ lone: boolean; leaks: { round: number; post: number; who: number[] }[]; councils: Conseil[]; agents: Digger[]; over: boolean };
export type TaupeChoice = { creuser: number } | { surveiller: number } | { renseigner: number } | { vote: number | null };
export type TaupeView = {
  round: number; rounds: number; council: boolean; nextCouncil: number; posts: (Lieu & { done: number })[]; need: number; total: number; mole: boolean; moles: number; partners: number[]; left: number;
  leaks: { round: number; post: number; who: number[] }[]; known: { round: number; who: number; mole: boolean }[]; agents: { given: number; away: boolean; shown: boolean; mole: boolean | null }[];
  /** Ce que la taupe provoque en renseignant, et si le gardien l'écoute cette manche. */ fall: number; busy: boolean;
  /** Une fois la partie finie : qui a voté contre qui, et sur quoi. */ councils: Conseil[];
};
/** Le gardien n'écoute pas la même personne deux manches de suite : à deux taupes, en démasquer une compte donc vraiment. */
const busy = (s: TaupeState, a: Digger) => a.last === s.round - 1;
const councilAfter = (s: TaupeState, round: number) => round % s.r.every === 0 && round < s.rounds;
/** Combien de fois chacun se trouvait là où le gardien a été renseigné, au prorata des présents. */
const suspicion = (s: TaupeState, by: number) => s.agents.map((a, j) => (j === by || a.shown ? 0 : s.leaks.reduce((n, l) => n + (l.who.includes(j) ? 1 / l.who.length : 0), 0) + s.agents[by]!.known.reduce((n, k) => n + (k.who === j ? (k.mole ? 9 : -0.35) : 0), 0)));

/** Ce que le votant pouvait reprocher à la personne visée, au moment du conseil. */
const charge = (s: TaupeState, by: number, on: number | null) => ({ seen: on === null ? 0 : s.leaks.filter((l) => l.who.includes(on)).length, saw: on !== null && s.agents[by]!.known.some((k) => k.who === on && k.mole) });
const eboule = (s: TaupeState) => r2((s.r.fall * s.need) / s.rounds);
/** Soupçon à partir duquel un guerrier ose voter : deux galeries scellées, ou avoir vu. */
const SEUIL = 0.8;
/** Ce que vaut le travail d'une galerie où une taupe démasquée traîne des pieds. */
const GENE = 0.5;
/**
 * Combien de bras comptent pour la longueur du tunnel. Un guerrier attend la réussite d'un élève : il pèse
 * moins qu'un élève, et moins encore quand ils sont peu à pouvoir réussir. Quand la taupe est le seul
 * élève, les guerriers creusent sans attendre personne : tous comptent, sinon elle perdrait toujours.
 * Dès qu'un autre élève joue, cette longueur ne dépend que du nombre d'élèves et ne dit rien des rôles.
 */
function bras(n: number, people: number, moles: number, lone: boolean): number {
  const two = moles === 2; if (!people) return n * (two ? 0.7 : 1); if (lone) return ((n - moles) * 0.97 + 0.35) * (two ? 0.83 : 1);
  return (people * (people === 1 ? 1 : 0.95) + (n - people) * (people === 1 ? 0.57 : people === 2 ? 0.68 : 0.83)) * (two ? 0.7 : 1);
}

export const taupe: Engine<TaupeState, TaupeChoice, TaupeView, R> = {
  rules: TaupeRules, variants: ["une", "deux"], seats: { min: 5, max: 14, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, moles = r.shuffle(o.seats.map((_, i) => i)).slice(0, o.variant === "deux" && n >= 7 ? 2 : 1), people = o.seats.flatMap((x, i) => (x.bot ? [] : [i])), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, lone = people.length > 0 && people.every((i) => moles.includes(i));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, council: false, posts: drawTopics(o.topics, CHANTIERS, r), done: [0, 0, 0], need: r2(bras(n, people.length, moles.length, lone) * rounds * o.rules.tunnel), lone, leaks: [], councils: [], over: false, agents: agents(o.seats).map((a, i) => ({ ...a, mole: moles.includes(i), shown: false, away: false, known: [], leaks: 0, last: -1 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.council || !s.agents[i]!.away,
  // tout le monde attend ensemble : l'écran ne trahit jamais un rôle. Une taupe démasquée, elle, n'en a plus à cacher
  camp: (s, i) => (s.agents[i]!.mole && (s.lone || s.agents[i]!.shown) ? 1 : 0),
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (s.council) { const v = field(raw, "vote"); if (v === null) return { vote: null }; const on = asIndex(v, s.agents.length); if (on === i) throw new RuleError("soi-meme"); if (s.agents[on]!.shown) throw new RuleError("deja-demasque"); return { vote: on }; }
    const k = verbe(raw, ["creuser", "surveiller", "renseigner"]);
    if (k === "surveiller") { const on = asIndex(field(raw, k), s.agents.length); if (on === i) throw new RuleError("soi-meme"); if (s.agents[on]!.shown || s.agents[on]!.away) throw new RuleError("deja-demasque"); return { surveiller: on }; }
    const at = asIndex(field(raw, k), CHANTIERS);
    if (k === "renseigner") { if (!a.mole) throw new RuleError("pas-ton-role"); if (!a.shown && busy(s, a)) throw new RuleError("gardien-occupe"); return { renseigner: at }; }
    return { creuser: at };
  },
  demand: (s, _i, c) => ("vote" in c ? null : { topic: "surveiller" in c ? null : s.posts["creuser" in c ? c.creuser : c.renseigner]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const a = s.agents[i]!, others = s.agents.map((_, j) => j).filter((j) => j !== i && !s.agents[j]!.shown), sus = suspicion(s, i);
    if (s.council) {
      const pool = a.mole ? others.filter((j) => !s.agents[j]!.mole) : others, top = [...pool].sort((x, y) => sus[y]! - sus[x]!)[0];
      if (top === undefined || sus[top]! < SEUIL || r.next() < 0.15) return { vote: null };
      return { vote: r.next() < 0.8 ? top : tire(pool, (j) => sus[j]! + 0.05, r.next()) };
    }
    if (a.mole && (a.shown || !busy(s, a)) && r.next() < (a.shown ? 0.85 : 0.95)) return { renseigner: r.int(0, CHANTIERS - 1) };
    const free = others.filter((j) => !s.agents[j]!.away), hot = [...free].sort((x, y) => sus[y]! - sus[x]!)[0];
    if (!a.mole && hot !== undefined && sus[hot]! > 0.3 && r.next() < 0.22) return { surveiller: hot };
    return { creuser: r.int(0, CHANTIERS - 1) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.council) {
      const votes = s.agents.map(() => 0); let cast = 0;
      for (const m of moves) { const c = m.choice; if (c && "vote" in c) { cast++; if (c.vote !== null) { votes[c.vote]!++; ev.push({ k: "vote", s: m.seat, o: c.vote }); } } }
      const held: Conseil = { round: s.round, leaks: s.leaks.length, out: null, mole: false, votes: moves.flatMap((m) => (m.choice && "vote" in m.choice ? [{ by: m.seat, on: m.choice.vote, ...charge(s, m.seat, m.choice.vote) }] : [])) };
      s.councils.push(held);
      const top = Math.max(...votes), on = votes.indexOf(top); s.agents.forEach((a) => { a.away = false; });
      if (top > 0 && votes.filter((v) => v === top).length === 1 && top * 2 >= Math.max(3, cast)) {
        const a = s.agents[on]!; held.out = on; held.mole = a.mole;
        if (a.mole) { a.shown = true; ev.push({ k: "taupe-vue", o: on }); for (const m of moves) if (m.choice && "vote" in m.choice && m.choice.vote === on) s.agents[m.seat]!.given += s.r.found; }
        else { a.away = true; ev.push({ k: "innocent", o: on }); }
      } else ev.push({ k: "partage" });
      s.council = false; s.round++;
      return { state: s, events: ev, outcome: null };
    }
    s.agents.forEach((a) => { a.away = false; });
    const dug = [0, 0, 0], who: number[][] = [[], [], []], told = new Set<number>(), leak: number[] = [], slow = new Set<number>();
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c || "vote" in c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "creuser" in c ? c.creuser : "renseigner" in c ? c.renseigner : undefined)); continue; }
      a.right++;
      // démasquée, la taupe ne parle plus au gardien : elle gêne une galerie, devant tout le monde
      if ("renseigner" in c && a.shown) { slow.add(c.renseigner); a.given += 3; ev.push({ k: "gene", s: m.seat, t: c.renseigner }); continue; }
      if ("surveiller" in c) { a.given += 4; continue; }
      const at = "creuser" in c ? c.creuser : c.renseigner; who[at]!.push(m.seat); a.given += 5; ev.push({ k: "creuse", s: m.seat, t: at });
      if ("renseigner" in c) { told.add(m.seat); a.leaks++; a.last = s.round; if (!leak.includes(at)) leak.push(at); } else dug[at] = r2(dug[at]! + m.strength);
    }
    for (const m of moves) if (m.choice && "surveiller" in m.choice && hit(m)) { const on = m.choice.surveiller, mole = told.has(on); s.agents[m.seat]!.known.push({ round: s.round, who: on, mole }); ev.push({ k: mole ? "pris" : "rien-vu", s: m.seat, o: on, to: [m.seat] }); }
    dug.forEach((n, t) => { if (leak.includes(t)) { s.leaks.push({ round: s.round, post: t, who: who[t]! }); ev.push({ k: "scelle", t, n: who[t]!.length }); const lost = r2(Math.min(s.done[t]!, eboule(s))); if (lost > 0) { s.done[t] = r2(s.done[t]! - lost); ev.push({ k: "eboule", t, n: lost }); } } else if (n > 0) { const gain = r2(slow.has(t) ? n * GENE : n); s.done[t] = r2(s.done[t]! + gain); ev.push({ k: "avance", t, n: gain }); } });
    const total = s.done[0]! + s.done[1]! + s.done[2]!;
    if (total >= s.need - 0.01 || s.round >= s.rounds) { s.over = true; return { state: s, events: ev, outcome: end(s, total >= s.need - 0.01) }; }
    if (councilAfter(s, s.round) && s.agents.some((a) => a.mole && !a.shown)) { s.council = true; ev.push({ k: "conseil" }); } else s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!, open = (a: Digger, j: number) => (s.over || a.shown || j === seat || (!!me?.mole && a.mole) ? a.mole : null);
    let next = s.round; while (!councilAfter(s, next) && next < s.rounds) next++;
    return {
      round: s.round, rounds: s.rounds, council: s.council, nextCouncil: councilAfter(s, next) ? next : 0, posts: s.posts.map((t, i) => ({ ...lieu(t), done: s.done[i]! })), need: s.need, total: r2(s.done[0]! + s.done[1]! + s.done[2]!), mole: !!me?.mole, moles: s.agents.filter((a) => a.mole).length, partners: me?.mole ? s.agents.flatMap((a, j) => (a.mole && j !== seat ? [j] : [])) : [],
      left: s.agents.filter((a) => a.mole && !a.shown).length, leaks: clone(s.leaks), known: clone(me?.known ?? []), agents: s.agents.map((a, j) => ({ given: a.given, away: a.away, shown: a.shown, mole: open(a, j) })),
      fall: eboule(s), busy: !!me?.mole && !me.shown && busy(s, me), councils: s.over ? clone(s.councils) : [],
    };
  },
};
function end(s: TaupeState, dug: boolean) {
  return bilan({ reason: dug ? "tunnel-fini" : "tunnel-scelle", scores: s.agents.map((a) => a.given + (a.mole ? a.leaks * 6 : 0)), won: (i) => (s.agents[i]!.mole ? !dug : dug), more: (i) => { const a = s.agents[i]!; return a.mole ? Number(!a.shown) + Number(a.leaks >= 3) : Number(s.agents.every((x) => !x.mole || x.shown)) + Number(a.right >= s.round * 0.7); }, close: (i) => (s.agents[i]!.mole ? s.agents[i]!.leaks >= 2 : s.done.reduce((a, b) => a + b, 0) >= s.need * 0.8 && s.agents[i]!.right > 0) });
}
