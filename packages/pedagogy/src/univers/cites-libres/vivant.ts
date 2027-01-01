/**
 * Le Monde vivant (ensemble). Une île de vingt parcelles : eau, forêt, champ, village, sable. On choisit une
 * parcelle et un projet ; le projet se fait quand assez de bonnes réponses l'ont porté. Puis le monde répond,
 * toujours par les mêmes règles : un champ loin de l'eau sèche, le sable entre deux forêts reverdit, et le
 * vent, à dates fixes, couvre les champs que ni forêt ni village n'abrite. Si personne ne réussit, le monde attend.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { voisines } from "./carte";
import { carnet, cent, charge, finCommune, mains, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const VivantRules = z.object({
  rounds: z.int().min(5).max(16).default(8), shortRounds: z.int().min(4).max(10).default(6), need: z.number().min(0.1).max(1.5).default(0.36), wind: z.int().min(2).max(6).default(3), woods: z.int().min(1).max(12).default(4), homes: z.int().min(1).max(8).default(2), fields: z.int().min(1).max(10).default(3), ease: z.int().min(0).max(4).default(1), /** Ce qui doit manquer à l'île au départ : sinon la partie finirait avant d'avoir commencé. */ gap: z.int().min(1).max(10).default(4),
});
type R = z.infer<typeof VivantRules>;
export const L5 = 5, H4 = 4, EAU = 0, FORET = 1, CHAMP = 2, VILLAGE = 3, SABLE = 4, ROC = 5;
/** Planter, creuser un canal, semer, bâtir : ce que devient la parcelle. */
export const PROJETS = [FORET, EAU, CHAMP, VILLAGE] as const;
const near = voisines(L5, H4);
export type VivantState = { tient: boolean; r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; sol: number[]; chantier: Record<string, number>; but: [number, number, number]; faits: { at: number; p: number }[]; sujets: Topic[] };
export type VivantChoice = { at: number; p: number };
export type VivantView = { /** L'équilibre est atteint : il doit encore durer une manche. */ tient: boolean; round: number; rounds: number; besoin: number; wind: number; vent: number; sol: number[]; chantier: { at: number; p: number; n: number }[]; but: number[]; compte: number[]; /** Ce que deviendra l'île si rien ne change. */ suite: { at: number; en: number }[]; sujets: Sujet[]; open: number[][]; mine: number | null };
/** Forêts, villages nourris, champs arrosés. */
export const compte = (sol: readonly number[]): [number, number, number] => [sol.filter((x) => x === FORET).length, sol.filter((x, i) => x === VILLAGE && near[i]!.some((j) => sol[j] === CHAMP)).length, sol.filter((x, i) => x === CHAMP && near[i]!.some((j) => sol[j] === EAU)).length];
/** La réponse du monde. Toutes les parcelles changent en même temps. */
export const evolue = (sol: readonly number[], vent: boolean): number[] => sol.map((x, i) => { const n = (k: number) => near[i]!.filter((j) => sol[j] === k).length; return x === CHAMP && (!n(EAU) || (vent && !n(FORET) && !n(VILLAGE))) ? SABLE : x === SABLE && n(FORET) >= 2 ? FORET : x; });
const ou = (s: VivantState, p: number) => s.sol.flatMap((x, i) => { const near1 = (k: number) => near[i]!.some((j) => s.sol[j] === k); return (p === 0 && (x === SABLE || x === CHAMP)) || (p === 1 && (x === SABLE || x === CHAMP) && near1(EAU)) || (p === 2 && (x === SABLE || x === FORET)) || (p === 3 && (x === SABLE || x === CHAMP)) ? [i] : []; });
const vente = (s: VivantState) => s.round % s.r.wind === 0, sujet = (s: VivantState, p: number) => s.sujets[(p + s.round * 3) % s.sujets.length]!, reussi = (s: VivantState) => compte(s.sol).every((n, k) => n >= s.but[k]!);
export const vivant: Engine<VivantState, VivantChoice, VivantView, R> = {
  rules: VivantRules, variants: ["riviere", "dunes"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), col = r.int(1, 3), sol = Array.from({ length: L5 * H4 }, () => SABLE); let x = col; for (let y = 0; y < (o.variant === "dunes" ? 2 : 3); y++) { sol[y * L5 + x] = EAU; x = Math.max(0, Math.min(4, x + r.int(-1, 1))); if (y < 2 && sol[(y + 1) * L5 + x] === SABLE && y + 1 < 3) sol[y * L5 + x] = EAU; }
    const free = r.shuffle(sol.flatMap((v, i) => (v === SABLE ? [i] : []))), put = (v: number, n: number) => { for (let k = 0; k < n && free.length; k++) sol[free.pop()!] = v; }; put(ROC, 1); put(FORET, 2); put(VILLAGE, 1);
    const wet = free.filter((i) => near[i]!.some((j) => sol[j] === EAU)); for (const i of wet.slice(0, 2)) sol[i] = CHAMP; const e = o.short ? o.rules.ease : 0, but: [number, number, number] = [Math.max(1, o.rules.woods - e), Math.max(1, o.rules.homes - e), Math.max(1, o.rules.fields - e)], la = compte(sol), manque = () => sum(but.map((b, k) => Math.max(0, b - la[k]!)));
    for (let k = 0; manque() < o.rules.gap && k < 30; k++) but[(k % 3) as 0 | 1 | 2]++;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: mains(o), c: carnet(o.seats.length), sol, chantier: {}, but, tient: false, faits: [], sujets: drawTopics(o.topics, 13, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) { const p = nombre(raw, "p", 4), at = nombre(raw, "at", L5 * H4); if (!ou(s, p).includes(at)) throw new RuleError(p === 1 ? "canal-sans-eau" : "projet-impossible"); return { at, p }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c.p).id, difficulty: s.base }),
  bot(s, _i, r) {
    const now = compte(s.sol), lack = s.but.map((b, k) => Math.max(0, b - now[k]!)), worth = (sol: number[]) => { let w = sol; w = evolue(w, vente(s)); const c = compte(w), d = compte(evolue(w, true)); return sum(c.map((n, k) => Math.min(n, s.but[k]!) * 2 + Math.min(d[k]!, s.but[k]!))) + 0.5 * w.filter((x) => x === EAU).length; };
    const all = [0, 1, 2, 3].flatMap((p) => ou(s, p).map((at) => { const sol = [...s.sol]; sol[at] = PROJETS[p]!; return { at, p, v: worth(sol) + (s.chantier[`${at}/${p}`] ?? 0) * 3 + (p === 0 ? lack[0]! : p === 3 ? lack[1]! : p === 2 ? lack[2]! : 0) * 0.1 }; })); const b = mieux(all, (x) => x.v + r.next() * 0.35, r); return { at: b.at, p: b.p };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], need = charge(s.mains, s.r.need, 0.5); noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m));
    for (const m of ok) { const k = `${m.choice!.at}/${m.choice!.p}`; s.chantier[k] = cent((s.chantier[k] ?? 0) + val(m)); ev.push({ k: "projet", s: m.seat, t: m.choice!.at, n: m.choice!.p }); }
    for (const [k, n] of Object.entries(s.chantier).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) { const [at, p] = k.split("/").map(Number) as [number, number]; if (n < need) continue; delete s.chantier[k]; if (!ou(s, p).includes(at)) continue; s.sol[at] = PROJETS[p]!; s.faits.push({ at, p }); ev.push({ k: "fait", t: at, n: p }); }
    if (ok.length) { const blow = vente(s), next = evolue(s.sol, blow); if (blow) ev.push({ k: "vent" }); next.forEach((x, i) => { if (x !== s.sol[i]) ev.push({ k: x === SABLE ? "seche" : "reverdit", t: i }); }); s.sol = next; } else ev.push({ k: "monde-attend" });
    for (const k of Object.keys(s.chantier)) { const [at, p] = k.split("/").map(Number) as [number, number]; if (!ou(s, p).includes(at)) delete s.chantier[k]; }
    // une île vivante, c'est une île qui tient : son équilibre doit durer jusqu'à la fin de la manche d'après
    if (reussi(s) && ((s.tient && ok.length) || s.round >= s.rounds)) return { state: s, events: ev, outcome: finCommune(s.c, true, "ile-vivante", () => s.round < s.rounds) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "ile-seche", () => false) };
    if (reussi(s) && !s.tient) ev.push({ k: "tient" }); s.tient = reussi(s); s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, besoin: charge(s.mains, s.r.need, 0.5), wind: s.r.wind, vent: (s.r.wind - (s.round % s.r.wind)) % s.r.wind, sol: [...s.sol], chantier: Object.entries(s.chantier).map(([k, n]) => { const [at, p] = k.split("/").map(Number) as [number, number]; return { at, p, n }; }), but: [...s.but], compte: compte(s.sol), tient: s.tient, suite: evolue(s.sol, vente(s)).flatMap((x, at) => (x !== s.sol[at] ? [{ at, en: x }] : [])), sujets: sujets([0, 1, 2, 3].map((p) => sujet(s, p))), open: seat === null ? [[], [], [], []] : [0, 1, 2, 3].map((p) => ou(s, p)), mine: seat }),
};
export const apportVivant = (s: VivantState, i: number): Apport[] => { const f = s.faits[i % Math.max(1, s.faits.length)]; return f && s.c.justes[i]! > 0 ? [{ k: "trace", i: f.p, n: 1 }] : []; };
