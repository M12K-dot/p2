/**
 * Le Panier imposé. Tout l'atelier partage un panier de notions tirées au sort, et une table couverte de pièces.
 * Pour employer une notion, il faut y fixer une pièce qui parle d'elle ET qui est juste : des pièces sont fêlées,
 * d'autres viennent d'ailleurs. Le panier ne compte que s'il est servi en entier.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { bras, carte, ensemble, faitsNotion, juste, lit, mains, piece, stockDe, type Carte, type Main, type Piece } from "./etabli";
import type { Stock } from "./matiere";

export const PanierRules = z.object({ notions: z.int().min(3).max(8).default(5), shortNotions: z.int().min(3).max(6).default(4), spare: z.int().min(0).max(6).default(2), fix: z.int().min(0).max(20).default(5), full: z.int().min(0).max(60).default(20), left: z.int().min(0).max(20).default(4) });
type R = z.infer<typeof PanierRules>;
type Posee = Piece & { pris: number | null; by: number | null };
export type PanierState = { r: R; variant: string; base: Difficulty; stock: Stock; panier: number[]; pieces: Posee[]; round: number; rounds: number; seats: (Main & { points: number; refus: [number, number][] })[]; over: boolean };
export type PanierChoice = { piece: number; notion: number };
export type PanierView = { round: number; rounds: number; panier: { notion: string; subject: string; servie: boolean; by: number | null }[]; pieces: (Carte & { pris: number | null })[]; points: number[]; /** Essais déjà refusés à ce siège : [pièce, notion]. */ refus: [number, number][]; felees: number[] | null; /** À la fin, ce que les pièces fêlées auraient dû dire. */ corrige: { ask: string; left: string; right: string }[] | null };
const taille = (n: number, people: number) => n + Math.floor((people - 1) / 2);

export const panier: Engine<PanierState, PanierChoice, PanierView, R> = {
  rules: PanierRules, variants: ["classique", "sans-etiquette"], seats: { min: 1, max: 6, fill: 3 }, teams: 0,
  stock: (o) => ({ notions: taille(o.short ? o.rules.shortNotions : o.rules.notions, o.seats) + 2, faits: 2, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), seats = mains(o), k = Math.min(taille(o.short ? o.rules.shortNotions : o.rules.notions, seats.length), Math.max(2, stock.notions.length - 1)), all = r.shuffle(stock.notions.map((_, i) => i)), panier = all.slice(0, k), ailleurs = all.slice(k, k + 2);
    const pieces: Piece[] = [...panier.flatMap((n, i) => { const f = r.shuffle(faitsNotion(stock, n)); return [piece(stock, f[0]!, true, r), ...(f[1] !== undefined && i % 2 === 0 ? [piece(stock, f[1], i % 4 === 0 ? false : true, r)] : [])]; }), ...ailleurs.map((n) => piece(stock, r.pick(faitsNotion(stock, n)), true, r))];
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, panier, pieces: r.shuffle(pieces).map((p) => ({ ...p, pris: null, by: null })), round: 1, rounds: Math.max(3, Math.ceil((k * 1.55) / bras(seats)) + o.rules.spare), seats: seats.map((m) => ({ ...m, points: 0, refus: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const p = asIndex(field(raw, "piece"), s.pieces.length), n = asIndex(field(raw, "notion"), s.panier.length);
    if (s.pieces[p]!.pris !== null) throw new RuleError("piece-prise"); if (s.pieces.some((x) => x.pris === n)) throw new RuleError("notion-servie");
    return { piece: p, notion: n };
  },
  demand: (s, _i, c) => ({ topic: s.stock.notions[s.panier[c.notion]!]!.topic, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.seats[i]!, left = s.panier.map((_, k) => k).filter((k) => !s.pieces.some((x) => x.pris === k)), n = left[(i + r.int(0, left.length - 1)) % left.length]!, free = s.pieces.map((_, k) => k).filter((k) => s.pieces[k]!.pris === null), good = free.filter((k) => juste(s.pieces[k]!) && s.stock.faits[s.pieces[k]!.f]!.n === s.panier[n]);
    return { piece: good.length && lit(me, r) ? good[0]! : r.pick(free), notion: n };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue;
      if (!hit(m)) { ev.push({ k: "fixation-ratee", s: m.seat, to: [m.seat] }); continue; }
      const p = s.pieces[c.piece]!, ok = juste(p) && s.stock.faits[p.f]!.n === s.panier[c.notion];
      if (!ok) { me.refus.push([c.piece, c.notion]); ev.push({ k: "ne-tient-pas", s: m.seat, t: c.piece, o: c.notion, x: juste(p) ? "ailleurs" : "felee", to: [m.seat] }); continue; }
      me.points += s.r.fix; if (p.pris === null && !s.pieces.some((x) => x.pris === c.notion)) { p.pris = c.notion; p.by = m.seat; } ev.push({ k: "fixe", s: m.seat, t: c.piece, n: c.notion });
    }
    const full = s.panier.every((_, k) => s.pieces.some((x) => x.pris === k));
    if (!full && s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; if (full) { const left = s.rounds - s.round; for (const x of s.seats) x.points += s.r.full + left * s.r.left; ev.push({ k: "panier-servi", n: left }); } else ev.push({ k: "panier-incomplet", n: s.panier.filter((_, k) => !s.pieces.some((x) => x.pris === k)).length });
    return { state: s, events: ev, outcome: ensemble(s.seats.map((x) => x.points), full, "panier-servi", "panier-incomplet", 1 + Number(s.round < s.rounds) + Number(s.round <= s.rounds - 2)) };
  },
  view(s, seat) {
    const flou = s.variant === "sans-etiquette" && !s.over;
    return {
      round: s.round, rounds: s.rounds, panier: s.panier.map((n, k) => { const by = s.pieces.find((x) => x.pris === k); return { notion: s.stock.notions[n]!.label, subject: s.stock.notions[n]!.subject, servie: !!by, by: by?.by ?? null }; }),
      // la pièce ne dit jamais de quelle leçon elle vient : c'est à l'élève de le reconnaître
      pieces: s.pieces.map((p) => { const c = carte(s.stock, p); return { ...c, notion: "", subject: flou || p.pris === null ? "" : c.subject, pris: p.pris }; }), points: s.seats.map((x) => x.points), refus: seat === null ? [] : clone(s.seats[seat]!.refus), felees: s.over ? s.pieces.flatMap((p, k) => (juste(p) ? [] : [k])) : null, corrige: s.over ? s.pieces.flatMap((p) => (juste(p) ? [] : [{ ask: s.stock.faits[p.f]!.ask, left: s.stock.faits[p.f]!.left, right: s.stock.faits[p.f]!.right }])) : null,
    };
  },
};
