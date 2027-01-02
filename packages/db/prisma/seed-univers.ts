/**
 * Fiches des 15 univers et des 225 modes. Idempotent : une fiche déjà en base n'est jamais
 * réécrite (l'administration a pu la renommer, la régler ou la couper). Tout arrive en
 * « brouillon » ; `publishUnivers` ouvre un univers et ses modes réellement construits.
 */
import { ENGINES, UNIVERSES, atelier, cartes, comptoir, domaine, ombres, royaume, six } from "@p2/pedagogy";
import type { createPrisma, Prisma } from "../src/index";

type Db = ReturnType<typeof createPrisma>;
const EN: Record<string, string> = {
  "classe-furtive": "The Stealth Class",
  "classe-furtive/la-cible": "The Target", "classe-furtive/les-defenses": "The Shields", "classe-furtive/classe-contre-classe": "Class against Class",
  "classe-furtive/les-deux-camps": "The Two Camps", "classe-furtive/la-mission-secrete": "The Secret Mission", "classe-furtive/infiltration": "Break-in",
  "classe-furtive/la-traque": "The Hunt", "classe-furtive/protection-du-professeur": "Protect the Teacher", "classe-furtive/operation-ile": "Operation Island",
  "classe-furtive/examen-impossible": "The Impossible Exam", "classe-furtive/eleve-traitre": "The Traitor", "classe-furtive/dernier-survivant": "Last One Standing",
  "classe-furtive/conseil-des-elites": "The Elite Council", "classe-furtive/vol-des-notes": "Note Heist", "classe-furtive/bataille-generale": "All-out Battle",
  "trois-epreuves": "The Three Trials",
  "trois-epreuves/examen-ecrit": "Written Exam", "trois-epreuves/foret-de-la-mort": "Forest of Death", "trois-epreuves/parchemins-sacres": "Sacred Scrolls", "trois-epreuves/eliminatoires": "Qualifiers",
  "trois-epreuves/tournoi-final": "Final Tournament", "trois-epreuves/equipes-de-trois": "Teams of Three", "trois-epreuves/champ-des-pieges": "Field of Traps", "trois-epreuves/mission-d-infiltration": "Night Watch",
  "trois-epreuves/test-de-strategie": "Strategy Test", "trois-epreuves/mission-de-livraison": "Delivery Mission", "trois-epreuves/voile-d-illusion": "Veil of Illusion", "trois-epreuves/la-grande-promotion": "The Great Promotion",
  ...ombres.BUREAU_EN,
  ...domaine.DOMAINE_EN,
  ...atelier.ATELIER_EN,
  selection: "The Selection",
  "selection/premiere-selection": "First Selection", "selection/selection-des-100": "The Hundred", "selection/match-3-contre-3": "Three on Three", "selection/duel-2-contre-2": "Two on Two", "selection/duel-des-egos": "Duel of Egos", "selection/classement-des-egos": "Ego Ranking",
  "selection/roi-contre-tous": "King against All", "selection/zone-des-repeches": "Second Chance Zone", "selection/ligue-des-academies": "Academy League", "selection/vol-de-talent": "Talent Theft", "selection/double-elimination": "Double Elimination", "selection/test-d-eveil": "Awakening Test",
  "selection/defi-du-genie": "Genius Challenge", "selection/alliance-temporaire": "Temporary Alliance", "selection/revanche": "Rematch", "selection/contrat-des-academies": "Academy Contracts", "selection/match-des-5-meilleurs": "Top Five Match", "selection/dernier-ego": "Last Ego",
  "cites-libres": "The Free Cities",
  "cites-libres/la-guilde": "The Guild", "cites-libres/la-conquete-des-territoires": "Territory Conquest", "cites-libres/la-diplomatie": "Diplomacy", "cites-libres/le-gouvernement": "Government", "cites-libres/l-economie-du-monde": "World Economy",
  "cites-libres/les-guerres-de-guildes": "Guild Wars", "cites-libres/les-missions-collectives": "Shared Missions", "cites-libres/la-construction-de-ville": "City Building", "cites-libres/le-conseil-des-guildes": "Council of Guilds", "cites-libres/le-marche-mondial": "World Market",
  "cites-libres/la-grande-menace": "The Great Threat", "cites-libres/les-classes-de-personnages": "Character Classes", "cites-libres/les-saisons-du-monde": "Seasons of the World", "cites-libres/la-revolution": "The Revolution", "cites-libres/le-monde-vivant": "The Living World",
  "age-de-l-etincelle": "The Age of the Spark",
  "age-de-l-etincelle/la-renaissance": "The Rebirth", "age-de-l-etincelle/le-laboratoire": "The Laboratory", "age-de-l-etincelle/la-course-aux-ressources": "The Race for Resources",
  "age-de-l-etincelle/la-grande-expedition": "The Great Expedition", "age-de-l-etincelle/la-crise-energetique": "The Energy Crisis", "age-de-l-etincelle/la-guerre-des-inventions": "The War of Inventions",
  "age-de-l-etincelle/la-revolution-scientifique": "The Scientific Revolution", "age-de-l-etincelle/la-grande-invention": "The Great Invention", "age-de-l-etincelle/la-chaine-de-production": "The Production Line",
  "age-de-l-etincelle/le-commerce-des-civilisations": "The Trade of Civilisations", "age-de-l-etincelle/le-conseil-scientifique": "The Scientific Council", "age-de-l-etincelle/la-catastrophe": "The Catastrophe", "age-de-l-etincelle/l-industrialisation": "Industrialisation", "age-de-l-etincelle/le-marche-des-inventions": "The Market of Inventions", "age-de-l-etincelle/la-civilisation-ultime": "The Ultimate Civilisation",
  "academie-des-sceaux": "The Academy of Seals",
  "academie-des-sceaux/exorcisme": "Exorcism", "academie-des-sceaux/tournoi-des-ecoles": "Tournament of Schools", "academie-des-sceaux/missions-d-exorcisme": "Exorcism Missions", "academie-des-sceaux/techniques-maudites": "Cursed Techniques", "academie-des-sceaux/domaine-absolu": "Absolute Domain",
  "academie-des-sceaux/combat-des-fleaux": "Battle of the Plagues", "academie-des-sceaux/reliques-maudites": "Cursed Relics", "academie-des-sceaux/eclair-noir": "Black Lightning", "academie-des-sceaux/transfiguration": "Transfiguration", "academie-des-sceaux/la-nuit-des-breches": "The Night of Breaches",
  "academie-des-sceaux/echange-entre-ecoles": "School Exchange", "academie-des-sceaux/entrainement-des-exorcistes": "Exorcist Training", "academie-des-sceaux/chasse-aux-fleaux": "Plague Hunt", "academie-des-sceaux/les-vingt-fragments": "The Twenty Fragments", "academie-des-sceaux/la-loi-des-barrieres": "The Law of Barriers",
  ...Object.fromEntries(Object.entries(royaume.ROYAUME_EN).map(([code, name]) => [[royaume.ROYAUME, code].filter(Boolean).join("/"), name])),
  ...comptoir.COMPTOIR_EN,
  "grand-plateau": "The Great Plateau",
  "grand-plateau/la-conquete": "The Conquest", "grand-plateau/l-encerclement": "The Surround", "grand-plateau/le-territoire-conteste": "The Contested Ground", "grand-plateau/le-sacrifice-strategique": "The Strategic Sacrifice", "grand-plateau/le-plateau-mysterieux": "The Mystery Board", "grand-plateau/la-conquete-chronometree": "The Timed Conquest", "grand-plateau/le-duel-des-strateges": "The Strategists' Duel", "grand-plateau/la-grande-carte": "The Great Map", "grand-plateau/les-zones-speciales": "The Special Zones", "grand-plateau/la-reconstruction": "The Rebuilding", "grand-plateau/le-territoire-partage": "The Shared Territory", "grand-plateau/le-defi-du-maitre": "The Master's Challenge", "grand-plateau/la-guerre-des-frontieres": "The Border War", "grand-plateau/le-plateau-vivant": "The Living Board", "grand-plateau/le-grand-maitre-du-territoire": "The Grand Master of the Land",
  ...cartes.CARTES_EN,
  ...six.SIX_EN,
  "ecole-des-jeux": "Coldblood High",
  "ecole-des-jeux/la-table-des-engagements": "The Table of Stakes", "ecole-des-jeux/le-bluff": "The Bluff", "ecole-des-jeux/la-main-secrete": "The Hidden Hand", "ecole-des-jeux/le-systeme-des-dettes": "The Debt System", "ecole-des-jeux/le-conseil-des-eleves": "The Student Council",
  "ecole-des-jeux/la-revolution": "The Uprising", "ecole-des-jeux/le-jeu-des-mensonges": "The Game of Lies", "ecole-des-jeux/la-roue-des-contraintes": "The Wheel of Constraints", "ecole-des-jeux/les-encheres": "The Auction", "ecole-des-jeux/le-match-a-handicap": "The Handicap Match",
  "ecole-des-jeux/la-bataille-des-alliances": "The Battle of Alliances", "ecole-des-jeux/le-jeu-a-information-cachee": "The Hidden Information Game", "ecole-des-jeux/double-ou-rien": "Double or Nothing", "ecole-des-jeux/le-defi-du-conseil": "The Council's Challenge", "ecole-des-jeux/la-reine-du-jeu": "Queen of the Game",
};
/** Univers à saisons et à bourse : une ligne de réglages, aux valeurs de départ du service. */
const SEASONAL = ["ecole-des-jeux"];
export const REWARDS = { base: 15, win: 35, star: 10 };

