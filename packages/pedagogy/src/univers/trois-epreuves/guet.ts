/**
 * Mission d'Infiltration (exploration). Le long du rempart, deux lanternes balaient le chemin.
 * Il faut aller jusqu'à la salle des cartes, recopier l'information, et ressortir sans alerte.
 *
 * On choisit son allure : ramper d'un pas (question facile, aucun bruit), marcher de deux
 * (une erreur s'entend), courir de trois (question dure, une erreur s'entend de loin). Une
 * erreur laisse toujours sur place. Les
 * lanternes montrent toujours où elles seront à la fin de la manche. S'y trouver hors d'un
 * buisson, c'est être vu. L'équipe partage la même réserve de discrétion : vide, c'est l'alerte.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, campActif } from "./trio";

export const GuetRules = z.object({ length: z.int().min(6).max(14).default(9), shortLength: z.int().min(5).max(12).default(7), calm: z.int().min(2).max(14).default(8), calmPerAgent: z.int().min(0).max(8).default(4), seen: z.int().min(1).max(4).default(1), slack: z.int().min(2).max(14).default(10) });
type R = z.infer<typeof GuetRules>;
type Lanterne = { a: number; b: number; at: number; dir: 1 | -1; off: number };
type Eclaireur = { at: number; pieces: number; out: boolean; right: number; seen: number };
type Equipe = { calm: number; done: number; brought: number; state: "dedans" | "sortie" | "alerte" };
export type GuetState = { r: R; base: Difficulty; variant: string; round: number; rounds: number; end: number; need: number; calmMax: number; topics: Topic[]; topicOf: number[]; bush: boolean[]; lamps: Lanterne[]; teams: Equipe[]; agents: Eclaireur[]; /** Places tenues par des guerriers. */ bots: boolean[] };
export type GuetChoice = { pas: number } | { attendre: true } | { copier: true };
export type GuetView = {
  round: number; rounds: number; end: number; need: number; calmMax: number; mine: number | null; cells: { topic: string; subject: string; bush: boolean }[]; now: number[]; next: number[]; lamps: { at: number; next: number }[];
  at: number | null; moves: number[]; canCopy: boolean; teams: { calm: number; copied: number; brought: number; state: Equipe["state"] }[]; agents: { at: number; pieces: number; out: boolean }[];
};
const WIDE = 2;
const pas = (l: Lanterne) => { let dir = l.dir, at = l.at + dir; if (at < l.a || at > l.b) { dir = -dir as 1 | -1; at = l.at + dir; } if (at < l.a || at > l.b) at = l.at; return { at, dir }; };
const zone = (at: number) => Array.from({ length: WIDE }, (_, k) => at + k);
const demain = (s: GuetState) => s.lamps.flatMap((l) => zone(pas(l).at));

