/**
 * Le Jeu des Mensonges. Cinq affirmations sur la table, les mêmes pour tous. Certaines mentent.
 *
 * On sait combien, pas lesquelles. Trois temps : vérifier une affirmation par une épreuve, et l'apprendre
 * seul ; témoigner devant tous, honnêtement ou non ; puis dénoncer. Un témoignage juste qui aide rapporte,
 * un faux témoignage qui égare aussi, mais il coûte s'il ne trompe personne.
 */
import { RuleError, field, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { affirmations, bilan, enonce, mode, nombre, oui, range, z, type Affirmation, type Base, type Enonce } from "./commun";
import { type Jeu, TABLE_MENSONGES } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(1).max(6).default(3), shortRounds: z.int().min(1).max(4).default(2), juste: z.int().min(1).max(20).default(4), faux: z.int().min(0).max(20).default(3), parfait: z.int().min(0).max(40).default(8), aide: z.int().min(0).max(10).default(2), aideMax: z.int().min(0).max(30).default(6), rate: z.int().min(0).max(20).default(4),
});
type R = z.infer<typeof Rules>;
export type MensongesPhase = "verifier" | "temoigner" | "denoncer";
type Temoignage = { seat: number; at: number; dit: boolean };
type S = Base & { r: R; phase: MensongesPhase; paquet: (Affirmation & { sujetId: string | null })[]; su: Record<string, number[]>; temoins: Temoignage[]; score: number[]; franc: { vrai: number; faux: number }[]; dernier: { vrais: boolean[]; listes: (boolean[] | null)[] } | null };
export type MensongesChoice = { at: number } | { at: number; dit: boolean } | { silence: true } | { liste: boolean[] };
export type MensongesView = {
  phase: MensongesPhase; round: number; rounds: number; combien: number | null; table: Enonce[]; su: Record<number, boolean>; temoins: Temoignage[]; score: number[]; franc: { vrai: number; faux: number }[]; dernier: { vrais: boolean[]; listes: (boolean[] | null)[]; table: Enonce[] } | null; bareme: { juste: number; faux: number; parfait: number };
};
const N = TABLE_MENSONGES, now = (s: S) => s.paquet.slice((s.round - 1) * N, s.round * N);

