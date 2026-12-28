import "server-only";
import { Rng, arenaSeed, asFact, factsIn, generate, type Difficulty, type Fact, type GeneratorKey, type Topic } from "@p2/pedagogy";
import type { ChapterInfo, Question } from "./basket";

/**
 * Les affirmations d'une partie, tirées des exercices publiés de la classe. Les matières tournent, et un
 * exercice ne sert deux fois que si le programme choisi en a trop peu.
 */
type Row = Omit<Question, "seed">;
const TRIES = 900;

export function drawFacts(pool: { rows: readonly Row[]; chapters: readonly ChapterInfo[] }, topics: readonly Topic[], difficulty: Difficulty, n: number, seed: number): Fact[] {
  const r = new Rng(arenaSeed(seed, "affirmations")), title = new Map(pool.chapters.map((c) => [c.id, c.title])), out: Fact[] = [], seen = new Set<string>();
  // exercices dont on ne tire rien (dessin nécessaire, texte trop long) : retenus pour ce tirage seulement, sinon la même graine ne redonnerait pas les mêmes cartes
  const mute = new Set<GeneratorKey>();
  const wanted = (x: Row) => topics.some((t) => (t.id.startsWith("c:") ? t.id.slice(2) === x.chapterId : t.subject === x.subject));
  const chosen = pool.rows.filter((x) => wanted(x)), piles = r.shuffle([...new Set(chosen.map((x) => x.subject))].sort()).map((s) => r.shuffle(chosen.filter((x) => x.subject === s)).sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty)));
  for (let k = 0, tries = 0; out.length < n && tries < TRIES && piles.some((p) => p.length); k++) {
    const pile = piles[k % piles.length]!, x = pile[Math.floor(k / piles.length) % Math.max(1, pile.length)];
    if (!x) continue;
    if (mute.has(x.generator)) { pile.splice(pile.indexOf(x), 1); continue; }
    tries++;
    const rows = factsIn(generate(x.generator, arenaSeed(seed, "fait", k), x.difficulty));
    if (!rows.length) { mute.add(x.generator); pile.splice(pile.indexOf(x), 1); continue; }
    const fresh = r.shuffle(rows).find((f) => !seen.has(`${f.ask}|${f.left}`));
    if (!fresh) { if (Math.floor(k / piles.length) >= pile.length * 4) pile.splice(pile.indexOf(x), 1); continue; }
    seen.add(`${fresh.ask}|${fresh.left}`); out.push(asFact(fresh, x.subject, title.get(x.chapterId) ?? ""));
  }
  return out;
}
