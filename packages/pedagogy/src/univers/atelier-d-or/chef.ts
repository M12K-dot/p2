/**
 * Le Chef d'équipe. Une manche sur deux, le chef distribue les tâches et valide ce qui revient ; l'autre manche,
 * tout le monde travaille, lui aussi. Chacun a une matière où sa question est plus facile : au chef de le voir. Une
 * pièce livrée peut être fêlée : s'il la valide, la commande en souffre ; s'il la renvoie à tort, c'est du temps perdu.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { bras, dur, ensemble, lit, mains, options, stockDe, vise, type Main } from "./etabli";
import type { Stock } from "./matiere";

export const ChefRules = z.object({ turns: z.int().min(3).max(7).default(4), shortTurns: z.int().min(2).max(5).default(3), load: z.number().min(0.3).max(3).default(0.85), cracks: z.int().min(0).max(4).default(1), job: z.int().min(0).max(20).default(4), eye: z.int().min(0).max(20).default(3), done: z.int().min(0).max(60).default(20) });
type R = z.infer<typeof ChefRules>;
type Tache = { f: number; opts: string[]; good: number; rep: number | null; by: number | null; etat: "libre" | "livree" | "validee" | "felee" };
export type ChefState = { r: R; variant: string; base: Difficulty; stock: Stock; taches: Tache[]; turns: number; turn: number; travail: boolean; pour: number[]; seats: (Main & { forte: string; points: number })[]; chefs: number[]; over: boolean };
export type ChefChoice = { valide: boolean[]; taches: number[] } | { rep: number };
export type ChefView = { tour: number; tours: number; phase: "chef" | "travail"; chef: number; taches: { ask: string; left: string; opts: string[] | null; /** Réponse livrée, telle que le chef doit la juger. */ rep: string | null; subject: string; notion: string; etat: Tache["etat"] | "renvoyee"; by: number | null }[]; pour: number[]; mienne: number | null; fortes: string[]; felures: number; max: number; points: number[]; /** À la fin, ce que les pièces fêlées auraient dû dire. */ corrige: { ask: string; left: string; right: string }[] | null };
const chefDe = (s: Pick<ChefState, "chefs" | "turn">) => s.chefs[(s.turn - 1) % s.chefs.length]!;
const livrees = (s: ChefState) => s.taches.flatMap((t, i) => (t.etat === "livree" ? [i] : []));
const felees = (s: ChefState) => s.taches.filter((t) => t.etat === "felee").length;

