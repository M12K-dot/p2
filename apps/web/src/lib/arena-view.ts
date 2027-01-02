import type { Arena, ArenaChapter, GameCard } from "@/server/games/catalog";
import { GAME_TYPES, REVISION_TYPES, isRevisionType, typeOfScene, type GameType, type RevisionType } from "./game-places";

/**
 * Le rangement de l'arène : une matière, puis une leçon, puis un type
 * d'exercice. Rien n'est lu en base ici : on range ce que le catalogue donne.
 */

/** Leçon qui couvre à elle seule tout un jeu de révision ; la plus étroite gagne. `null` : le jeu mêle plusieurs leçons. */
export function homeOf(skills: ReadonlySet<string>, lessons: readonly { slug: string; skills: ReadonlySet<string> }[]): string | null {
  if (!skills.size) return null;
  let best: { slug: string; size: number } | null = null;
  for (const l of lessons) if ([...skills].every((s) => l.skills.has(s)) && (!best || l.skills.size < best.size)) best = { slug: l.slug, size: l.skills.size };
  return best?.slug ?? null;
}

export type LessonGames = Pick<ArenaChapter, "id" | "slug" | "title" | "summary" | "lessons" | "lessonsDone" | "parts"> & { games: GameCard[]; stars: number; maxStars: number; inProgress: boolean };
export type SubjectGames = {
  code: string; name: string; nameEn: string | null;
  lessons: LessonGames[];
  /** Cartes, étapes et calcul malin de la matière ; `lesson` : la leçon travaillée, ou null si le jeu en mêle plusieurs. */
  revision: { type: RevisionType; games: { game: GameCard; lesson: string | null }[]; stars: number; maxStars: number }[];
  bosses: { game: GameCard; chapter: string }[];
  total: number; stars: number; maxStars: number; inProgress: boolean;
};

export const tally = (games: readonly GameCard[]) => ({ stars: games.reduce((n, g) => n + g.stars, 0), maxStars: games.reduce((n, g) => n + g.maxStars, 0) });

/** Un jeu de révision a toujours une page, même si son décor est nouveau. */
export const revisionTypeOf = (scene: string): RevisionType => { const t = typeOfScene(scene); return isRevisionType(t) ? t : "calcul"; };

