/**
 * Parchemins Sacrés (exploration, équipe). Chaque équipe part avec un parchemin, celui du Soleil
 * ou celui de la Lune. Il faut les deux, et l'autre est dans la main de quelqu'un.
 *
 * Chacun choisit : voler une équipe, garder le sien, ou épier pour savoir qui a quoi. Un vol
 * passe s'il est plus fort que la garde en face ; à trois sur la même équipe, il l'est bien
 * plus. L'équipe qui réunit la paire doit encore la garder une manche entière, le temps de
 * monter à la tour, et tout le monde la voit monter. La tour n'ouvre qu'à la troisième manche,
 * et seulement si quelqu'un de l'équipe répond juste. Deux gardiens de la forêt ont une paire
 * de secours, bien défendue.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, releve } from "./trio";

export const ParcheminsRules = z.object({ rounds: z.int().min(4).max(14).default(9), shortRounds: z.int().min(3).max(10).default(6), ease: z.number().min(0).max(1).default(0.2), guard: z.number().min(0.5).max(3).default(1.2), sync: z.number().min(1).max(3).default(1.5), wardens: z.number().min(0).max(2).default(0.62) });
type R = z.infer<typeof ParcheminsRules>;
export type Signe = "soleil" | "lune";
type Main = { soleil: number; lune: number };
type Equipe = { has: Main; climbing: boolean; order: number | null; topic: number; knows: number[]; lost: number };
export type ParcheminsState = { r: R; base: Difficulty; variant: string; round: number; rounds: number; topics: Topic[]; teams: Equipe[]; wardens: Main; wardenTopic: number; agents: { points: number; right: number }[] };
export type ParcheminsChoice = { voler: number } | { garder: true } | { epier: number };
export type ParcheminsView = {
  round: number; rounds: number; mine: number | null; places: { topic: string; subject: string }[];
  /** `has` : null tant que mon équipe ne le sait pas. La dernière place est celle des gardiens. */
  teams: { has: Main | null; count: number; climbing: boolean; order: number | null }[]; wardens: Main; agents: { points: number }[];
};
/** La manche où la tour ouvre : une paire réunie d'entrée se défend jusque-là. */
const OUVRE = 3;
const pair = (m: Main) => m.soleil > 0 && m.lune > 0;
const wants = (m: Main): Signe | null => (m.soleil && !m.lune ? "lune" : m.lune && !m.soleil ? "soleil" : null);
const total = (m: Main) => m.soleil + m.lune;

