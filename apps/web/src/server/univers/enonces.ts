import "server-only";
import { Rng, arenaSeed, generate, localeOfGenerator, six, type Difficulty, type Enonce, type GeneratorKey, type Topic } from "@p2/pedagogy";
import type { Pool } from "./basket";

/**
 * Les énoncés à réponses proposées d'une partie, tirés des exercices publiés de la classe. Les matières tournent,
 * et le même énoncé ne sert jamais deux fois. La même graine redonne les mêmes cartes.
 */
const ESSAIS = 1200;
/** En dessous, une paire relirait deux fois la même carte : mieux vaut le dire avant d'ouvrir. */
export const assez = (n: number) => Math.min(n, 16);

export function tireEnonces(pool: Pool, topics: readonly Topic[], difficulty: Difficulty, n: number, seed: number): Enonce[] {
  const r = new Rng(arenaSeed(seed, "enonces")), out: Enonce[] = [], vus = new Set<string>(), muets = new Set<GeneratorKey>();
  const sujet = (x: Pool["rows"][number]) => topics.find((t) => (t.id.startsWith("c:") ? t.id.slice(2) === x.chapterId : t.subject === x.subject));
  const choisis = pool.rows.filter(sujet), piles = r.shuffle([...new Set(choisis.map((x) => x.subject))].sort()).map((s) => r.shuffle(choisis.filter((x) => x.subject === s)).sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty)));
  for (let k = 0, essais = 0; out.length < n && essais < ESSAIS && piles.some((p) => p.length); k++) {
    const pile = piles[k % piles.length]!, tour = Math.floor(k / piles.length), x = pile[tour % Math.max(1, pile.length)];
    if (!x) continue;
    const ote = () => pile.splice(pile.indexOf(x), 1); if (muets.has(x.generator)) { ote(); continue; }
    essais++;
    const l = six.enoncesDe(generate(x.generator, arenaSeed(seed, "carte", k), x.difficulty), sujet(x)!.id, x.subject, r, localeOfGenerator(x.generator) === "en");
    if (!l.length) { muets.add(x.generator); ote(); continue; }
    const neuf = r.shuffle(l).find((c) => !vus.has(c.texte)); if (!neuf) { if (tour >= pile.length * 4) ote(); continue; }
    vus.add(neuf.texte); out.push(neuf);
  }
  // les matières tournaient dans l'ordre des places : on rebat, pour que chacun en voie plusieurs
  return r.shuffle(out);
}
