/**
 * Le Créateur de jeu. On assemble un défi avec des blocs, puis on le fait jouer aux autres.
 *
 * Un cycle a quatre temps : composer, jouer deux fois, voter. Pour publier son défi, il faut d'abord le
 * réussir soi-même. Un sujet, un niveau et un piège donnent un budget ; l'auteur décide de la part du
 * joueur et garde le reste, touché à chaque réussite. Trop avare, personne ne vient. Le défi préféré de la
 * table rapporte aussi. Le royaume propose toujours un défi simple à qui ne trouve rien à son goût.
 */
import { RuleError, clone, drawTopics, levelOf, type Topic } from "../moteur";
import { bilan, mode, nombre, parmi, sujet, tiers, z, type Base, type Sujet } from "./commun";
import { PIEGES, budget, type Piege } from "./listes";

const Rules = z.object({ cycles: z.int().min(1).max(5).default(3), shortCycles: z.int().min(1).max(3).default(2), vote: z.int().min(0).max(10).default(3), royal: z.int().min(1).max(6).default(2) });
type R = z.infer<typeof Rules>;
export type Defi = { de: number; t: Sujet; id: string; niveau: number; piege: Piege; part: number; joues: number; reussis: number; voix: number };
export type CreateurState = Base & { r: R; topics: Topic[]; defis: Defi[]; joue: number[][]; suite: number[]; pts: number[] };
export type CreateurChoice = { t: number; niveau: number; piege: Piege; part: number } | { defi: number } | { voix: number };
export type CreateurView = { phase: "composer" | "jouer" | "voter"; cycle: number; cycles: number; sujets: Sujet[]; defis: (Omit<Defi, "id"> & { gain: number })[]; joue: number[]; royal: number; suite: number; pts: number[]; publie: boolean };
const pas = (s: CreateurState) => (s.round - 1) % 4, cycle = (s: CreateurState) => Math.floor((s.round - 1) / 4), phase = (s: CreateurState) => (pas(s) === 0 ? "composer" : pas(s) === 3 ? "voter" : "jouer");
const sujets = (s: CreateurState) => [0, 1, 2].map((k) => s.topics[(cycle(s) * 3 + k) % s.topics.length]!);
/** Ce que ce défi promet à qui le réussit, avant l'effet de foule. */
const gain = (d: Defi, suite: number) => d.part * (d.piege === "chaine" && suite > 0 ? 2 : 1);

