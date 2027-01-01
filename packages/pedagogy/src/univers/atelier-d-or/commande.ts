/**
 * La Commande impossible. Un client veut tout et son contraire : léger et plein, sobre et varié. Sur l'étagère,
 * neuf pièces avec une taille, une teinte et une forme ; il existe toujours au moins un assemblage qui le contente.
 * Chaque bonne réponse pose une pièce, et peut en retirer une. Une pièce qui dit faux casse au montage.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { carte, dur, faitsNotion, juste, lit, mains, piece, seuil, stockDe, type Carte, type Main, type Piece } from "./etabli";
import { CLIENTS, GALBES, PLACES, TEINTES, comble, type Voeu } from "./listes";
import type { Stock } from "./matiere";

export const CommandeRules = z.object({ spare: z.int().min(1).max(8).default(4), shortSpare: z.int().min(0).max(6).default(3), wish: z.int().min(0).max(20).default(4), early: z.int().min(0).max(20).default(4), shelf: z.int().min(7).max(12).default(9) });
type R = z.infer<typeof CommandeRules>;
export type Brique = Piece & { taille: number; teinte: number; galbe: number };
type Siege = Main & { pose: number[]; casse: number[]; livre: number | null };
export type CommandeState = { r: R; variant: string; base: Difficulty; stock: Stock; client: number; voeux: Voeu[]; etagere: Brique[]; round: number; rounds: number; seats: Siege[]; over: boolean };
export type CommandeChoice = { pose: number; ote: number | null };
export type CommandeView = { client: number; round: number; rounds: number; voeux: (Voeu & { ok: boolean })[]; etagere: { carte: Carte; taille: number; teinte: number; galbe: number; etat: "libre" | "posee" | "cassee" }[]; places: number; livre: number | null; etablis: { pieces: number; livre: boolean }[]; exemple: number[] | null };

const subsets = (ids: readonly number[]): number[][] => { const out: number[][] = []; for (let m = 1; m < 1 << ids.length; m++) { const x = ids.filter((_, i) => m & (1 << i)); if (x.length <= PLACES) out.push(x); } return out; };
/** Assemblages de pièces justes qui comblent tout. */
export const solutions = (voeux: readonly Voeu[], etagere: readonly Brique[]) => subsets(etagere.flatMap((b, i) => (juste(b) ? [i] : []))).filter((x) => voeux.every((v) => comble(v, x.map((i) => etagere[i]!))));

