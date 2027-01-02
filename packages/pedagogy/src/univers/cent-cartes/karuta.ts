import { RuleError } from "../moteur";
import { bilan, defiToucher, entier, hasard, jeu, manches, piocher, rang, reg, z, type Coup, type Socle } from "./commun";
import type { Defi } from "./defis";
import { clePose, doute, type Pose } from "./paquet";

export const PAR_NATTE = 10;
const Rules = z.object({ ...manches(9, 6), mats: reg(2, 10, 10), shortMats: reg(2, 10, 5), reads: reg(1, 4, 3) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; equipe: number[]; nattes: Pose[][]; /** Par carte : -1 sur la natte, sinon le camp qui l'a prise. */ a: number[][]; prises: number[] }; type C = { natte: number };
export type KarutaView = { equipe: number[]; monCamp: number; total: number; restent: number[]; /** Cartes prises, par natte et par camp. */ camps: [number, number][]; prises: number[]; subjects: string[]; lectures: number };
const reste = (s: S, k: number) => rang(s.nattes[k]!.length).filter((j) => s.a[k]![j] === -1);
const total = (s: S, e: number) => s.a.reduce((n, l) => n + l.filter((x) => x === e).length, 0);

/** Le Grand Karuta : cent cartes sur dix nattes, deux camps. À une même natte, tout le monde entend les mêmes lectures. */
export const karuta = jeu<S, C, KarutaView, R>({
  rules: Rules, variants: ["cent", "dernier-souffle"], seats: { min: 1, max: 40, fill: 6 }, teams: 2, shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  cartes: ({ rules, short }) => ({ paires: Math.round((short ? rules.shortMats : rules.mats) * PAR_NATTE * 1.4) }),
  setup(o, r, b) {
    const s = { ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds }, vues = new Set<string>(), nattes: Pose[][] = [];
    // chaque natte mêle ses matières ; une lecture ne sert qu'une fois dans toute la partie
    for (let k = 0; k < (o.short ? o.rules.shortMats : o.rules.mats); k++) { const l = piocher(s, r, PAR_NATTE, PAR_NATTE, { deja: vues, max: 42 }).filter((x) => !vues.has(clePose(x))); if (l.length < 4) break; l.forEach((x) => vues.add(clePose(x))); nattes.push(r.shuffle(l)); }
    if (!nattes.length) throw new RuleError("sans-sujet");
    return { ...s, equipe: o.seats.map((x) => x.team), nattes, a: nattes.map((l) => l.map(() => -1)), prises: o.seats.map(() => 0) };
  },
  check(s, _i, raw) { const natte = entier(raw, "natte", 0, s.nattes.length - 1); if (!reste(s, natte).length) throw new RuleError("natte-vide"); return { natte }; },
  defi(s, _i, c): Defi {
    const r = hasard(s, "natte", c.natte), ici = s.nattes[c.natte]!, l = reste(s, c.natte), cibles = r.shuffle(l).slice(0, s.rules.reads).map((j) => ici[j]!), table = l.map((j) => ici[j]!);
    // une natte presque vide se complète de cartes d'une autre natte : la dernière carte se mérite aussi
    for (const x of r.shuffle(s.nattes.flatMap((n, k) => (k === c.natte ? [] : n)))) { if (table.length >= 5) break; if (!table.some((y) => doute(x, y))) table.push(x); }
    const pose = l.length < 5 ? r.shuffle(table) : table; return { ...defiToucher(s, r, cibles, cibles.length, { melange: false }), table: pose.map((x) => x.carte), attendu: cibles.map((x) => pose.indexOf(x)) };
  },
  bot: (s, i, r) => { const l = rang(s.nattes.length).filter((k) => reste(s, k).length).sort((a, b) => reste(s, b).length - reste(s, a).length); return { natte: r.next() < 0.7 ? l[(i >> 1) % l.length]! : r.pick(l) }; },
  joue(s, coups, _r, ev) {
    const avant = s.a.map((_, k) => reste(s, k)), pris = new Map<number, number>();
    // un guerrier laisse la dernière lecture aux élèves, et un élève passe toujours avant lui
    const plafond = Math.max(1, s.rules.reads - 1);
    for (const k of new Set(coups.map((c) => c.c.natte))) {
      const ici = coups.filter((c) => c.c.natte === k && c.ok), n = ici[0]?.defi?.attendu.length ?? 0;
      for (let q = 0; q < n; q++) {
        const ont: Coup<C>[] = ici.filter((c) => c.justes[q] && !(s.bots[c.s] && q >= plafond)); if (!ont.length) continue;
        // posé : entre deux réussites, la carte va au camp qui en a le moins ; sinon au plus vif
        const g = [...ont].sort((a, b) => Number(s.bots[a.s]) - Number(s.bots[b.s]) || (s.calme ? total(s, s.equipe[a.s]!) - total(s, s.equipe[b.s]!) : a.ms * (a.x < 1 ? 1.5 : 1) - b.ms * (b.x < 1 ? 1.5 : 1)) || a.s - b.s)[0]!, defi = ici[0]!.defi!, j = s.nattes[k]!.findIndex((x) => x.carte === defi.table[defi.attendu[q]!]);
        s.a[k]![j] = s.equipe[g.s]!; s.prises[g.s]!++; pris.set(g.s, (pris.get(g.s) ?? 0) + 1);
        for (const c of ont) if (c !== g && s.equipe[c.s] !== s.equipe[g.s]) ev.push({ k: "devance", s: c.s, o: g.s, t: k });
      }
    }
    for (const [i, n] of pris) ev.push({ k: "rafle", s: i, n, t: coups.find((c) => c.s === i)!.c.natte });
    s.nattes.forEach((_, k) => { if (avant[k]!.length && !reste(s, k).length) { const [x, y] = [0, 1].map((e) => s.a[k]!.filter((z2) => z2 === e).length); ev.push({ k: "natte-vide", t: k, o: x === y ? 2 : x! > y! ? 0 : 1 }); } });
  },
  finie: (s) => s.a.every((l) => l.every((x) => x !== -1)),
  bilan(s) {
    // « dernier souffle » : une natte gagnée vaut trois cartes de plus
    const bonus = (e: number) => (s.variant === "dernier-souffle" ? 3 * s.a.filter((l) => l.filter((x) => x === e).length > l.filter((x) => x === 1 - e).length).length : 0), t = [0, 1].map((e) => total(s, e) + bonus(e)), g = t[0] === t[1] ? null : t[0]! > t[1]! ? 0 : 1;
    return bilan(s, { reason: g === null ? "egalite" : "karuta", scores: s.prises, won: (i) => g === null || s.equipe[i] === g, exploit: (i) => s.prises[i] === Math.max(...s.prises) });
  },
  view: (s, i) => ({ equipe: s.equipe, monCamp: i === null ? 0 : s.equipe[i]!, total: s.nattes.reduce((n, l) => n + l.length, 0), restent: s.nattes.map((_, k) => reste(s, k).length), camps: s.a.map((l) => [l.filter((x) => x === 0).length, l.filter((x) => x === 1).length] as [number, number]), prises: s.prises, lectures: s.rules.reads, subjects: s.nattes.map((l) => { const m = l.map((x) => s.paquet.refs[s.paquet.feuilles[x.f]!.src]!.subject); return [...new Set(m)].sort((a, b) => m.filter((x) => x === b).length - m.filter((x) => x === a).length)[0]!; }) }),
});
