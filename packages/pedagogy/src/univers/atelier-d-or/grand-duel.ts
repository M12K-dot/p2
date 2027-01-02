/**
 * Le Grand Duel d'Or. Un titre, toute la salle. D'abord une qualification ouverte à tous ; les deux meilleures pièces
 * montent sur scène (qui tient déjà le titre y est d'office). Puis trois actes : les finalistes ajoutent une pièce à
 * leur œuvre, sans nom, côté corail et côté turquoise ; le public écoute, répond, et sa bonne réponse donne une voix
 * au côté qu'il soutient. Les maîtres pèsent la justesse, la salle fait le reste.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, field, hit, ranked, sum, type Engine, type Ev } from "../moteur";
import { carte, dur, faitsNotion, juste, lit, mains, piece, stockDe, type Carte, type Etoiles, type Main, type Piece } from "./etabli";
import type { Stock } from "./matiere";

export const GrandDuelRules = z.object({ trials: z.int().min(1).max(3).default(2), shortTrials: z.int().min(1).max(2).default(1), acts: z.int().min(2).max(5).default(3), gold: z.int().min(1).max(10).default(3), hall: z.int().min(0).max(20).default(5), voice: z.int().min(0).max(10).default(2), eye: z.int().min(0).max(10).default(2), par: z.number().min(0).max(1).default(0.5) });
type R = z.infer<typeof GrandDuelRules>;
type Pose = { q: number; c: number };
type Siege = Main & { essai: number; points: number; oeuvre: Pose[] };
export type GrandDuelState = { r: R; variant: string; base: Difficulty; stock: Stock; choix: Piece[][]; trials: number; acts: number; round: number; /** Sièges de la scène : corail, turquoise. */ scene: [number, number] | null; tenant: number | null; voix: [number, number][]; seats: Siege[]; over: boolean };
export type GrandDuelChoice = { carte: number } | { soutien: 0 | 1; motif: number };
type PoseView = { carte: Carte; eclat: number; ok: boolean | null };
export type GrandDuelView = { round: number; rounds: number; phase: "qualif" | "acte"; acte: number; actes: number; theme: { notion: string; subject: string }; choix: { carte: Carte; eclat: number }[]; /** 0 corail, 1 turquoise, null : dans la salle. */ cote: 0 | 1 | null; scene: { poses: PoseView[]; voix: number }[]; tenant: boolean; mes: { points: number; but: number }; salle: { scene: boolean }[]; vainqueur: number | null; titre: number | null };
const or = (s: GrandDuelState, xs: readonly Pose[]) => sum(xs.map((x) => (juste(s.choix[x.q]![x.c]!) ? x.c + 1 : 0)));
const duelles = (s: GrandDuelState, side: 0 | 1) => s.seats[s.scene![side]]!.oeuvre.filter((x) => x.q >= s.trials);
/** La pesée : justesse des actes, puis part de la salle, acte par acte. Une œuvre sans rien de juste ne reçoit pas de voix. */
export const pesee = (s: GrandDuelState): [number, number] => ([0, 1] as const).map((side) => { const g = or(s, duelles(s, side)); return g * s.r.gold + (g ? sum(s.voix.map((v) => (v[0] + v[1] ? Math.round((s.r.hall * v[side]!) / (v[0] + v[1])) : 0))) : 0); }) as [number, number];
const but = (s: GrandDuelState) => Math.max(1, Math.round(s.acts * (s.r.voice + s.r.eye) * s.r.par));