export const commande: Engine<CommandeState, CommandeChoice, CommandeView, R> = {
  rules: CommandeRules, variants: ["classique", "client-presse"], seats: { min: 1, max: 12, fill: 3 }, teams: 0,
  stock: () => ({ notions: 5, faits: 2, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), k = o.rules.shelf, ids = r.shuffle(stock.notions.map((_, n) => r.shuffle(faitsNotion(stock, n))).flatMap((f) => f.slice(0, 2))); while (ids.length < k) ids.push(...ids.slice(0, k - ids.length));
    let best: { etagere: Brique[]; voeux: Voeu[]; sol: number[][] } | null = null;
    for (let t = 0; t < 400; t++) {
      const fele = new Set(r.shuffle(Array.from({ length: k }, (_, i) => i)).slice(0, k > 9 ? 3 : 2)), etagere = ids.slice(0, k).map((f, i): Brique => ({ ...piece(stock, f, !fele.has(i), r), taille: r.int(1, 3), teinte: r.int(0, TEINTES - 1), galbe: r.int(0, GALBES - 1) }));
      const plein = r.int(3, 4), voeux: Voeu[] = r.shuffle([{ k: "leger", n: plein * 2 - r.int(0, 2) }, { k: "plein", n: plein }, { k: "sobre", n: r.int(1, 2) }, { k: "varie", n: r.int(2, 3) }, ...(o.short ? [] : [r.next() < 0.5 ? { k: "sans" as const, n: r.int(0, TEINTES - 1) } : { k: "avec" as const, n: r.int(0, GALBES - 1) }])]);
      const sol = solutions(voeux, etagere); if (!sol.length) continue;
      if (!best || Math.abs(sol.length - 3) < Math.abs(best.sol.length - 3)) best = { etagere, voeux, sol }; if (sol.length >= 2 && sol.length <= 5) break;
    }
    const { etagere, voeux, sol } = best!, need = Math.min(...sol.map((x) => x.length));
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, client: r.int(0, CLIENTS - 1), voeux, etagere, round: 1, rounds: Math.max(4, need + (o.short ? o.rules.shortSpare : o.rules.spare) - Number(o.variant === "client-presse")), seats: mains(o).map((m) => ({ ...m, pose: [], casse: [], livre: null })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.seats[i]!.livre === null,
  check(s, i, raw) {
    const me = s.seats[i]!, pose = asIndex(field(raw, "pose"), s.etagere.length), o = field(raw, "ote"), ote = o === null || o === undefined ? null : asIndex(o, s.etagere.length);
    if (me.pose.includes(pose)) throw new RuleError("deja-posee"); if (me.casse.includes(pose)) throw new RuleError("piece-fendue");
    if (ote !== null && !me.pose.includes(ote)) throw new RuleError("cases-vides"); if (ote === null && me.pose.length >= PLACES) throw new RuleError("plus-de-place");
    return { pose, ote };
  },
  demand: (s, _i, c) => { const b = s.etagere[c.pose]!; return { topic: s.stock.notions[s.stock.faits[b.f]!.n]!.topic, difficulty: dur(s.base + Number(b.taille === 3)) }; },
  bot(s, i, r) {
    const me = s.seats[i]!, sol = solutions(s.voeux, s.etagere).map((x) => ({ x, miss: x.filter((k) => !me.pose.includes(k)), extra: me.pose.filter((k) => !x.includes(k)) })).sort((a, b) => a.miss.length + a.extra.length - b.miss.length - b.extra.length)[0], free = s.etagere.map((_, k) => k).filter((k) => !me.pose.includes(k) && !me.casse.includes(k));
    const full = me.pose.length >= PLACES, any = { pose: r.pick(free), ote: full ? me.pose[0]! : null };
    if (!sol || !lit(me, r)) return any;
    const pose = sol.miss[0]; return pose === undefined ? any : { pose, ote: sol.extra[0] ?? null };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "montage-rate", s: m.seat, to: [m.seat] }); continue; }
      const b = s.etagere[c.pose]!; if (c.ote !== null) { me.pose = me.pose.filter((x) => x !== c.ote); ev.push({ k: "ote", s: m.seat, t: c.ote, to: [m.seat] }); }
      if (!juste(b)) { me.casse.push(c.pose); ev.push({ k: "casse", s: m.seat, t: c.pose, to: [m.seat] }); } else { me.pose.push(c.pose); ev.push({ k: "monte", s: m.seat, t: c.pose, n: me.pose.length }); }
      if (me.pose.length && s.voeux.every((v) => comble(v, me.pose.map((x) => s.etagere[x]!)))) { me.livre = s.round; ev.push({ k: "livree", s: m.seat }); }
    }
    if (s.round < s.rounds && s.seats.some((x) => x.livre === null)) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => (x.pose.length ? s.voeux.filter((v) => comble(v, x.pose.map((k) => s.etagere[k]!))).length * s.r.wish : 0) + (x.livre !== null ? 10 + (s.rounds - x.livre) * s.r.early : 0));
    return { state: s, events: ev, outcome: seuil(pts, s.seats.map((x) => x.livre !== null), "client-content", "client-reparti", (i) => 1 + Number(s.seats[i]!.casse.length === 0) + Number(s.seats[i]!.livre! <= s.rounds - 2)) };
  },
  view(s, seat) {
    const me = seat === null ? null : s.seats[seat]!, mine = (me?.pose ?? []).map((k) => s.etagere[k]!);
    return {
      client: s.client, round: s.round, rounds: s.rounds, voeux: s.voeux.map((v) => ({ ...v, ok: mine.length > 0 && comble(v, mine) })), places: PLACES, livre: me?.livre ?? null, etablis: s.seats.map((x) => ({ pieces: x.pose.length, livre: x.livre !== null })),
      etagere: s.etagere.map((b, k) => ({ carte: carte(s.stock, b), taille: b.taille, teinte: b.teinte, galbe: b.galbe, etat: me?.pose.includes(k) ? "posee" : me?.casse.includes(k) ? "cassee" : "libre" })), exemple: s.over ? solutions(s.voeux, s.etagere)[0] ?? null : null,
    };
  },
};