export const createur = mode<CreateurState, CreateurChoice, CreateurView, R>({
  rules: Rules, variants: ["classique", "exposition"], seats: { min: 2, max: 24, fill: 4 },
  setup(o, r, b) { const n = o.short ? o.rules.shortCycles : o.rules.cycles; return { ...b, r: o.rules, rounds: 4 * n, topics: drawTopics(o.topics, Math.max(3, Math.min(9, o.topics.length)), r), defis: [], joue: o.seats.map(() => []), suite: o.seats.map(() => 0), pts: o.seats.map(() => 0) }; },
  quiz: (s) => phase(s) !== "voter",
  check(s, i, raw) {
    if (phase(s) === "composer") { const niveau = nombre(raw, "niveau", 1, 3), piege = parmi(raw, "piege", PIEGES); return { t: nombre(raw, "t", 0, 2), niveau, piege, part: nombre(raw, "part", 1, budget(niveau, piege) - 1) }; }
    if (phase(s) === "voter") { const v = nombre(raw, "voix", -1, s.defis.length - 1); if (v >= 0 && s.defis[v]!.de === i) throw new RuleError("ton-defi"); return { voix: v }; }
    const d = nombre(raw, "defi", -1, s.defis.length - 1); if (d >= 0 && s.defis[d]!.de === i) throw new RuleError("ton-defi"); if (d >= 0 && s.joue[i]!.includes(d)) throw new RuleError("deja-joue"); return { defi: d };
  },
  demand(s, _i, c) {
    if ("niveau" in c) return { topic: sujets(s)[c.t]!.id, difficulty: levelOf(s.base - 1 + c.niveau) }; if ("voix" in c) return null;
    const d = s.defis[c.defi]; return d ? { topic: d.id, difficulty: levelOf(s.base - 1 + d.niveau) } : { topic: null, difficulty: s.base };
  },
  bot(s, i, r) {
    if (phase(s) === "composer") { const niveau = r.int(1, s.ia[i]! > 0.7 ? 3 : 2), piege = r.pick(PIEGES), b = budget(niveau, piege); return { t: r.int(0, 2), niveau, piege, part: Math.max(1, Math.min(b - 1, Math.round(b * (0.4 + r.next() * 0.35)))) }; }
    const open = s.defis.map((d, k) => ({ d, k })).filter((x) => x.d.de !== i && (phase(s) === "voter" || !s.joue[i]!.includes(x.k)));
    if (phase(s) === "voter") return { voix: open.length ? open.map((x) => ({ k: x.k, v: x.d.part + x.d.reussis + r.next() * 3 })).sort((a, b) => b.v - a.v)[0]!.k : -1 };
    const best = open.map((x) => ({ k: x.k, v: gain(x.d, s.suite[i]!) * (s.ia[i]! - 0.07 * x.d.niveau) + r.next() * 1.5 })).sort((a, b) => b.v - a.v)[0]; return { defi: best && best.v > s.r.royal * s.ia[i]! ? best.k : -1 };
  },
  play(s, coups, r, ev, last) {
    if (phase(s) === "composer") {
      s.defis = coups.map(({ seat, c }) => { const x = c as Extract<CreateurChoice, { niveau: number }>, t = sujets(s)[x.t]!; ev.push({ k: "publie", s: seat, ...(s.variant === "exposition" ? {} : { n: x.niveau, x: x.piege }) }); return { de: seat, t: sujet(t), id: t.id, niveau: x.niveau, piege: x.piege, part: x.part, joues: 0, reussis: 0, voix: 0 }; });
      if (s.variant === "exposition") s.defis = r.shuffle(s.defis); s.joue = s.joue.map(() => []); if (!s.defis.length) ev.push({ k: "rien-publie" });
    } else if (phase(s) === "jouer") {
      const won = new Set(coups.map((x) => x.seat));
      for (const { seat, c, net } of coups) {
        const k = (c as { defi: number }).defi, d = s.defis[k];
        if (!d) { s.pts[seat]! += s.r.royal; ev.push({ k: "defi-royal", s: seat, n: s.r.royal }); continue; }
        const foule = coups.filter((x) => x.seat !== seat && (x.c as { defi: number }).defi === k).length; let p = gain(d, s.suite[seat]!) + (d.piege === "foule" ? foule : 0); if (d.piege === "sans-indice" && !net) p = Math.max(1, Math.floor(p / 2));
        const a = budget(d.niveau, d.piege) - d.part; d.reussis++; s.joue[seat]!.push(k); s.pts[seat]! += p; if (s.variant === "exposition") { ev.push({ k: "defi-reussi", s: seat, t: k, n: p }); continue; }
        s.pts[d.de]! += a; ev.push({ k: "defi-reussi", s: seat, o: d.de, t: k, n: p, x: String(a) });
      }
      s.suite = s.suite.map((x, i) => (won.has(i) ? x + 1 : 0));
    } else {
      // « exposition » : les auteurs ne touchent leur part qu'au moment où l'on lève les noms
      if (s.variant === "exposition") for (const [k, d] of s.defis.entries()) { const a = d.reussis * (budget(d.niveau, d.piege) - d.part); s.pts[d.de]! += a; if (a) ev.push({ k: "auteur", s: d.de, t: k, n: a }); }
      for (const { c } of coups) { const v = (c as { voix: number }).voix; if (v >= 0) s.defis[v]!.voix++; }
      const top = Math.max(0, ...s.defis.map((d) => d.voix)); for (const [k, d] of s.defis.entries()) if (d.voix) { s.pts[d.de]! += s.r.vote * (d.voix === top ? 2 : 1); ev.push({ k: d.voix === top ? "defi-prefere" : "defi-aime", s: d.de, t: k, n: s.r.vote * (d.voix === top ? 2 : 1) }); }
    }
    return last ? bilan(s, { reason: "atelier-ferme", won: tiers(s.pts), scores: s.pts }) : null;
  },
  view(s, i) {
    return { phase: phase(s), cycle: cycle(s) + 1, cycles: s.rounds / 4, sujets: sujets(s).map(sujet), defis: phase(s) === "composer" && !s.over ? [] : clone(s.defis).map(({ id: _id, ...d }) => ({ ...d, gain: gain(d as Defi, i === null ? 0 : s.suite[i]!), de: s.variant === "exposition" && !s.over && d.de !== i ? -1 : d.de })), joue: i === null ? [] : [...s.joue[i]!], royal: s.r.royal, suite: i === null ? 0 : s.suite[i]!, pts: [...s.pts], publie: i !== null && s.defis.some((d) => d.de === i) };
  },
});