export const guet: Engine<GuetState, GuetChoice, GuetView, R> = {
  rules: GuetRules, variants: ["classique", "pleine-lune"], seats: { min: 1, max: 30, fill: 3 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), end = o.short ? o.rules.shortLength : o.rules.length, topics = drawTopics(o.topics, 6, r), mid = Math.floor(end / 2), big = Math.min(3, o.seats.length), bush = Array.from({ length: end + 1 }, (_, i) => i === 0 || i === end);
    for (const i of r.shuffle(Array.from({ length: end - 1 }, (_, k) => k + 1)).slice(0, o.variant === "pleine-lune" ? 2 : Math.ceil(end / 3))) bush[i] = true;
    const lamp = (a: number, b: number): Lanterne => ({ a, b: b - WIDE + 1, at: r.int(a, b - WIDE + 1), dir: r.next() < 0.5 ? 1 : -1, off: 0 });
    return { r: o.rules, base: o.difficulty, variant: o.variant, round: 1, rounds: end + big + o.rules.slack, end, need: big, calmMax: o.rules.calm + o.rules.calmPerAgent * (big - 1), topics, topicOf: bush.map(() => r.int(0, topics.length - 1)), bush, lamps: [lamp(1, mid), lamp(mid + 1, end - 1)], teams: Array.from({ length: equipes(o.seats.length) }, () => ({ calm: o.rules.calm + o.rules.calmPerAgent * (big - 1), done: 0, brought: 0, state: "dedans" })), agents: o.seats.map(() => ({ at: 0, pieces: 0, out: false, right: 0, seen: 0 })), bots: o.seats.map((x) => x.bot) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.teams[equipe(i)]!.state === "dedans" && !s.agents[i]!.out,
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (field(raw, "attendre") === true) return { attendre: true };
    if (field(raw, "copier") === true) { if (a.at !== s.end) throw new RuleError("pas-encore-la"); if (s.teams[equipe(i)]!.done >= s.need) throw new RuleError("tout-est-copie"); return { copier: true }; }
    const n = field(raw, "pas");
    if (typeof n !== "number" || !Number.isInteger(n) || n === 0 || Math.abs(n) > 3) throw new RuleError("invalide");
    if (a.at + n < 0 || a.at + n > s.end) throw new RuleError("trop-loin-du-mur");
    return { pas: n };
  },
  demand(s, i, c) {
    if ("attendre" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    if ("copier" in c) return { topic: s.topics[s.topicOf[s.end]!]!.id, difficulty: s.base };
    return { topic: s.topics[s.topicOf[s.agents[i]!.at + c.pas]!]!.id, difficulty: levelOf(s.base + Math.abs(c.pas) - 2) };
  },
  bot(s, i, r) {
    const a = s.agents[i]!, t = s.teams[equipe(i)]!, lit = new Set(demain(s)), safe = (x: number) => s.bush[x] || !lit.has(x), full = t.done >= s.need;
    if (a.at === s.end && !full) return { copier: true };
    // rien à porter : on rentre aussi, l'équipe ressort ensemble
    const dir = full ? -1 : 1, ways = [3, 2, 1].map((k) => a.at + dir * k).filter((x) => x >= 0 && x <= s.end && safe(x));
    if (ways.length) { const best = r.next() < 0.75 ? ways.find((x) => Math.abs(x - a.at) <= 2) ?? ways[0]! : ways[0]!; return { pas: best - a.at }; }
    return safe(a.at) || a.at === 0 ? { attendre: true } : { pas: a.at + dir >= 0 && a.at + dir <= s.end ? dir : -dir };
  },
  shares: memeEquipe,
  camp: (s, i) => campActif(s.bots, i, (x) => guet.active(s, x)),
  resolve(prev, moves) {
    const s = clone(prev), n = s.agents.length, ev: Ev[] = [];
    // un guerrier retenu ne bouge pas : la lumière ne lui coûte rien non plus
    const still = new Set(moves.filter((m) => s.bots[m.seat] && !m.choice).map((m) => m.seat));
    const alarm = (k: number, by: number) => { const t = s.teams[k]!; t.calm = Math.max(0, t.calm - by); };
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!, k = equipe(m.seat), t = s.teams[k]!; if (hit(m)) a.right++;
      if ("attendre" in c) { if (hit(m)) { t.calm = Math.min(s.calmMax, t.calm + 1); ev.push({ k: "guette", s: m.seat }); } continue; }
      if ("copier" in c) { if (hit(m) && t.done < s.need) { t.done++; a.pieces++; ev.push({ k: "copie", s: m.seat, n: t.done }); } else ev.push({ k: "copie-ratee", s: m.seat }); continue; }
      const far = Math.abs(c.pas);
      if (hit(m)) { a.at += c.pas; ev.push({ k: far === 1 ? "rampe" : far === 2 ? "marche" : "court", s: m.seat, t: a.at }); }
      else if (far === 1) ev.push({ k: "immobile", s: m.seat }); else { alarm(k, far - 1); ev.push({ k: "bruit", s: m.seat, t: a.at, n: far - 1 }); }
    }
    for (const l of s.lamps) { const x = pas(l); l.at = x.at; l.dir = x.dir; }
    const lit = new Set(s.lamps.flatMap((l) => zone(l.at)));
    s.agents.forEach((a, i) => {
      const k = equipe(i), t = s.teams[k]!; if (a.out || t.state !== "dedans") return;
      if (lit.has(a.at) && !s.bush[a.at] && !still.has(i)) { a.seen++; alarm(k, s.r.seen); ev.push({ k: "vu", s: i, t: a.at }); }
      if (a.at === 0 && a.pieces) { t.brought += a.pieces; a.out = true; ev.push({ k: "rapporte", s: i, n: a.pieces }); }
    });
    s.teams.forEach((t, k) => {
      if (t.state !== "dedans") return;
      if (t.calm <= 0) { t.state = "alerte"; ev.push({ k: "alerte", t: k }); } else if (t.brought >= s.need) { t.state = "sortie"; ev.push({ k: "sortie", t: k }); }
    });
    const over = s.teams.every((t) => t.state !== "dedans");
    if (!over && s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (!over) ev.push({ k: "jour" });
    return { state: s, events: ev, outcome: end(s, n) };
  },
  view(s, seat) {
    const mine = seat === null ? null : equipe(seat), a = seat === null ? null : s.agents[seat]!, live = !!a && !a.out && s.teams[mine!]!.state === "dedans", cur = s.lamps.flatMap((l) => zone(l.at));
    return {
      round: s.round, rounds: s.rounds, end: s.end, need: s.need, calmMax: s.calmMax, mine, cells: s.bush.map((bush, i) => ({ topic: s.topics[s.topicOf[i]!]!.label, subject: s.topics[s.topicOf[i]!]!.subject, bush })), now: cur, next: demain(s), lamps: s.lamps.map((l) => ({ at: l.at, next: pas(l).at })),
      at: a?.at ?? null, moves: live ? [-3, -2, -1, 1, 2, 3].filter((k) => a.at + k >= 0 && a.at + k <= s.end) : [], canCopy: live && a.at === s.end && s.teams[mine!]!.done < s.need,
      teams: s.teams.map((t) => ({ calm: t.calm, copied: t.done, brought: t.brought, state: t.state })), agents: s.agents.map((x) => ({ at: x.at, pieces: x.pieces, out: x.out })),
    };
  },
};

function end(s: GuetState, n: number): Outcome {
  const val = s.teams.map((t) => (t.state === "sortie" ? 100 + t.calm : t.brought * 10 + t.done)), rank = val.map((v) => 1 + val.filter((x) => x > v).length), won = s.teams.some((t) => t.state === "sortie");
  return { won, reason: won ? "sans-alerte" : s.teams.every((t) => t.state === "alerte") ? "alerte" : "jour-leve", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, ok = t.state === "sortie" && a.right > 0; return { seat: i, won: ok, rank: rank[equipe(i)]!, score: (t.state === "sortie" ? 40 + t.calm * 3 : t.done * 6) + a.right * 2 + a.pieces * 5, stars: etoiles(ok, t.calm >= s.calmMax / 2, membres(n, equipe(i)).every((x) => !s.agents[x]!.seen)) }; }) };
}
