import "server-only";
import type { Programme } from "@/components/forms/register-form";
import { LEVEL_CHAPTERS, OPEN_LEVEL, byProgramme, matieresOf, programmeLabel } from "@/server/classes-ouvertes";
import { system } from "@/server/db";

/** Programmes, classes et séries ouverts à l'inscription. Référentiel public : aucune donnée personnelle. */
export async function openProgrammes(): Promise<Programme[]> {
  const curricula = await system("référentiel des classes pour l'inscription").curriculum.findMany({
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
  return curricula
    .filter((c) => c.levels.length > 0)
    .sort(byProgramme)
    .map((c) => ({
      id: c.id,
      label: programmeLabel(c),
      levels: c.levels.map((l) => ({
        id: l.id, name: l.name, subjects: matieresOf(l.chapters),
        trackLabel: l.tracks[0]?.track.kind === "STREAM" ? "Ta filière (stream)" : "Ta série",
        tracks: l.tracks.map(({ track: t }) => ({ id: t.id, name: t.description ? `${t.name} · ${t.description}` : t.name })),
      })),
    }));
}
