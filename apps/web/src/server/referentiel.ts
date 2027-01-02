import "server-only";
import { LEVEL_CHAPTERS, OPEN_LEVEL, byProgramme, matieresOf, programmeLabel } from "@/server/classes-ouvertes";
import type { Matiere } from "@/lib/matieres";
import { system } from "@/server/db";

export type LevelOption = { id: string; name: string; subjects: Matiere[]; trackLabel: string; tracks: { id: string; name: string }[] };
export type ProgrammeOption = { id: string; label: string; levels: LevelOption[] };

/** Programmes, classes et séries ouverts (référentiel public, aucune donnée personnelle). */
export async function programmeTree(): Promise<ProgrammeOption[]> {
  const curricula = await system("référentiel des classes (public)").curriculum.findMany({
    where: { status: "PUBLISHED" },
    select: {
      id: true, code: true, name: true,
      levels: {
        where: OPEN_LEVEL, orderBy: { order: "asc" },
        select: {
          id: true, name: true,
          tracks: { orderBy: { track: { order: "asc" } }, select: { track: { select: { id: true, name: true, description: true, kind: true } } } },
          chapters: LEVEL_CHAPTERS,
        },
      },
    },
  });
  return curricula.filter((c) => c.levels.length > 0).sort(byProgramme).map((c) => ({
    id: c.id,
    label: programmeLabel(c),
    levels: c.levels.map((l) => ({
      id: l.id, name: l.name, subjects: matieresOf(l.chapters),
      trackLabel: l.tracks[0]?.track.kind === "STREAM" ? "Filière (stream)" : "Série",
      tracks: l.tracks.map(({ track: t }) => ({ id: t.id, name: t.description ? `${t.name} · ${t.description}` : t.name })),
    })),
  }));
}

/**
 * Classes ouvertes qui ont vraiment des jeux publiés, pour la page d'accueil :
 * on n'annonce que ce qu'un nouvel élève trouvera.
 */
export async function classesWithGames(): Promise<{ classes: { name: string; en: boolean }[]; games: number }> {
  const db = system("classes et nombre de jeux publiés (public)");
  const levels = await db.academicLevel.findMany({
    where: { curriculum: { status: "PUBLISHED" }, chapters: { some: { status: "PUBLISHED", games: { some: { status: "PUBLISHED" } } } } },
    orderBy: { order: "asc" },
    select: { id: true, name: true, curriculum: { select: { code: true, subsystem: true } } },
  });
  levels.sort((a, b) => byProgramme(a.curriculum, b.curriculum));
  const games = levels.length ? await db.game.count({ where: { status: "PUBLISHED", chapter: { status: "PUBLISHED", academicLevelId: { in: levels.map((l) => l.id) } } } }) : 0;
  return { classes: levels.map((l) => ({ name: l.name, en: l.curriculum.subsystem === "ANGLOPHONE" })), games };
}
