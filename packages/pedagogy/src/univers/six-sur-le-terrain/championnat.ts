/**
 * Le Championnat national. La ville d'abord, puis la région, puis le pays.
 *
 * On joue à trois sous le maillot d'une ville, tirée au sort : jamais l'adresse ni l'école de personne. Huit équipes,
 * trois étapes ; qui gagne monte avec les gagnants, qui perd joue pour son rang, et personne ne s'arrête. À chaque
 * échange, le mur d'en face garde plus ou moins ses trois zones : trois, deux ou un point à prendre. À deux sur la
 * même zone et justes tous les deux, le mur est débordé : trois points chacun. Et chacun n'a que trois élans pour
 * tout le championnat : un élan double la balle, sur une question plus dure. Une balle ratée rend l'élan.
 *
 * Les équipes sans élève sont tenues par des guerriers, qui jouent ici même, avec les mêmes règles.
 */
import { RuleError, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilanCamps, cran, entier, jeu, justesse, oui, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";

const Rules = z.object({ coups: z.int().min(2).max(6).default(4), shortCoups: z.int().min(2).max(5).default(3), elans: z.int().min(0).max(8).default(3), ville: z.number().min(0.2).max(0.95).default(0.5), region: z.number().min(0.2).max(0.95).default(0.58), pays: z.number().min(0.2).max(0.95).default(0.66), podium: z.int().min(1).max(4).default(3) });
type R = z.infer<typeof Rules>;
const N = 8, TRIO = 3;
type Equipe = { ville: number; victoires: number; points: number; total: number; elans: number };
type S = Socle & { r: R; pool: Topic[]; zones: Topic[]; equipes: Equipe[]; duels: [number, number][]; murs: number[][]; etape: number; coup: number; elans: number[]; resultats: { a: number; b: number; score: Score }[][]; rangs: number[] | null; grands: number[] };
export type ChampionnatChoice = { zone: number; elan: boolean };
export type ChampionnatView = { round: number; rounds: number; etape: number; coup: number; coups: number; mienne: number | null; contre: number | null; points: Score; equipes: { ville: number; victoires: number; points: number }[]; duels: [number, number][]; resultats: { a: number; b: number; score: Score }[][]; zones: (Sujet & { mur: number; vaut: number })[]; elans: number; trio: number[]; rang: number | null; podium: number };
/** Autant de villes que l'interface en nomme. */
export const NOMS_VILLES = 16;
const trio = (i: number) => Math.floor(i / TRIO), sieges = (s: Pick<S, "equipe">, k: number) => suite(TRIO).map((j) => k * TRIO + j).filter((i) => i < s.equipe.length);
const adverse = (s: S, k: number) => { const d = s.duels.find((x) => x.includes(k))!; return d[0] === k ? d[1] : d[0]; };
const force = (s: S) => [s.r.ville, s.r.region, s.r.pays][s.etape]!;
const murs = (r: Rng) => suite(N).map(() => r.shuffle([0, 1, 2]));
/** Les affiches d'une étape : on rencontre qui a le même parcours que soi. */
function affiche(s: Pick<S, "equipes">, r: Rng): [number, number][] { const l = r.shuffle(suite(N)).sort((a, b) => s.equipes[b]!.victoires - s.equipes[a]!.victoires); return suite(N / 2).map((k) => [l[2 * k]!, l[2 * k + 1]!]); }
/** Ce que marque un trio : zones débordées à deux, élans qui doublent. */
function marque(l: { zone: number; elan: boolean }[], mur: readonly number[]): number[] { return l.map((c) => (l.filter((x) => x.zone === c.zone).length >= 2 ? 3 : 3 - mur[c.zone]!) * (c.elan ? 2 : 1)); }

export const championnat = jeu<S, ChampionnatChoice, ChampionnatView, R>({
  rules: Rules, variants: ["classique", "sans-elan"], seats: { min: 1, max: 24, fill: 3 }, by: 3, room: (n) => Math.ceil(n / 3) * 3,
  camp: (_s, i) => trio(i), shares: (_s, a, b) => trio(a) === trio(b),
  setup(o, r, b) {
    const pool = tire(o.topics, Math.max(3, o.topics.length), r), coups = o.short ? o.rules.shortCoups : o.rules.coups, villes = r.shuffle(suite(NOMS_VILLES)), equipes = suite(N).map((k) => ({ ville: villes[k]!, victoires: 0, points: 0, total: 0, elans: o.variant === "sans-elan" ? 0 : o.rules.elans }));
    return { ...b, r: o.rules, rounds: 3 * coups, pool, zones: pool.slice(0, 3), equipes, duels: affiche({ equipes }, r), murs: murs(r), etape: 0, coup: 1, elans: o.seats.map(() => (o.variant === "sans-elan" ? 0 : o.rules.elans)), resultats: [], rangs: null, grands: o.seats.map(() => 0) };
  },
  check(s, i, raw) { const c = { zone: entier(raw, "zone", 0, 2), elan: oui(raw, "elan") }; if (c.elan && s.elans[i]! <= 0) throw new RuleError("plus-d-elan"); return c; },
  demand: (s, _i, c) => ({ topic: s.zones[c.zone]!.id, difficulty: cran(s.base, c.elan ? 1 : 0) }),
  bot(s, i, r) { const mur = s.murs[adverse(s, trio(i))]!, x = r.next(), reste = s.rounds - s.round + 1; return { zone: x < 0.7 ? mur.indexOf(0) : x < 0.9 ? mur.indexOf(1) : mur.indexOf(2), elan: s.elans[i]! > 0 && r.next() < s.elans[i]! / reste }; },
  joue(s, coups, r, ev) {
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s });
    for (const k of suite(N)) {
      const e = s.equipes[k]!, mur = s.murs[adverse(s, k)]!, l = sieges(s, k);
      if (l.length) {
        const bons = coups.filter((c) => c.ok && trio(c.s) === k), n = marque(bons.map((c) => c.c), mur);
        bons.forEach((c, j) => { const v = n[j]!; e.points += v; e.total += v; s.apport[c.s]! += part(v, c); if (c.c.elan) s.elans[c.s]!--; if (v >= 6) s.grands[c.s]!++; ev.push({ k: c.c.elan ? "elan" : bons.filter((x) => x.c.zone === c.c.zone).length >= 2 ? "deborde" : "marque", s: c.s, t: c.c.zone, n: v }); });
      } else {
        // trois guerriers : si le capitaine rate, les deux autres attendent
        const reste = s.rounds - s.round + 1, tirs = suite(TRIO).map(() => { const x = r.next(), elan = e.elans > 0 && r.next() < (e.elans * 0.9) / reste; return { ok: r.next() < force(s) - (elan ? 0.05 : 0), zone: x < 0.7 ? mur.indexOf(0) : x < 0.9 ? mur.indexOf(1) : mur.indexOf(2), elan }; }), bons = tirs[0]!.ok ? tirs.filter((x) => x.ok) : [], n = marque(bons, mur).reduce((a, x) => a + x, 0);
        if (bons.some((x) => x.elan)) e.elans--; e.points += n; e.total += n;
      }
    }
    for (const k of suite(N)) if (sieges(s, k).length && !sieges(s, adverse(s, k)).length) { const a = adverse(s, k); ev.push({ k: "en-face", t: s.equipes[a]!.ville, n: s.equipes[a]!.points, to: sieges(s, k) }); }
    if (s.coup < s.rounds / 3) return;
    // fin d'étape : chaque affiche a son vainqueur ; à égalité, l'équipe la plus juste, puis celle qui a le plus marqué
    const q = (k: number) => { const e = s.equipes[k]!; return [e.points, sieges(s, k).length ? justesse(s, sieges(s, k)) : force(s), e.total, -e.ville]; };
    s.resultats.push(s.duels.map(([a, b]) => ({ a, b, score: [s.equipes[a]!.points, s.equipes[b]!.points] })));
    for (const [a, b] of s.duels) { const x = q(a), y = q(b), j = x.findIndex((v, n) => v !== y[n]), g = j < 0 || x[j]! > y[j]! ? a : b; s.equipes[g]!.victoires += 4 >> s.etape; for (const k of [a, b]) if (sieges(s, k).length) ev.push({ k: k === g ? "etape-gagnee" : "etape-perdue", t: s.etape, n: s.equipes[k]!.points, o: s.equipes[k === a ? b : a]!.points, to: sieges(s, k) }); }
    if (s.etape === 2) s.rangs = s.equipes.map((e) => 1 + s.equipes.filter((x) => x.victoires > e.victoires).length);
  },
  suite(s, r) { s.murs = murs(r); if (s.coup < s.rounds / 3) { s.coup++; return; } s.coup = 1; s.etape++; for (const e of s.equipes) e.points = 0; s.duels = affiche(s, r); s.zones = tire(s.pool, 3, r); },
  bilan(s) { const n = Math.ceil(s.equipe.length / TRIO), rang = (k: number) => s.rangs![k]!, top = Math.min(...suite(n).map(rang)); return bilanCamps(s, { reason: top === 1 ? "champions" : top <= s.r.podium ? "podium" : "hors-podium", camps: suite(n).map((k) => sieges(s, k)), scores: suite(n).map((k) => [-rang(k)]), won: (_r, k) => rang(k) <= s.r.podium, exploit: (i) => rang(trio(i)) === 1 }); },
  trophy: (s) => (s.rangs?.[0] === 1 ? "championnat-pays" : "championnat-podium"),
  view(s, i) {
    const k = i === null ? null : trio(i), a = k === null ? null : adverse(s, k), mur = a === null ? [0, 0, 0] : s.murs[a]!;
    return { round: s.round, rounds: s.rounds, etape: s.etape, coup: s.coup, coups: s.rounds / 3, mienne: k, contre: a, points: k === null ? [0, 0] : [s.equipes[k]!.points, s.equipes[a!]!.points], equipes: s.equipes.map(({ ville, victoires, points }) => ({ ville, victoires, points })), duels: s.duels.map((d) => [...d]), resultats: s.resultats, zones: s.zones.map((t, c) => ({ ...sujet(t), mur: mur[c]!, vaut: 3 - mur[c]! })), elans: i === null ? 0 : s.elans[i]!, trio: k === null ? [] : sieges(s, k), rang: k === null ? null : s.rangs?.[k] ?? null, podium: s.r.podium };
  },
});
