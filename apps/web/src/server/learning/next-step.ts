import type { Difficulty } from "@p2/pedagogy";
import type { Arena, GameCard } from "../games/catalog";

/** La prochaine chose à faire, une seule : reprendre, réviser, puis avancer dans le programme. */
export type NextStep =
  | { kind: "resume"; game: GameCard; chapter: string }
  | { kind: "review"; due: number }
  | { kind: "play" | "boss"; game: GameCard; chapter: string; level: Difficulty };

export function nextStep(a: Pick<Arena, "chapters" | "bosses">, due: number): NextStep | null {
  const regular = a.chapters.flatMap((c) => c.games.map((game) => ({ game, chapter: c.slug, lesson: c.kind === "lesson" })));
  const boss = a.bosses.flatMap((c) => c.games.map((game) => ({ game, chapter: c.slug })));
  const live = [...regular, ...boss].find((x) => x.game.inProgress);
  if (live) return { kind: "resume", game: live.game, chapter: live.chapter };
  if (due >= 3) return { kind: "review", due };
  const open = regular.filter((x) => x.game.unlocked);
  const fresh = open.find((x) => x.lesson && x.game.stars === 0);
  const ready = boss.find((x) => x.game.unlocked && x.game.wins === 0);
  if (ready) return { kind: "boss", ...ready, level: ready.game.suggested };
  // ensuite : le premier jeu du programme jamais gagné, puis celui à qui il manque le plus d'étoiles
  const pick = fresh ?? open.filter((x) => x.game.stars < x.game.maxStars).sort((x, y) => x.game.stars - y.game.stars)[0];
  if (pick) return { kind: "play", game: pick.game, chapter: pick.chapter, level: Math.min(pick.game.openLevel, pick.game.stars + 1) as Difficulty };
  return due ? { kind: "review", due } : null;
}