export const grandDuel: Engine<GrandDuelState, GrandDuelChoice, GrandDuelView, R> = {
  rules: GrandDuelRules, variants: ["classique", "voix-cachees"], seats: { min: 5, max: 40, fill: 7 }, teams: 0, saison: "titre",
  stock: () => ({ notions: 3, faits: 6, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), trials = o.short ? o.rules.shortTrials : o.rules.trials, acts = o.rules.acts, order = r.shuffle(stock.notions.map((_, i) => i));
    const choix = Array.from({ length: trials + acts }, (_, q) => { const pool = r.shuffle(faitsNotion(stock, order[(q < trials ? 0 : 1) % order.length]!)), ok = r.pick([[true, false, true], [false, true, false], [true, true, false], [false, true, true]]); return ok.map((x, j) => piece(stock, pool[(q * 3 + j) % pool.length]!, x, r)); });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, choix, trials, acts, round: 1, scene: null, tenant: o.saison?.titre ?? null, voix: [], seats: mains(o).map((m) => ({ ...m, essai: 0, points: 0, oeuvre: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.trials + s.acts }),
  active: () => true,
  check(s, i, raw) { return !s.scene || s.scene.includes(i) ? { carte: asIndex(field(raw, "carte"), 3) } : { soutien: asIndex(field(raw, "soutien"), 2) as 0 | 1, motif: asIndex(field(raw, "motif"), 3) }; },
  demand: (s, _i, c) => { const n = s.stock.notions[s.stock.faits[s.choix[s.round - 1]![0]!.f]!.n]!; return { topic: n.topic, difficulty: "carte" in c ? dur(s.base + c.carte - 1) : s.base }; },
  bot(s, i, r) {
    const me = s.seats[i]!; if (s.scene && !s.scene.includes(i)) { const a = or(s, duelles(s, 0)), b = or(s, duelles(s, 1)), best = a === b ? r.int(0, 1) : Number(b > a); return { soutien: (lit(me, r) ? best : 1 - best) as 0 | 1, motif: r.int(0, 2) }; }
    const c = s.choix[s.round - 1]!, good = [0, 1, 2].filter((k) => juste(c[k]!)); return { carte: lit(me, r) ? (me.skill > 0.62 ? good[good.length - 1]! : good[0]!) : r.int(0, 2) };
  },
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], q = s.round - 1, acte = s.round > s.trials, voix: [number, number] = [0, 0], soutiens: { seat: number; side: 0 | 1 }[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: acte && !s.scene!.includes(m.seat) ? "voix-perdue" : "piece-ratee", s: m.seat, to: [m.seat] }); continue; }
      if ("carte" in c) { me.oeuvre.push({ q, c: c.carte }); if (acte) ev.push({ k: "acte", t: s.scene!.indexOf(m.seat), n: c.carte + 1 }); else { me.essai = or(s, me.oeuvre); ev.push({ k: "qualif", s: m.seat, n: c.carte + 1 }); } } else { voix[c.soutien]++; soutiens.push({ seat: m.seat, side: c.soutien }); if (s.variant !== "voix-cachees") ev.push({ k: "voix", t: c.soutien }); /* le côté, jamais la personne : les voix sont anonymes */ }
    }
    if (acte) { s.voix.push(voix); const g = [or(s, duelles(s, 0)), or(s, duelles(s, 1))]; for (const x of soutiens) s.seats[x.seat]!.points += s.r.voice + (g[x.side]! > 0 && g[x.side]! >= g[1 - x.side]! ? s.r.eye : 0); ev.push(s.variant === "voix-cachees" ? { k: "fin-d-acte" } : { k: "fin-d-acte", n: voix[0], t: voix[1] }); }
    if (s.round === s.trials) {
      // à égalité, un élève passe devant un guerrier de l'arène
      const order = s.seats.map((_, i) => i).sort((a, b) => Number(b === s.tenant) - Number(a === s.tenant) || s.seats[b]!.essai - s.seats[a]!.essai || Number(s.seats[a]!.bot) - Number(s.seats[b]!.bot) || a - b); s.scene = r.shuffle(order.slice(0, 2)) as [number, number]; ev.push({ k: "en-scene", s: Math.min(...s.scene), o: Math.max(...s.scene) });
    }
    if (s.round < s.trials + s.acts) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; const [a, b] = pesee(s), w = a === b ? null : a > b ? 0 : 1, goal = but(s), pts = s.seats.map((x, i) => (s.scene!.includes(i) ? (s.scene![0] === i ? a : b) : x.points)), on = (i: number) => s.scene!.includes(i);
    if (w !== null) ev.push({ k: "titre", s: s.scene![w], n: Math.max(a, b) }); else ev.push({ k: "titre-garde" });
    const won = s.seats.map((x, i) => (on(i) ? w !== null && s.scene![w] === i : x.points >= goal)), order = ranked(s.seats.map((x, i) => (won[i] && on(i) ? 1e6 : on(i) ? 1e3 + pts[i]! : x.points)));
    return { state: s, events: ev, outcome: { won: w !== null, reason: w !== null ? "titre-gagne" : "titre-garde", results: s.seats.map((x, i) => ({ seat: i, won: won[i]!, rank: order[i]!, score: pts[i]!, stars: (won[i] ? (on(i) ? 3 : 1 + Number(x.points >= goal * 1.5)) : 0) as Etoiles })) } };
  },
  view(s, seat) {
    const acte = s.round > s.trials, side = s.scene && seat !== null ? s.scene.indexOf(seat) : -1, n = s.stock.notions[s.stock.faits[s.choix[s.round - 1]![0]!.f]!.n]!, creates = seat !== null && !s.over && (!s.scene || side >= 0), cachees = s.variant === "voix-cachees" && !s.over, [a, b] = s.over ? pesee(s) : [0, 0];
    return {
      round: s.round, rounds: s.trials + s.acts, phase: acte ? "acte" : "qualif", acte: Math.max(0, s.round - s.trials), actes: s.acts, theme: { notion: n.label, subject: n.subject }, choix: creates ? s.choix[s.round - 1]!.map((p, k) => ({ carte: carte(s.stock, p), eclat: k + 1 })) : [], cote: side >= 0 ? (side as 0 | 1) : null,
      // pendant le duel, la salle ne sait pas de quel finaliste est chaque côté
      scene: s.scene ? ([0, 1] as const).map((x) => ({ poses: duelles(s, x).map((p) => { const y = s.choix[p.q]![p.c]!; return { carte: carte(s.stock, y), eclat: p.c + 1, ok: s.over ? juste(y) : null }; }), voix: cachees ? 0 : sum(s.voix.map((v) => v[x])) })) : [],
      tenant: seat !== null && s.tenant === seat, mes: { points: seat === null ? 0 : side >= 0 ? 0 : s.seats[seat]!.points, but: but(s) }, salle: s.seats.map((_, i) => ({ scene: !!s.scene?.includes(i) })), vainqueur: s.over && a !== b ? s.scene![a > b ? 0 : 1] : null, titre: s.tenant,
    };
  },
};
