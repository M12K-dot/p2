import "server-only";
import { arenaSeed, type Passe } from "@p2/pedagogy";
import type { Tx } from "@p2/db";

/**
 * Les rencontres passées de deux camps, pour les modes qui s'en souviennent (`memoire`). Deux camps sont les mêmes
 * quand ils réunissent les mêmes élèves, ou les deux mêmes classes ; un élève seul retrouve toujours les mêmes rivaux.
 * Rien n'en sort que des nombres : ni nom d'élève, ni date.
 */
type Siege = { team: number; studentId: string | null; fighterSeed: number };
type Partie = { id: string; modeId: string; classId: string | null; rivalClassId: string | null; config: unknown; seats: Siege[] };
const RETENUES = 5;
const classes = (m: Pick<Partie, "classId" | "rivalClassId" | "config">) => ((m.config as { split?: string } | null)?.split === "classes" && m.classId && m.rivalClassId ? [m.classId, m.rivalClassId] : null);
const camp = (l: readonly Siege[], t: number) => l.filter((s) => s.team === t && s.studentId).map((s) => s.studentId!).sort().join();
const camps = (m: Pick<Partie, "classId" | "rivalClassId" | "config" | "seats">): [string, string] => (classes(m) as [string, string] | null) ?? [camp(m.seats, 0), camp(m.seats, 1)];
const nombre = (x: string) => arenaSeed(1, "camp", x);

export async function rencontres(tx: Tx, m: Partie): Promise<Passe> {
  const [a, b] = camps(m), cle: [number, number] = [nombre(a || `contre/${b}`), nombre(b || `contre/${a}`)], c = classes(m), premier = m.seats.find((s) => s.studentId)?.studentId;
  if (!premier) return { cle, matchs: [] };
  const where = c ? { OR: [{ classId: c[0]!, rivalClassId: c[1]! }, { classId: c[1]!, rivalClassId: c[0]! }] } : { seats: { some: { studentId: premier } } };
  const vieux = await tx.match.findMany({ where: { modeId: m.modeId, status: "FINISHED", id: { not: m.id }, ...where }, orderBy: { finishedAt: "desc" }, take: 40, select: { id: true, classId: true, rivalClassId: true, config: true, seats: { select: { team: true, studentId: true, fighterSeed: true, won: true } } } });
  const memes = vieux.flatMap((v) => { const [x, y] = camps(v); return x === a && y === b ? [{ v, inverse: false }] : x === b && y === a ? [{ v, inverse: true }] : []; }).slice(0, RETENUES);
  const etat = memes.length ? await tx.matchState.findUnique({ where: { matchId: memes[0]!.v.id }, select: { state: true } }) : null;
  // seul le dernier match est relu en entier ; des autres, on ne garde que le vainqueur
  return { cle, matchs: memes.map(({ v, inverse }, k) => { const t = [0, 1].find((x) => v.seats.some((s) => s.team === x && s.won)); return { inverse, gagnant: t === undefined ? null : inverse ? 1 - t : t, etat: k ? null : (etat?.state as { engine?: unknown } | null)?.engine ?? null }; }) };
}
