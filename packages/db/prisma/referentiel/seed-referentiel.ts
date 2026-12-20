/**
 * Charge le référentiel Cameroun. Idempotent : crée ou met à jour, ne supprime
 * jamais (une ligne retirée du fichier reste en base, à retirer depuis l'admin).
 */
import type { PrismaClient } from "../../src/index";
import { CURRICULA, PROGRAMME_CURRICULA, SUBJECTS } from "./cameroun";

export type ReferentielCounts = { levels: number; tracks: number; levelTracks: number; subjects: number; offerings: number };

export async function seedReferentiel(db: PrismaClient): Promise<ReferentielCounts> {
  const counts: ReferentielCounts = { levels: 0, tracks: 0, levelTracks: 0, subjects: 0, offerings: 0 };

  const subjectId = new Map<string, string>();
  for (const s of SUBJECTS) {
    // Le nom français d'une matière existante peut avoir été retouché depuis
    // l'admin : on ne le réécrit pas, on complète seulement le nom anglais.
    const row = await db.subject.upsert({
      where: { code: s.code },
      create: s,
      update: { nameEn: s.nameEn },
    });
    subjectId.set(s.code, row.id);
    counts.subjects++;
  }

  for (const c of [...CURRICULA, ...PROGRAMME_CURRICULA]) {
    const branch = c.branch ?? "GENERAL";
    // Le statut n'est posé qu'à la création : l'admin peut ensuite l'ouvrir.
    const cur = await db.curriculum.upsert({
      where: { code: c.code },
      create: { code: c.code, name: c.name, countryCode: "CM", language: c.language, subsystem: c.subsystem, branch, ...(c.status && { status: c.status }) },
      update: { name: c.name, language: c.language, subsystem: c.subsystem, branch },
    });

    const levelId = new Map<string, string>();
    for (const l of c.levels) {
      const data = { name: l.name, order: l.order, cycle: l.cycle ?? null, examCode: l.examCode ?? null };
      const row = await db.academicLevel.upsert({
        where: { curriculumId_code: { curriculumId: cur.id, code: l.code } },
        create: { ...data, code: l.code, curriculumId: cur.id },
        update: data,
      });
      levelId.set(l.code, row.id);
      counts.levels++;
    }

    const trackId = new Map<string, string>();
    for (const t of c.tracks) {
      const data = { name: t.name, kind: t.kind, order: t.order, description: t.description ?? null };
      const row = await db.track.upsert({
        where: { curriculumId_code: { curriculumId: cur.id, code: t.code } },
        create: { ...data, code: t.code, curriculumId: cur.id },
        update: data,
      });
      trackId.set(t.code, row.id);
      counts.tracks++;
      for (const lv of t.levels) {
        const academicLevelId = must(levelId, lv, `${c.code} : classe ${lv} inconnue (série ${t.code})`);
        await db.levelTrack.upsert({
          where: { academicLevelId_trackId: { academicLevelId, trackId: row.id } },
          create: { academicLevelId, trackId: row.id, sourceRef: t.sourceRef, sourceStatus: t.sourceStatus },
          update: { sourceRef: t.sourceRef, sourceStatus: t.sourceStatus },
        });
        counts.levelTracks++;
      }
    }

    for (const o of c.offerings) {
      const academicLevelId = must(levelId, o.level, `${c.code} : classe ${o.level} inconnue`);
      const tId = o.track ? must(trackId, o.track, `${c.code} : série ${o.track} inconnue`) : null;
      const sId = must(subjectId, o.subject, `matière ${o.subject} inconnue`);
      const data = {
        examSubjectCode: o.examSubjectCode ?? null,
        coefficient: o.coefficient ?? null,
        sourceRef: o.sourceRef,
        sourceStatus: o.sourceStatus,
        notes: o.notes ?? null,
      };
      // Clé unique (classe, série, matière) posée à la main avec NULLS NOT
      // DISTINCT : Prisma ne la connaît pas, d'où findFirst puis écriture.
      const existing = await db.subjectOffering.findFirst({
        where: { academicLevelId, trackId: tId, subjectId: sId },
        select: { id: true },
      });
      if (existing) await db.subjectOffering.update({ where: { id: existing.id }, data });
      else await db.subjectOffering.create({ data: { ...data, academicLevelId, trackId: tId, subjectId: sId } });
      counts.offerings++;
    }
  }
  return counts;
}

function must(map: Map<string, string>, key: string, message: string): string {
  const v = map.get(key);
  if (!v) throw new Error(`Référentiel incohérent : ${message}`);
  return v;
}