/** Au primaire, les matières vont dans l'ordre de l'école ; celles des autres classes gardent leur ordre. */
const ECOLE = ["MATH", "LANGUE_FRANCAISE", "ENGLISH_LANGUAGE", "SCIENCES", "SVTEEHB", "BIOLOGY", "ANGLAIS", "FRENCH", "LITTERATURE", "LITERATURE_ENGLISH", "PHILOSOPHY", "HISTORY", "GEOGRAPHY", "ECM", "CITIZENSHIP", "ECONOMICS", "COMMERCE", "ACCOUNTING", "COMPUTER_SCIENCE", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES"];
const rang = (code: string) => Math.max(0, ECOLE.indexOf(code));

export function subjectsOf(a: Pick<Arena, "chapters" | "bosses">): SubjectGames[] {
  const groups = new Map<string, { subject: ArenaChapter["subject"]; chapters: ArenaChapter[]; bosses: ArenaChapter[] }>();
  const of = (c: ArenaChapter) => { const g = groups.get(c.subject.code) ?? { subject: c.subject, chapters: [], bosses: [] }; groups.set(c.subject.code, g); return g; };
  for (const c of a.chapters) of(c).chapters.push(c);
  for (const c of a.bosses) of(c).bosses.push(c);
  return [...groups.values()].sort((x, y) => rang(x.subject.code) - rang(y.subject.code)).map(({ subject, chapters, bosses }) => {
    const extras = chapters.filter((c) => c.kind !== "lesson").flatMap((c) => c.games);
    const lessons = chapters.filter((c) => c.kind === "lesson").map((c): LessonGames => {
      const games = [...c.games, ...extras.filter((g) => g.home === c.slug)];
      return { id: c.id, slug: c.slug, title: c.title, summary: c.summary, lessons: c.lessons, lessonsDone: c.lessonsDone, parts: c.parts, games, ...tally(games), inProgress: games.some((g) => g.inProgress) };
    });
    const titles = new Map(lessons.map((l) => [l.slug, l.title]));
    const revision = REVISION_TYPES.flatMap((type) => {
      const games = extras.filter((g) => revisionTypeOf(g.scene) === type).map((game) => ({ game, lesson: (game.home && titles.get(game.home)) || null }));
      return games.length ? [{ type, games, ...tally(games.map((x) => x.game)) }] : [];
    });
    const all = [...chapters, ...bosses].flatMap((c) => c.games);
    return { code: subject.code, name: subject.name, nameEn: subject.nameEn, lessons, revision, bosses: bosses.flatMap((c) => c.games.map((game) => ({ game, chapter: c.slug }))), total: all.length, ...tally(all), inProgress: all.some((g) => g.inProgress) };
  });
}

/** Les jeux d'une leçon par type, dans un ordre fixe, sans type vide ; un boss de chapitre reste à part, à la fin. */
export function byType(games: readonly GameCard[]): { type: GameType | "boss"; games: GameCard[] }[] {
  const rest = games.filter((g) => !g.boss), boss = games.filter((g) => g.boss);
  const out: { type: GameType | "boss"; games: GameCard[] }[] = GAME_TYPES.map((type) => ({ type, games: rest.filter((g) => typeOfScene(g.scene) === type) }));
  return [...out, { type: "boss" as const, games: boss }].filter((s) => s.games.length);
}

export type PartGames = { slug: string; title: string; games: { game: GameCard; /** Nom court : le titre de la fiche est déjà au-dessus. */ name: string }[]; stars: number; maxStars: number; open: boolean };
/** « …-001 », « …-001-cas », « …-001-cas-2 », « …-001-controle » : le code d'un jeu de sciences finit par le numéro de sa fiche. */
const SUFFIX = /-(?:cas(?:-\d)?|controle)$/;
/** « Titre (en situation 2) » → « En situation 2 ». */
const shortName = (name: string) => { const x = / \(([^()]+)\)$/.exec(name)?.[1]; return x ? x[0]!.toUpperCase() + x.slice(1) : name; };

/**
 * Un chapitre de sciences a jusqu'à huit fiches de quatre ou cinq jeux : on les range fiche par fiche, dans l'ordre du
 * programme. Une seule est ouverte : celle d'une partie en cours, sinon la première où un jeu n'est pas encore gagné.
 * `null` : le chapitre n'a pas de jeux par fiche (maths), sa page reste rangée par type. `rest` : quêtes, cartes, boss.
 */
export function byPart(l: Pick<LessonGames, "games" | "parts">): { parts: PartGames[]; rest: GameCard[] } | null {
  if (!l.games.some((g) => SUFFIX.test(g.code))) return null;
  const refs = l.parts.map((p) => p.slug.replace(/^lecon-/, "")), of = new Map<string, GameCard[]>(), rest: GameCard[] = [];
  for (const g of l.games) {
    const root = g.code.replace(SUFFIX, "");
    // le numéro le plus long gagne : « 012-b » avant « b »
    const ref = g.boss || typeOfScene(g.scene) === "quetes" || g.home ? undefined : refs.filter((r) => root.endsWith(`-${r}`)).sort((a, b) => b.length - a.length)[0];
    if (ref) of.set(ref, [...(of.get(ref) ?? []), g]); else rest.push(g);
  }
  const parts = l.parts.flatMap((p, i): PartGames[] => {
    const games = of.get(refs[i]!);
    return games ? [{ ...p, games: games.map((game) => ({ game, name: SUFFIX.test(game.code) ? shortName(game.name) : game.name })), ...tally(games), open: false }] : [];
  });
  if (!parts.length) return null;
  const first = parts.find((p) => p.games.some((x) => x.game.inProgress)) ?? parts.find((p) => p.games.some((x) => !x.game.stars)) ?? parts.find((p) => p.stars < p.maxStars) ?? parts[0]!;
  first.open = true;
  return { parts, rest };
}

/** Une leçon, celle d'avant et celle d'après dans la même matière. */
export function lessonIn(subjects: readonly SubjectGames[], slug: string) {
  for (const subject of subjects) {
    const i = subject.lessons.findIndex((l) => l.slug === slug);
    if (i >= 0) return { subject, lesson: subject.lessons[i]!, index: i, before: subject.lessons[i - 1] ?? null, after: subject.lessons[i + 1] ?? null };
  }
  return null;
}
