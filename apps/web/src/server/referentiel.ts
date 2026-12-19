import "server-only";
import { system } from "@/server/db";

export type LevelOption = { id: string; name: string; trackLabel: string; tracks: { id: string; name: string }[] };
export type ProgrammeOption = { id: string; label: string; levels: LevelOption[] };

/** Programmes, classes et séries ouverts (référentiel public, aucune donnée personnelle). */
export async function programmeTree(): Promise<ProgrammeOption[]> {
  const curricula = await system("référentiel des classes (public)").curriculum.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { code: "desc" },
    select: {
      id: true, subsystem: true,
      levels: {
        orderBy: { order: "asc" },
        select: {
          id: true, name: true,
          tracks: { orderBy: { track: { order: "asc" } }, select: { track: { select: { id: true, name: true, description: true, kind: true } } } },
        },
      },
    },
  });
  return curricula.filter((c) => c.levels.length > 0).map((c) => ({
    id: c.id,
    label: c.subsystem === "ANGLOPHONE" ? "Sous-système anglophone" : "Sous-système francophone",
    levels: c.levels.map((l) => ({
      id: l.id, name: l.name,
      trackLabel: l.tracks[0]?.track.kind === "STREAM" ? "Filière (stream)" : "Série",
      tracks: l.tracks.map(({ track: t }) => ({ id: t.id, name: t.description ? `${t.name} · ${t.description}` : t.name })),
    })),
  }));
}
