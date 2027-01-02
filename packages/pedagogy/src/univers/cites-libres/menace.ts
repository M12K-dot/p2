/**
 * La Grande menace (ensemble). Le Grondeur, une montagne de nuages, passe d'île en île. Son chemin est affiché
 * trois manches à l'avance et ne dépend jamais des réponses. On dresse des paravents sur l'île visée, on
 * rallume une île noyée de brume, ou on le harponne : le harpon porte plus fort depuis des îles allumées autour de lui.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { voisines } from "./carte";
import { carnet, cent, charge, finCommune, mains, mieux, mot, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const MenaceRules = z.object({
  rounds: z.int().min(5).max(16).default(9), shortRounds: z.int().min(4).max(10).default(6), life: z.number().min(0.2).max(2).default(0.43), shield: z.number().min(0.1).max(1.5).default(0.25), lit: z.number().min(0).max(1).default(0.2), lost: z.int().min(3).max(12).default(7), ahead: z.int().min(1).max(4).default(3), rage: z.number().min(0).max(1).default(0.45), /** Part de colère qu'une manche peut lui ôter, au plus : même à trente, il ne part pas d'un coup. */ most: z.number().min(0.1).max(1).default(0.4),
});
type R = z.infer<typeof MenaceRules>;
export const LARGE = 4, HAUT = 3, PLACES = LARGE * HAUT;
export type MenaceState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; vie: number; max: number; brume: boolean[]; paravent: number[]; relance: number[]; /** Par manche : l'île visée, puis celle qu'il vise aussi quand il gronde. */ chemin: [number, number][]; gronde: boolean; sujets: Topic[] };
export type MenaceChoice = { act: "paravent"; at: number } | { act: "rallumer"; at: number } | { act: "harpon" };
export type MenaceView = { round: number; rounds: number; vie: number; max: number; brume: boolean[]; paravent: number[]; relance: number[]; besoin: number; lost: number; /** Île visée maintenant et aux manches suivantes. */ chemin: [number, number][]; gronde: boolean; allumees: number; lit: number; sujets: Sujet[]; mine: number | null };
/** Îles noyées qui font perdre la carte : deux de plus quand il vise deux îles dès le départ. */
const limite = (s: MenaceState) => Math.min(PLACES, s.r.lost + (s.variant === "deux-yeux" ? 2 : 0));
const near = voisines(LARGE, HAUT), besoin = (s: MenaceState) => charge(s.mains, s.r.shield, 0.5), vise = (s: MenaceState) => { const [a, b] = s.chemin[s.round - 1]!; return s.gronde ? [a, b] : [a]; };
const allumees = (s: MenaceState) => near[s.chemin[s.round - 1]![0]]!.filter((j) => !s.brume[j]).length;
const sujet = (s: MenaceState, c: MenaceChoice) => s.sujets[((c.act === "harpon" ? 12 : c.at) + s.round) % s.sujets.length]!;
export const menace: Engine<MenaceState, MenaceChoice, MenaceView, R> = {
  rules: MenaceRules, variants: ["orage", "deux-yeux"], seats: { min: 1, max: 60, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, m = mains(o), chemin: [number, number][] = []; let at = r.int(0, PLACES - 1);
    for (let i = 0; i < rounds + o.rules.ahead; i++) { const next = r.pick(near[at]!.filter((x) => x !== chemin[i - 2]?.[0])); chemin.push([at, r.pick(Array.from({ length: PLACES }, (_, x) => x).filter((x) => x !== at && !near[at]!.includes(x)))]); at = next; }
    const max = charge(m, o.rules.life * rounds, 2); return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, mains: m, c: carnet(o.seats.length), vie: max, max, brume: Array.from({ length: PLACES }, () => false), paravent: Array.from({ length: PLACES }, () => 0), relance: Array.from({ length: PLACES }, () => 0), chemin, gronde: o.variant === "deux-yeux", sujets: drawTopics(o.topics, 14, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) { const act = mot(raw, "act", ["paravent", "rallumer", "harpon"] as const); if (act === "harpon") return { act }; const at = nombre(raw, "at", PLACES); if (act === "paravent" && s.brume[at]) throw new RuleError("ile-noyee"); if (act === "rallumer" && !s.brume[at]) throw new RuleError("ile-deja-claire"); return { act, at }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c).id, difficulty: s.base }),
  bot(s, _i, r) {
    const t = vise(s).filter((x) => !s.brume[x] && s.paravent[x]! < besoin(s)), dark = s.brume.flatMap((b, x) => (b ? [x] : [])), x = r.next();
    if (t.length && x < (s.brume.filter(Boolean).length >= limite(s) - 2 ? 0.7 : 0.46)) return { act: "paravent", at: r.pick(t) }; if (dark.length && x > 0.88) return { act: "rallumer", at: mieux(dark, (d) => s.relance[d]!, r) }; return { act: "harpon" };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], need = besoin(s); noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m)), lights = allumees(s); let dmg = 0;
    for (const m of ok) { const c = m.choice!; if (c.act === "harpon") { const n = val(m) * (1 + s.r.lit * lights); dmg += n; ev.push({ k: "harpon", s: m.seat, n: cent(n) }); } else if (c.act === "paravent") { s.paravent[c.at] = cent(Math.min(need, s.paravent[c.at]! + val(m))); ev.push({ k: "paravent", s: m.seat, t: c.at }); } else { s.relance[c.at] = cent(s.relance[c.at]! + val(m)); ev.push({ k: "etincelle", s: m.seat, t: c.at }); } }
    s.brume.forEach((b, x) => { if (b && s.relance[x]! >= need) { s.brume[x] = false; s.relance[x] = 0; ev.push({ k: "rallumee", t: x }); } });
    if (dmg) { dmg = Math.min(dmg, s.max * s.r.most); s.vie = cent(Math.max(0, s.vie - dmg)); ev.push({ k: "blesse", n: cent(dmg) }); }
    if (s.vie <= 0) return { state: s, events: [...ev, { k: "chasse" }], outcome: finCommune(s.c, true, "menace-chassee", () => s.brume.filter(Boolean).length <= 2) };
    for (const t of vise(s)) { if (s.brume[t]) continue; if (s.paravent[t]! >= need) ev.push({ k: "tenu", t }); else { s.brume[t] = true; s.relance[t] = 0; ev.push({ k: "noyee", t }); } s.paravent[t] = 0; }
    if (!s.gronde && s.vie <= s.max * s.r.rage) { s.gronde = true; ev.push({ k: "gronde" }); }
    if (s.brume.filter(Boolean).length >= limite(s)) return { state: s, events: ev, outcome: finCommune(s.c, false, "carte-noyee", () => false) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "menace-reste", () => false) };
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, vie: s.vie, max: s.max, brume: [...s.brume], paravent: [...s.paravent], relance: [...s.relance], besoin: besoin(s), lost: limite(s), chemin: s.chemin.slice(s.round - 1, s.round - 1 + s.r.ahead).map((x): [number, number] => [...x]), gronde: s.gronde, allumees: allumees(s), lit: s.r.lit, sujets: sujets(Array.from({ length: PLACES + 1 }, (_, k) => sujet(s, k === PLACES ? { act: "harpon" } : { act: "paravent", at: k }))), mine: seat }),
};
export const apportMenace = (s: MenaceState, i: number): Apport[] => [{ k: "harpon", i: 0, n: s.c.justes[i]! + Number(sum(s.c.justes) > 0 && s.vie <= 0) }];