/** Une tâche à chacun, à défaut d'ordres. */
const partage = (s: ChefState): number[] => { const free = s.taches.flatMap((t, i) => (t.etat === "libre" ? [i] : [])); return s.seats.map((x) => { const k = free.findIndex((i) => s.stock.notions[s.stock.faits[s.taches[i]!.f]!.n]!.subject === x.forte), at = k >= 0 ? k : free.length ? 0 : -1; return at < 0 ? -1 : free.splice(at, 1)[0]!; }); };
export const chef: Engine<ChefState, ChefChoice, ChefView, R> = {
  rules: ChefRules, variants: ["tournant", "chef-unique"], seats: { min: 3, max: 8, fill: 4 }, teams: 0,
  stock: () => ({ notions: 6, faits: 4, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), seats = mains(o), turns = o.short ? o.rules.shortTurns : o.rules.turns, J = Math.max(2, Math.round(bras(seats) * turns * 0.34 * o.rules.load)), ids = r.shuffle(stock.faits.map((_, i) => i)), subjects = [...new Set(stock.notions.map((n) => n.subject))];
    const taches = Array.from({ length: J }, (_, i): Tache => ({ f: ids[i % ids.length]!, ...options(stock.faits[ids[i % ids.length]!]!, r), rep: null, by: null, etat: "libre" })), people = seats.map((_, i) => i).filter((i) => !seats[i]!.bot), chefs = people.length ? people : [0];
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, taches, turns, turn: 1, travail: false, pour: seats.map(() => -1), seats: seats.map((m, i) => ({ ...m, forte: subjects[(i + r.int(0, 1)) % subjects.length]!, points: 0 })), chefs: o.variant === "chef-unique" ? chefs.slice(0, 1) : chefs, over: false };
  },
  clock: (s) => ({ round: (s.turn - 1) * 2 + 1 + Number(s.travail), rounds: s.turns * 2 + 1 }),
  active: (s, i) => (s.travail ? s.pour[i]! >= 0 : i === chefDe(s)),
  check(s, i, raw) {
    if (s.travail) return { rep: asIndex(field(raw, "rep"), s.taches[s.pour[i]!]!.opts.length) };
    const v = field(raw, "valide"), t = field(raw, "taches"), n = livrees(s).length; if (!Array.isArray(v) || v.length !== n || v.some((x) => typeof x !== "boolean")) throw new RuleError("cases-vides"); if (!Array.isArray(t) || t.length !== s.seats.length) throw new RuleError("cases-vides");
    const taches = t.map((x: unknown) => (x === -1 ? -1 : asIndex(x, s.taches.length))), given = taches.filter((x) => x >= 0); if (new Set(given).size !== given.length) throw new RuleError("tache-en-double");
    const back = livrees(s).filter((_, k) => !v[k]); if (given.some((x) => s.taches[x]!.etat !== "libre" && !back.includes(x))) throw new RuleError("tache-faite");
    return { valide: v as boolean[], taches };
  },
  demand: (s, i, c) => { if (!("rep" in c)) return null; const n = s.stock.notions[s.stock.faits[s.taches[s.pour[i]!]!.f]!.n]!; return { topic: n.topic, difficulty: dur(s.base + Number(n.subject !== s.seats[i]!.forte)) }; },
  bot(s, i, r) {
    const me = s.seats[i]!; if (s.travail) { const t = s.taches[s.pour[i]!]!; return { rep: vise(t.good, t.opts.length, me, r) }; }
    const valide = livrees(s).map((k) => { const ok = s.taches[k]!.rep === s.taches[k]!.good; return lit(me, r) ? ok : !ok; }), next = clone(s); livrees(s).forEach((k, j) => { if (!valide[j]) next.taches[k]!.etat = "libre"; }); return { valide, taches: partage(next) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], boss = chefDe(s);
    if (!s.travail) {
      const c = moves.find((m) => m.seat === boss)?.choice, back = livrees(s);
      if (c && "valide" in c) back.forEach((k, j) => {
        const t = s.taches[k]!, ok = t.rep === t.good; if (c.valide[j]) { t.etat = ok ? "validee" : "felee"; if (ok) { s.seats[boss]!.points += 1; if (t.by !== null) s.seats[t.by]!.points += s.r.job; } /* rien ne dit encore si elle était fêlée, pas même dans la réponse du serveur */ ev.push({ k: "validee", s: boss, t: k }); }
        else { t.etat = "libre"; t.by = null; t.rep = null; if (!ok) s.seats[boss]!.points += s.r.eye; ev.push({ k: ok ? "renvoyee-a-tort" : "renvoyee", s: boss, t: k }); }
      });
      const J = s.taches.length, ok = s.taches.filter((t) => t.etat === "validee").length, over = s.turn > s.turns || ok + felees(s) === J || felees(s) > s.r.cracks;
      if (over) { s.over = true; const won = ok + felees(s) === J && felees(s) <= s.r.cracks && ok > 0; if (won) for (const x of s.seats) x.points += s.r.done; ev.push({ k: won ? "commande-prete" : "commande-perdue", n: felees(s) }); return { state: s, events: ev, outcome: ensemble(s.seats.map((x) => x.points), won, "commande-prete", "commande-perdue", 1 + Number(felees(s) === 0) + Number(s.turn <= s.turns)) }; }
      // un chef absent ne bloque personne : chacun prend ce qu'il sait faire
      s.pour = c && "taches" in c && c.taches.some((x) => x >= 0) ? c.taches : partage(s); ev.push({ k: "distribue", s: boss, n: s.pour.filter((x) => x >= 0).length }); s.travail = s.pour.some((x) => x >= 0); if (!s.travail) s.turn++;
      return { state: s, events: ev, outcome: null };
    }
    for (const m of moves) {
      const c = m.choice; if (!c || !("rep" in c)) continue; if (!hit(m)) { ev.push({ k: "travail-rate", s: m.seat, to: [m.seat] }); continue; }
      const t = s.taches[s.pour[m.seat]!]!; t.rep = c.rep; t.by = m.seat; t.etat = "livree"; ev.push({ k: "livre", s: m.seat, t: s.pour[m.seat]! });
    }
    s.pour = s.seats.map(() => -1); s.travail = false; s.turn++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const mine = seat === null ? null : s.pour[seat]! >= 0 ? s.pour[seat]! : null;
    return {
      tour: Math.min(s.turn, s.turns), tours: s.turns, phase: s.travail ? "travail" : "chef", chef: chefDe(s), pour: [...s.pour], mienne: mine, fortes: s.seats.map((x) => x.forte), felures: s.over ? felees(s) : 0, max: s.r.cracks, points: s.seats.map((x) => x.points), corrige: s.over ? s.taches.flatMap((t) => (t.etat === "felee" ? [{ ask: s.stock.faits[t.f]!.ask, left: s.stock.faits[t.f]!.left, right: s.stock.faits[t.f]!.right }] : [])) : null,
      // une pièce validée ne dit qu'à la fin si elle était fêlée
      taches: s.taches.map((t, i) => { const f = s.stock.faits[t.f]!, n = s.stock.notions[f.n]!; return { ask: f.ask, left: f.left, opts: s.travail && i === mine ? [...t.opts] : null, rep: t.rep === null ? null : t.opts[t.rep]!, subject: n.subject, notion: n.label, etat: t.etat === "felee" && !s.over ? "validee" : t.etat, by: t.by }; }),
    };
  },
};
