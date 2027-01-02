/**
 * Le monde des Cités Libres sur plusieurs semaines, avec de vraies parties jouées par les moteurs.
 *   npx tsx tests/cites-monde-sim.ts [semaines] [mondes]
 */
import { pathToFileURL } from "node:url";
import { Rng } from "../src/rng";
import { CITES_LIBRES, apportsDe } from "../src/univers/cites-libres";
import { MondeRules, SUJETS, deposerPartie, naitre, options, regardDe, tourner, troquer, verser, type Monde, type Urne } from "../src/univers/cites-libres/monde";
import { game } from "./cites-equilibre";

export type Vie = { monde: Monde; /** Îles de chaque cité, à la fin de chaque semaine. */ iles: number[][]; faits: Record<string, number>; perte: number };
/** `eleves[g]` : nombre d'élèves de la cité g ; `venir(g, semaine)` : part de ceux qui viennent. */
export function vivre(o: { seed: number; semaines: number; eleves: number[]; venir?: (g: number, s: number) => number; rules?: object; verifier?: (m: Monde) => void }): Vie {
  const r = MondeRules.parse(o.rules ?? {}), d = new Rng(o.seed * 101 + 7), m = naitre(o.seed, 100, r), iles: number[][] = [], faits: Record<string, number> = {}, modes = Object.keys(CITES_LIBRES); let perte = 0;
  const stock = o.eleves.map((n) => Array.from({ length: n }, () => [3, 3, 3, 3])), count = () => m.guildes.map((_, g) => m.iles.filter((x) => x.a === g).length);
  for (let s = 0; s < o.semaines; s++) {
    const urnes: Urne[] = [], actifs = o.eleves.map(() => 0), was = count();
    o.eleves.forEach((n, g) => { for (let i = 0; i < n; i++) { if (d.next() >= (o.venir?.(g, s) ?? 0.8)) continue; actifs[g]!++;
      for (let k = d.int(1, 4); k > 0; k--) { const mode = d.next() < 0.35 ? (m.menace ? "la-grande-menace" : "les-missions-collectives") : d.pick(modes), x = game(CITES_LIBRES[mode]!, { seed: d.int(1, 1e6), pupils: [0.45 + d.next() * 0.45], short: true, keep: false, monde: regardDe(m, Array.from({ length: 40 }, (_, j) => (j ? null : { cite: g, metier: 0 })) as never, r) }); const all = apportsDe(mode, x.states.at(-1), 0); for (const a of all) if (a.k === "biens") stock[g]![i]![a.i]! += a.n; deposerPartie(m, g, all, r); }
      for (const sujet of SUJETS) { const ok = options(m, g, sujet, r); if (ok.length && d.next() < 0.7) { const choix = d.pick(ok), u = urnes.find((x) => x.g === g && x.sujet === sujet && x.choix === choix); if (u) u.n++; else urnes.push({ g, sujet, choix, n: 1 }); } }
      const mine = stock[g]![i]!, b = mine.indexOf(Math.max(...mine)); if (mine[b]! >= 2) { try { stock[g]![i] = troquer(m, mine, b, (b + 1) % 4); } catch { /* halle vide */ } const now = stock[g]![i]!, c = now.indexOf(Math.max(...now)); if (now[c]! >= 4) stock[g]![i] = verser(m, g, now, c, 3, d.int(0, 7)); }
    } });
    tourner(m, urnes, actifs, r); o.verifier?.(m); const now = count(); iles.push(now); now.forEach((x, g) => { perte = Math.max(perte, was[g]! - x); }); for (const f of m.journal.filter((x) => x.s === m.semaine - 1)) faits[f.k] = (faits[f.k] ?? 0) + 1;
  }
  return { monde: m, iles, faits, perte };
}
if (import.meta.url === pathToFileURL(process.argv[1]!).href) {
  const S = Number(process.argv[2] ?? 12), N = Number(process.argv[3] ?? 6), cas: [string, number[], ((g: number, s: number) => number)?][] = [["un seul élève", [1, 0, 0, 0, 0, 0]], ["deux cités de 2", [2, 2, 0, 0, 0, 0]], ["classe de 25", [5, 5, 4, 4, 4, 3]], ["guilde de 12 et petites", [12, 3, 3, 2, 0, 0]], ["absence de g0 dès s4", [4, 4, 4, 0, 0, 0], (g, s) => (g === 0 && s >= 4 ? 0 : 0.8)]];
  for (const [nom, eleves, venir] of cas) { const all = Array.from({ length: N }, (_, i) => vivre({ seed: i + 1, semaines: S, eleves, ...(venir ? { venir } : {}) })), f: Record<string, number> = {}; for (const v of all) for (const [k, n] of Object.entries(v.faits)) f[k] = (f[k] ?? 0) + n / N;
    console.log(`\n${nom} — îles de fin :`, all.map((v) => v.iles.at(-1)!.join(" ")).join(" | "), "— perte max/semaine", Math.max(...all.map((v) => v.perte))); console.log("  îles de g0 au fil :", all[0]!.iles.map((x) => x[0]).join(" "), " jauges g0", all[0]!.monde.guildes[0]!.jauges.join(" "), "bât", all[0]!.monde.guildes[0]!.bat.join(" ")); console.log("  faits/monde :", Object.entries(f).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(", ")); }
}