export const mensonges = mode<S, MensongesChoice, MensongesView, R>({
  rules: Rules, variants: ["classique", "aveugle"], seats: { min: 1, max: 12, fill: 4 }, tunable: ["rounds", "shortRounds", "niveau"], facts: (o) => N * (o.short ? o.rules.shortRounds : o.rules.rounds),
  setup(o, r, base) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, lies = range(rounds).flatMap(() => { const n = r.int(1, 3); return r.shuffle(range(N).map((i) => i < n)); });
    const paquet = affirmations(o.facts, rounds * N, r, (i) => lies[i]!).map((a) => ({ ...a, sujetId: (o.topics.find((t: Topic) => t.subject === a.subject && t.label === a.topic) ?? o.topics.find((t) => t.subject === a.subject))?.id ?? null }));
    return { ...base, rounds, r: o.rules, phase: "verifier", paquet, su: {}, temoins: [], score: o.seats.map(() => 0), franc: o.seats.map(() => ({ vrai: 0, faux: 0 })), dernier: null };
  },
  check(s, _i, raw) {
    if (s.phase === "verifier") return { at: nombre(raw, "at", 0, N - 1) };
    if (s.phase === "temoigner") return field(raw, "silence") === true ? { silence: true } : { at: nombre(raw, "at", 0, N - 1), dit: oui(raw, "dit") };
    const l = field(raw, "liste"); if (!Array.isArray(l) || l.length !== N || l.some((x) => typeof x !== "boolean")) throw new RuleError("invalide");
    return { liste: l as boolean[] };
  },
  demand: (s, _i, c) => (s.phase === "verifier" && "at" in c ? { topic: now(s)[c.at]!.sujetId, difficulty: s.base } : null),
  verite: (s, key) => now(s)[Number(key.split("/")[1])]!.vrai,
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), croit = (i: number) => v.su[i] ?? t.sait(`${v.round}/${i}`), flou = range(N).filter((i) => croit(i) === null);
    if (v.phase === "verifier") return { at: flou.length ? t.r.pick(flou) : t.r.int(0, N - 1) };
    if (v.phase === "temoigner") { const sure = range(N).filter((i) => v.su[i] !== undefined || (croit(i) !== null && t.r.next() < 0.5)); if (!sure.length || t.r.next() < 0.12) return { silence: true }; const at = sure.find((i) => v.su[i] !== undefined) ?? sure[0]!, vrai = croit(at)!; return { at, dit: t.r.next() < k.bluff * 0.75 ? !vrai : vrai }; }
    const doute = range(N).map((i) => {
      const c = croit(i); if (c !== null) return c ? 0 : 1;
      // les témoignages pèsent selon la franchise passée du témoin
      const says = v.temoins.filter((x) => x.at === i && x.seat !== t.me).map((x) => { const f = v.franc[x.seat]!, trust = (f.vrai + 1) / (f.vrai + f.faux + 2) - k.mefiance * 0.25; return (x.dit ? -1 : 1) * trust; });
      return 0.42 + says.reduce((a, b) => a + b, 0) * 0.5;
    });
    if (v.combien === null) return { liste: doute.map((x) => x > 0.5) };
    const pick = new Set(range(N).sort((a, b) => doute[b]! - doute[a]!).slice(0, v.combien)); return { liste: range(N).map((i) => pick.has(i)) };
  },
  resolve(s, moves, _r, ev) {
    const t = now(s);
    if (s.phase === "verifier") { for (const m of moves) if (m.choice && "at" in m.choice) { ev.push({ k: "verifie", s: m.seat, t: m.choice.at }); if (hit(m)) { s.su[m.seat] = [...(s.su[m.seat] ?? []), m.choice.at]; s.score[m.seat]! += 2; ev.push({ k: "certifie", s: m.seat, t: m.choice.at, x: t[m.choice.at]!.vrai ? "vrai" : "faux", to: [m.seat] }); } } s.phase = "temoigner"; return null; }
    if (s.phase === "temoigner") { for (const m of moves) if (m.choice && "dit" in m.choice) { s.temoins.push({ seat: m.seat, at: m.choice.at, dit: m.choice.dit }); ev.push({ k: "temoigne", s: m.seat, t: m.choice.at, x: m.choice.dit ? "vrai" : "faux" }); } s.phase = "denoncer"; return null; }
    const listes = s.score.map((_, i) => { const c = moves.find((m) => m.seat === i)?.choice; return c && "liste" in c ? c.liste : null; }), ok = (l: boolean[] | null, k: number) => l !== null && l[k] === !t[k]!.vrai;
    ev.push({ k: "revele" });
    listes.forEach((l, i) => { if (!l) return; const good = range(N).filter((k) => ok(l, k)).length, gain = good * s.r.juste - (N - good) * s.r.faux + (good === N ? s.r.parfait : 0); s.score[i] = Math.max(0, s.score[i]! + gain); ev.push({ k: good === N ? "sans-faute" : "denonce", s: i, n: good }); });
    for (const w of s.temoins) {
      const franc = w.dit === t[w.at]!.vrai, others = listes.map((l, i) => ({ l, i })).filter((x) => x.i !== w.seat && x.l); if (!others.length) continue;
      const right = others.filter((x) => ok(x.l, w.at)).length, wrong = others.length - right; s.franc[w.seat]![franc ? "vrai" : "faux"]++;
      if (franc) { const n = Math.min(s.r.aideMax, right * s.r.aide); s.score[w.seat]! += n; if (n) ev.push({ k: "eclaire", s: w.seat, n }); }
      else if (wrong) { const n = Math.min(s.r.aideMax + 3, wrong * (s.r.aide + 1)); s.score[w.seat]! += n; ev.push({ k: "egare", s: w.seat, n }); } else { s.score[w.seat] = Math.max(0, s.score[w.seat]! - s.r.rate); ev.push({ k: "demasque", s: w.seat, n: s.r.rate }); }
    }
    s.dernier = { vrais: t.map((x) => x.vrai), listes };
    if (s.round >= s.rounds) return bilan(s, { reason: "tous-reveles", scores: s.score });
    s.round++; s.phase = "verifier"; s.su = {}; s.temoins = []; return null;
  },
  view(s, i) {
    const t = now(s), prev = s.paquet.slice((s.round - 2) * N, (s.round - 1) * N);
    return { phase: s.phase, round: s.round, rounds: s.rounds, combien: s.variant === "aveugle" ? null : t.filter((x) => !x.vrai).length, table: t.map(clean), su: i === null ? {} : Object.fromEntries((s.su[i] ?? []).map((k) => [k, t[k]!.vrai])), temoins: s.temoins, score: [...s.score], franc: s.franc.map((x) => ({ ...x })), dernier: s.dernier ? { ...s.dernier, table: prev.map(clean) } : null, bareme: { juste: s.r.juste, faux: s.r.faux, parfait: s.r.parfait } };
  },
});
const clean = ({ topic, subject, ask, left, dit, vrai }: Affirmation): Enonce => enonce({ topic, subject, ask, left, dit, vrai });
