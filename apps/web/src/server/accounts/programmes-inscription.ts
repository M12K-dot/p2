import "server-only";
import type { Programme } from "@/components/forms/register-form";
import { system } from "@/server/db";

/** Programmes, classes et séries ouverts à l'inscription. Référentiel public : aucune donnée personnelle. */
export async function openProgrammes(): Promise<Programme[]> {
  const curricula = await system("référentiel des classes pour l'inscription").curriculum.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { code: "desc" }, // CM-FR puis CM-EN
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
  return curricula
    .filter((c) => c.levels.length > 0)
    .map((c) => ({
      id: c.id,
      label: c.subsystem === "ANGLOPHONE" ? "Sous-système anglophone" : "Sous-système francophone",
      levels: c.levels.map((l) => ({
        id: l.id, name: l.name,
        trackLabel: l.tracks[0]?.track.kind === "STREAM" ? "Ta filière (stream)" : "Ta série",
        tracks: l.tracks.map(({ track: t }) => ({ id: t.id, name: t.description ? `${t.name} · ${t.description}` : t.name })),
      })),
    }));
}
