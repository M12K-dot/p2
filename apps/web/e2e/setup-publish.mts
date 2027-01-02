/** Publie la version courante du chapitre « Équations du second degré » (relue par e2e.relecteur) et note les classes utiles. */
import { readFileSync, writeFileSync } from "node:fs";
import { createPrisma, publishChapter, recordReview, submitForReview } from "../../../packages/db/src/index";

const file = process.env.E2E_STATE!;
const db = createPrisma(process.env.E2E_DATABASE_URL);
const ch = await db.chapter.findFirstOrThrow({ where: { slug: "equations-second-degre" } });
const rv = await db.user.findFirstOrThrow({ where: { username: "e2e.relecteur" } });
if (ch.status !== "PUBLISHED") {
  await db.$transaction(async (tx) => {
    if (ch.status === "DRAFT") await submitForReview(tx, ch.id);
    await recordReview(tx, { chapterId: ch.id, reviewerUserId: rv.id, decision: "APPROVED" });
    await publishChapter(tx, ch.id);
  });
}
const lv = await db.academicLevel.findMany({
  where: { code: { in: ["SECONDE", "PREMIERE", "FORM_4"] } },
  select: { id: true, code: true, tracks: { select: { track: { select: { id: true, code: true } } } } },
});
const levels = Object.fromEntries(lv.map((l) => [l.code, { id: l.id, tracks: Object.fromEntries(l.tracks.map((t) => [t.track.code, t.track.id])) }]));
const prev = JSON.parse(readFileSync(file, "utf8"));
writeFileSync(file, JSON.stringify({ ...prev, levels }, null, 1));
await db.$disconnect();