export const parchemins: Engine<ParcheminsState, ParcheminsChoice, ParcheminsView, R> = {
  rules: ParcheminsRules, variants: ["classique", "decouvert"], seats: { min: 1, max: 30, fill: 12 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = equipes(o.seats.length), first = r.int(0, 1), topics = drawTopics(o.topics, n + 1, r);
    return { r: o.rules, base: o.difficulty, variant: o.variant, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics, wardens: { soleil: 1, lune: 1 }, wardenTopic: n, teams: Array.from({ length: n }, (_, t) => ({ has: (t + first) % 2 ? { soleil: 1, lune: 0 } : { soleil: 0, lune: 1 }, climbing: false, order: null, topic: t, knows: [], lost: 0 })), agents: o.seats.map(() => ({ points: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.teams[equipe(i)]!.order === null,
  check(s, i, raw) {
    if (field(raw, "garder") === true) { if (!total(s.teams[equipe(i)]!.has)) throw new RuleError("rien-a-garder"); return { garder: true }; }
    const act = field(raw, "voler") !== undefined ? "voler" : "epier", t = asIndex(field(raw, act), s.teams.length + (act === "voler" ? 1 : 0));
    if (t === equipe(i)) throw new RuleError("ta-propre-equipe");
    if (t < s.teams.length && s.teams[t]!.order !== null) throw new RuleError("deja-a-la-tour");
    if (act === "epier") { if (s.variant === "decouvert" || s.teams[equipe(i)]!.knows.includes(t)) throw new RuleError("deja-epiee"); return { epier: t }; }
    return { voler: t };
  },
  demand(s, i, c) {
    if ("epier" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    if ("garder" in c) return { topic: s.topics[s.teams[equipe(i)]!.topic]!.id, difficulty: s.base };
    return { topic: s.topics[c.voler === s.teams.length ? s.wardenTopic : s.teams[c.voler]!.topic]!.id, difficulty: levelOf(s.base + (c.voler === s.teams.length ? 1 : 0)) };
  },
  bot(s, i, r) {
    const k = equipe(i), me = s.teams[k]!, others = s.teams.map((_, t) => t).filter((t) => t !== k && s.teams[t]!.order === null && total(s.teams[t]!.has)), need = wants(me.has);
    if (me.climbing) return r.next() < 0.8 || !others.length ? { garder: true } : { voler: r.pick(others) };
    const seen = others.filter((t) => need && (me.knows.includes(t) || s.variant === "decouvert") && s.teams[t]!.has[need]), up = others.filter((t) => s.teams[t]!.climbing), pool = up.length ? up : seen.length ? seen : others.filter((t) => !me.knows.includes(t));
    if (total(me.has) && r.next() < 0.24) return { garder: true };
    if (s.variant !== "decouvert" && !seen.length && !up.length && r.next() < 0.3) { const dark = others.filter((t) => !me.knows.includes(t)); if (dark.length) return { epier: r.pick(dark) }; }
    const all = pool.length ? pool : others.length ? others : null;
    // les trois visent presque toujours la même équipe : c'est là que le vol passe
    if (!all || (!seen.length && total(s.wardens) && r.next() < 0.15)) return { voler: s.teams.length };
    return { voler: r.next() < 0.75 ? all[(s.round * 5 + k * 3) % all.length]! : r.pick(all) };
  },
  shares: memeEquipe,
  resolve(prev, moves) {
    // des guerriers sans élève qui réussit gardent encore, mais ne volent pas et n'épient pas
    const s = clone(prev), n = s.agents.length, { joue, reste, bloques, ev } = releve(moves, equipe, (k) => membres(n, k)), W = s.teams.length, size = (t: number) => membres(n, t).length;
    for (const m of moves) if (m.choice && hit(m)) { s.agents[m.seat]!.right++; s.agents[m.seat]!.points += 2; }
    const of = (t: number, f: (c: ParcheminsChoice) => boolean) => moves.filter((m) => equipe(m.seat) === t && m.choice && f(m.choice) && hit(m) && (!reste.has(m.seat) || "garder" in m.choice));
    for (const m of joue) if (m.choice && "epier" in m.choice) {
      const t = m.choice.epier, k = equipe(m.seat); if (!hit(m)) { ev.push({ k: "epie-rate", s: m.seat, to: membres(n, k) }); continue; }
      if (!s.teams[k]!.knows.includes(t)) s.teams[k]!.knows.push(t); s.agents[m.seat]!.points += 2; ev.push({ k: "epie", s: m.seat, t, to: membres(n, k) });
    }
    const guard = s.teams.map((_, t) => (sum(of(t, (c) => "garder" in c).map((m) => m.strength)) / Math.max(1, size(t))) * s.r.guard);
    const raids: { from: number; on: number; power: number; who: number[]; sync: boolean }[] = [];
    s.teams.forEach((_, k) => { for (let on = 0; on <= W; on++) { const tried = joue.some((m) => equipe(m.seat) === k && m.choice && "voler" in m.choice && m.choice.voler === on); if (!tried) continue; const g = of(k, (c) => "voler" in c && c.voler === on), sync = g.length >= 2 && g.length === size(k); raids.push({ from: k, on, power: (sum(g.map((m) => m.strength)) / size(k)) * (sync ? s.r.sync : 1), who: g.map((m) => m.seat), sync }); } });
    // les plus forts se servent d'abord ; tout se décide sur ce que chacun avait au début de la manche
    for (const a of raids.sort((x, y) => y.power - x.power || x.from - y.from)) {
      const them = a.on === W ? s.wardens : s.teams[a.on]!.has, wall = a.on === W ? s.r.wardens : s.r.ease + guard[a.on]!, me = s.teams[a.from]!, who = a.who[0];
      if (!a.who.length) { ev.push({ k: "vol-rate", t: a.from, o: a.on }); continue; }
      if (a.sync) ev.push({ k: "synchro", t: a.from });
      if (a.power <= wall || !total(them)) { ev.push({ k: total(them) ? "repousse" : "vide", t: a.from, o: a.on, x: a.who.join() }); if (a.on < W && guard[a.on]! > 0) for (const m of of(a.on, (c) => "garder" in c)) s.agents[m.seat]!.points += 4; continue; }
      const need = wants(me.has), take: Signe = need && them[need] ? need : them.soleil ? "soleil" : "lune"; them[take]--; me.has[take]++; if (a.on < W) s.teams[a.on]!.lost++;
      for (const i of a.who) s.agents[i]!.points += 6; if (a.on < W && !me.knows.includes(a.on)) me.knows.push(a.on);
      ev.push({ k: "vol", s: who, t: a.from, o: a.on, x: a.who.join() }, { k: "prend", t: a.from, x: take, to: [...membres(n, a.from), ...(a.on < W ? membres(n, a.on) : [])] });
    }
    const last = s.round >= s.rounds; let order = s.teams.filter((t) => t.order !== null).length;
    s.teams.forEach((t, k) => {
      if (t.order !== null) return;
      if (!pair(t.has)) { if (t.climbing) ev.push({ k: "redescend", t: k }); t.climbing = false; return; }
      if ((t.climbing && s.round >= OUVRE && !bloques.has(k)) || last) { t.order = ++order; t.has = { soleil: 0, lune: 0 }; t.climbing = false; ev.push({ k: "tour", t: k }); } else if (!t.climbing) { t.climbing = true; ev.push({ k: "monte", t: k }); }
    });
    const live = s.teams.filter((t) => t.order === null), left = (x: Signe) => sum(live.map((t) => t.has[x])) + s.wardens[x];
    if (last || !live.length || !left("soleil") || !left("lune")) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const mine = seat === null ? null : equipe(seat), sees = (t: number) => mine !== null && (mine === t || s.variant === "decouvert" || s.teams[mine]!.knows.includes(t));
    return { round: s.round, rounds: s.rounds, mine, places: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), wardens: { ...s.wardens }, teams: s.teams.map((t, k) => ({ has: sees(k) ? { ...t.has } : null, count: total(t.has), climbing: t.climbing, order: t.order })), agents: s.agents.map((a) => ({ points: a.points })) };
  },
};

function end(s: ParcheminsState): Outcome {
  const done = s.teams.filter((t) => t.order !== null).length, rest = s.teams.map((t) => total(t.has));
  const rank = s.teams.map((t, k) => t.order ?? done + 1 + s.teams.filter((x, j) => x.order === null && rest[j]! > rest[k]!).length);
  return { won: done > 0, reason: done ? "paires-reunies" : "aucune-paire", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, ok = t.order !== null && a.right > 0; return { seat: i, won: ok, rank: rank[equipe(i)]!, score: a.points + (t.order !== null ? 40 - 4 * t.order : total(t.has) * 5), stars: etoiles(ok, t.order === 1, t.lost === 0) }; }) };
}
