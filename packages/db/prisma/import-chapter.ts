/**
 * Importe un paquet de chapitre JSON en brouillon.
 *   npm run content:import -w @p2/db -- chemin/vers/chapitre.json [--auteur identifiant]
 * Ne publie jamais : le chapitre attend ensuite sa soumission et sa relecture.
 */
import { readFile } from "node:fs/promises";
import { ImportError, createPrisma, importChapterPackage } from "../src/index";

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const authorIdx = args.indexOf("--auteur");
  if (!file) throw new Error("Usage : content:import <fichier.json> [--auteur identifiant]");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    let authorUserId: string | null = null;
    if (authorIdx >= 0) {
      const login = args[authorIdx + 1] ?? "";
      const u = await db.user.findFirst({ where: { OR: [{ username: login }, { email: login.toLowerCase() }] }, select: { id: true } });
      if (!u) throw new Error(`Auteur introuvable : ${login}`);
      authorUserId = u.id;
    }
    const raw = JSON.parse(await readFile(file, "utf8"));
    const r = await importChapterPackage(db, raw, { authorUserId });
    console.log(
      `${r.created ? "Chapitre créé" : r.newVersion ? `Nouvelle version ${r.version}` : "Brouillon mis à jour"} (brouillon, à soumettre en relecture) : ` +
        `${r.counts.skills} compétences, ${r.counts.lessons} leçons, ${r.counts.exercises} exercices, diagnostic de ${r.counts.diagnosticItems} questions ; ` +
        `archivés : ${r.counts.archivedLessons} leçons, ${r.counts.archivedExercises} exercices.`,
    );
  } catch (e) {
    if (e instanceof ImportError) {
      console.error(e.message);
      for (const d of e.details) console.error(`  - ${d}`);
      process.exitCode = 1;
      return;
    }
    throw e;
  } finally {
    await db.$disconnect();
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
