import { bilan, defiToucher, entier, hasard, jeu, manches, piocher, reg, z, type Socle } from "./commun";
import { Rng } from "../../rng";
import type { Defi } from "./defis";
import { clePose, type Pose } from "./paquet";

const Rules = z.object({ ...manches(9, 6), goal: reg(2, 10, 5), shortGoal: reg(2, 10, 3), guard: reg(0, 8, 2), tie: reg(0, 3000, 400) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; tables: Pose[][]; pris: number[]; but: number }; type C = { garde: number };
export type DuelView = { pris: number[]; but: number; table: string[]; face: number | null; /** Avance donnée par la bande gardée, en secondes. */ avance: number; calme: boolean };
const face = (i: number) => i ^ 1, N = 9;
const remplit = (s: Socle, r: Rng, garde: Pose[]): Pose[] => { const neuves = piocher(s, r, N, N, { max: 56, sauf: garde }); const out = [...garde]; for (const x of neuves) if (out.length < N) out.push(x); return out; };

/** Le Duel de réflexes : deux joueurs, neuf cartes, une lecture. Le premier qui touche juste prend la carte. */
export const duel = jeu<S, C, DuelView, R>({
  rules: Rules, variants: ["main", "croise"], seats: { min: 1, max: 40, fill: 2 }, room: (n) => n + (n % 2),
  cartes: ({ rules, short }) => ({ paires: N + 4 + 2 * (short ? rules.shortRounds : rules.rounds) }),
  setup(o, r, b) { const s = { ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pris: o.seats.map(() => 0), but: o.short ? o.rules.shortGoal : o.rules.goal }; return { ...s, tables: Array.from({ length: Math.ceil(o.seats.length / 2) }, () => r.shuffle(remplit(s, r, []))) }; },
  active: (s, i) => s.pris[i]! < s.but && (s.pris[face(i)] ?? 0) < s.but,
  check: (_s, _i, raw) => ({ garde: entier(raw, "garde", 0, 2) }),
  defi(s, i): Defi {
    const t = s.tables[i >> 1]!, r = hasard(s, "duel", i >> 1), neuves = t.filter((x) => !s.deja.includes(clePose(x))), x = r.pick(neuves.length ? neuves : t), d = defiToucher(s, r, [x], 1, { melange: false });
    // variante « croisé » : on lit la carte, on touche la lecture
    return s.variant === "croise" ? { ...d, table: t.map((y) => y.lu), lectures: [{ lu: x.carte, ctx: null }], attendu: [t.indexOf(x)] } : { ...d, table: t.map((y) => y.carte), attendu: [t.indexOf(x)] };
  },
  bot: (_s, _i, r) => ({ garde: r.int(0, 2) }),
  joue(s, coups, r, ev) {
    for (let p = 0; p < s.tables.length; p++) {
      const ok = coups.filter((c) => c.s >> 1 === p && c.ok); if (!ok.length) continue;
      const k = ok[0]!.defi!.attendu[0]!, x = s.tables[p]![k]!, temps = (c: (typeof ok)[number]) => c.ms * (c.x < 1 ? 1.5 : 1) - (Math.floor(k / 3) === c.c.garde ? s.rules.guard * 1000 : 0), vite = Math.min(...ok.map(temps));
      // posé : la vitesse ne compte plus, les deux qui ont juste marquent
      for (const c of ok) if (s.calme || temps(c) - vite <= s.rules.tie) { s.pris[c.s]!++; ev.push({ k: "prise", s: c.s, o: face(c.s), n: s.pris[c.s]!, t: k, x: `${x.lu} → ${x.carte}` }); } else ev.push({ k: "trop-tard", s: c.s, o: face(c.s), t: k });
      const garde = s.tables[p]!.filter((_, j) => j !== k), [neuve] = remplit(s, r, garde).slice(garde.length); if (neuve) s.tables[p]![k] = neuve; else if (garde.length >= 4) s.tables[p]!.splice(k, 1);
    }
  },
  finie: (s) => s.tables.every((_, p) => Math.max(s.pris[2 * p]!, s.pris[2 * p + 1]!) >= s.but),
  bilan: (s) => bilan(s, { reason: "duel", scores: s.pris, rangs: s.pris.map((x, i) => (x >= s.pris[face(i)]! ? 1 : 2)), won: (i) => s.pris[i]! >= s.pris[face(i)]!, exploit: (i) => s.pris[i]! - s.pris[face(i)]! >= 3 }),
  view: (s, i) => ({ pris: s.pris, but: s.but, table: s.tables[i === null ? 0 : i >> 1]!.map((x) => (s.variant === "croise" ? x.lu : x.carte)), face: i === null ? null : face(i), avance: s.rules.guard, calme: s.calme }),
});