export async function seedUnivers(db: Db) {
  let universes = 0, modes = 0;
  for (const [i, u] of UNIVERSES.entries()) {
    const had = await db.universe.findUnique({ where: { code: u.code }, select: { id: true } });
    const row = had ?? (await db.universe.create({ data: { code: u.code, name: u.name, nameEn: EN[u.code] ?? null, order: i + 1 }, select: { id: true } }));
    if (!had) universes++;
    // un nom anglais arrivé après la fiche remplit la case vide, sans toucher à ce qui a été écrit
    if (EN[u.code]) await db.universe.updateMany({ where: { id: row.id, nameEn: null }, data: { nameEn: EN[u.code] } });
    for (const m of u.modes) if (EN[`${u.code}/${m.code}`]) await db.playMode.updateMany({ where: { universeId: row.id, code: m.code, nameEn: null }, data: { nameEn: EN[`${u.code}/${m.code}`] } });
    const have = new Set((await db.playMode.findMany({ where: { universeId: row.id }, select: { code: true } })).map((m) => m.code));
    for (const [k, m] of u.modes.entries()) {
      if (have.has(m.code)) continue;
      await db.playMode.create({ data: { universeId: row.id, code: m.code, name: m.name, nameEn: EN[`${u.code}/${m.code}`] ?? null, families: m.families, rule: m.rule, order: k + 1 } });
      modes++;
    }
  }
  // un nom anglais écrit après coup complète une fiche qui n'en avait pas ; il n'en remplace jamais un
  for (const [key, nameEn] of Object.entries(EN)) { const [code, mode] = key.split("/") as [string, string?]; if (mode) await db.playMode.updateMany({ where: { code: mode, universe: { code }, nameEn: null }, data: { nameEn } }); else await db.universe.updateMany({ where: { code, nameEn: null }, data: { nameEn } }); }
  for (const code of SEASONAL) { const row = await db.universe.findUniqueOrThrow({ where: { code }, select: { id: true } }); await db.universeSettings.createMany({ data: [{ universeId: row.id }], skipDuplicates: true }); }
  // un mode qui vient d'être construit reçoit sa première version de règles
  for (const [key, e] of Object.entries(ENGINES)) {
    const [u, code] = key.split("/") as [string, string], mode = await db.playMode.findFirstOrThrow({ where: { code, universe: { code: u } }, select: { id: true, _count: { select: { versions: true } } } });
    if (!mode._count.versions) await db.playModeVersion.create({ data: { modeId: mode.id, version: 1, rules: e.rules.parse({}) as Prisma.InputJsonValue, rewards: REWARDS, note: "Règles de départ" } });
  }
  return { universes, modes };
}

/** Ouvre un univers aux élèves : lui, et ses modes qui ont un moteur. */
export async function publishUnivers(db: Db, code: string) {
  const built = Object.keys(ENGINES).filter((k) => k.startsWith(`${code}/`)).map((k) => k.split("/")[1]!);
  if (!built.length) throw new Error(`Aucun mode construit dans ${code}.`);
  await db.universe.update({ where: { code }, data: { status: "PUBLISHED" } });
  return (await db.playMode.updateMany({ where: { universe: { code }, code: { in: built } }, data: { status: "PUBLISHED" } })).count;
}
