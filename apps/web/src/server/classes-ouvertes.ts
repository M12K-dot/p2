import type { Prisma } from "@p2/db";
import type { Matiere } from "@/lib/matieres";

/** Programmes hors enseignement général : une de leurs classes ne s'ouvre qu'avec du contenu publié. */
const A_CONTENU = ["CM-TECH", "CM-BTS", "CM-CONCOURS"];

/**
 * Classes qu'on peut choisir à l'inscription ou pour créer une classe : leur
 * programme est publié et, hors enseignement général, elles ont au moins un
 * chapitre publié. L'enseignement général est proposé en entier, comme avant. Une classe vide (« Concours niveau licence » en déc. 2026)
 * reste donc cachée, et s'ouvre d'elle-même à la publication de son premier chapitre.
 */
export const OPEN_LEVEL = {
  curriculum: { status: "PUBLISHED" },
  OR: [{ curriculum: { code: { notIn: A_CONTENU } } }, { chapters: { some: { status: "PUBLISHED" } } }],
} satisfies Prisma.AcademicLevelWhereInput;

/** Titre de chaque programme dans les listes de classes, dans l'ordre où on les montre. */
const PROGRAMMES: readonly (readonly [code: string, label: string])[] = [
  ["CM-FR", "Sous-système francophone"],
  ["CM-EN", "Sous-système anglophone"],
  ["CM-TECH", "Enseignement technique francophone"],
  ["CM-BTS", "BTS (brevet de technicien supérieur)"],
  ["CM-CONCOURS", "Concours d'entrée"],
];
const rank = (code: string) => { const i = PROGRAMMES.findIndex(([c]) => c === code); return i < 0 ? PROGRAMMES.length : i; };
export const programmeLabel = (c: { code: string; name: string }) => PROGRAMMES[rank(c.code)]?.[1] ?? c.name;
export const byProgramme = (a: { code: string }, b: { code: string }) => rank(a.code) - rank(b.code) || a.code.localeCompare(b.code);

/** Chapitres d'une classe qui ont des jeux publiés : de quoi dire ses matières. */
export const LEVEL_CHAPTERS = {
  where: { status: "PUBLISHED", games: { some: { status: "PUBLISHED" } } },
  select: { subject: { select: { code: true, name: true } }, tracks: { select: { trackId: true } }, _count: { select: { lessons: true } } },
} satisfies Prisma.AcademicLevel$chaptersArgs;

const subjectRank = (code: string) => (code.includes("MATH") ? 0 : code === "CHEMISTRY" ? 2 : 1);

/** Matières présentes dans une classe : les maths d'abord, puis la physique, puis la chimie. */
export function matieresOf(chapters: readonly { subject: { code: string; name: string }; tracks: { trackId: string }[]; _count: { lessons: number } }[]): Matiere[] {
  const by = new Map<string, Matiere & { code: string; all: boolean }>();
  for (const c of chapters) {
    const m = by.get(c.subject.code) ?? { code: c.subject.code, name: c.subject.name, lessons: 0, tracks: [], all: false };
    by.set(c.subject.code, m);
    m.lessons += c._count.lessons;
    if (!c.tracks.length) m.all = true;
    m.tracks = [...new Set([...m.tracks, ...c.tracks.map((t) => t.trackId)])];
  }
  return [...by.values()].sort((a, b) => subjectRank(a.code) - subjectRank(b.code) || a.name.localeCompare(b.name, "fr"))
    .map((m) => ({ name: m.name, lessons: m.lessons, tracks: m.all ? [] : m.tracks }));
}
