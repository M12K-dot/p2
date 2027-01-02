/**
 * Données de référence idempotentes (ré-exécutable sans doublon).
 * Aucun compte, aucune donnée d'élève fictive : uniquement les référentiels
 * et les paramètres commerciaux initiaux, modifiables ensuite depuis l'admin.
 */
import { createPrisma, type RoleCode } from "../src/index";
import { seedEq2 } from "./seed-content";
import { seedCep, seedJeux, seedSciences, seedSecondaire } from "./seed-jeux";
import { seedUnivers } from "./seed-univers";
import { seedReferentiel } from "./referentiel/seed-referentiel";
import { seedProgrammes } from "./referentiel/seed-programmes";

const ROLES: { code: RoleCode; label: string; description: string }[] = [
  { code: "STUDENT", label: "Élève", description: "Apprend, joue, progresse" },
  { code: "PARENT", label: "Parent", description: "Suit la progression de ses enfants" },
  { code: "TEACHER", label: "Enseignant", description: "Gère ses classes, missions et défis" },
  { code: "SCHOOL_ADMIN", label: "Responsable d'établissement", description: "Gère les enseignants et classes de son établissement" },
  { code: "ADMIN", label: "Administrateur", description: "Administre la plateforme" },
  { code: "REVIEWER", label: "Relecteur pédagogique", description: "Enseignant qui relit et approuve les chapitres avant publication" },
];


async function main() {
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    for (const r of ROLES) {
      await db.role.upsert({ where: { code: r.code }, create: r, update: { label: r.label, description: r.description } });
    }
    // Programmes, classes CM2/Class 6 → Terminale/Upper Sixth, séries, carte des matières.
    const ref = await seedReferentiel(db);
    // Programmes repris de Prépa CM : chargés en relecture, jamais publiés ici.
    const prog = await seedProgrammes(db);

    // Paramètres initiaux fournis par le cahier des charges. `update: {}` :
    // un prix modifié depuis l'administration n'est jamais écrasé par le seed.
    await db.subscriptionPlan.upsert({
      where: { code: "ECOLE_ANNUEL" },
      create: {
        code: "ECOLE_ANNUEL", name: "Établissement — annuel", audience: "SCHOOL", priceAmount: 50_000, currency: "XAF",
        interval: "YEAR", features: {}, isActive: true,
      },
      update: {},
    });
    await db.subscriptionPlan.upsert({
      where: { code: "PARENT_MENSUEL" },
      create: {
        code: "PARENT_MENSUEL", name: "Parent — mensuel", audience: "PARENT", priceAmount: 3_000, currency: "XAF",
        interval: "MONTH", features: {}, maxStudents: 3, isActive: true,
      },
      update: {},
    });
    // Premium : tous les avantages, hors vente tant que l'administration n'a pas fixé son prix.
    await db.subscriptionPlan.upsert({
      where: { code: "PREMIUM" },
      create: { code: "PREMIUM", name: "Premium", audience: "PARENT", priceAmount: 0, currency: "XAF", interval: "MONTH", features: {}, isActive: false, isPremium: true },
      update: {},
    });
    const content = await seedEq2(db);
    // Jeux de toutes les classes : chargés en relecture, publiés par `jeux:publish`.
    const jeux = await seedJeux(db);
    const sciences = await seedSciences(db);
    const cep = await seedCep(db);
    const sec = await seedSecondaire(db);
    console.log(`Secondaire : ${sec.chapters} chapitres, ${sec.lessons} leçons, ${sec.games} jeux ajoutés.`);
    // Univers de jeu : fiches en brouillon, ouvertes depuis Admin > Univers.
    const univers = await seedUnivers(db);
    const skipped = [...new Set([...jeux.skipped, ...sciences.skipped, ...cep.skipped, ...sec.skipped])];
    if (skipped.length) console.warn(`Classes absentes de la base, jeux non chargés : ${skipped.join(", ")}`);
    console.log(
      `Seed terminé : rôles ; ${ref.levels} classes, ${ref.tracks} séries, ${ref.subjects} matières, ${ref.offerings} lignes de carte ; ${prog.programmes} programmes (${prog.items} éléments, ${prog.offeringsCreated} lignes de carte ajoutées, ${prog.conflicts.length} conflits) ; 3 formules ; ${content} ; jeux ajoutés : ${jeux.games} (${jeux.chapters} chapitres, ${jeux.lessons} fiches, ${jeux.exercises} exercices) ; physique et chimie : ${sciences.games} (${sciences.chapters} chapitres, ${sciences.lessons} fiches, ${sciences.exercises} exercices) ; CEP : ${cep.games} (${cep.chapters} chapitres, ${cep.lessons} fiches, ${cep.exercises} exercices) ; univers : ${univers.universes} (${univers.modes} modes).`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
