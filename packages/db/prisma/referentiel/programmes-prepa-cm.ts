/**
 * Programmes repris du dépôt Prépa CM (M12K-dot/prepa-cm, content/syllabus),
 * rattachés aux classes, séries et matières de P2.
 *
 * Statut : aucun de ces programmes n'est un texte officiel (« official »:
 * false dans le dépôt). Maek les a vérifiés lui-même et demande de les traiter
 * comme validés (2026-12-18) : ils portent le statut OWNER_VALIDATED, distinct
 * de VERIFIED (lu dans un texte officiel). Ils entrent en base « en relecture »
 * et ne sont publiés qu'après approbation par un relecteur.
 *
 * Les 156 fichiers du dépôt sont tous classés ici : intégrés (IN_SCOPE) ou
 * écartés avec leur raison (OUT_OF_SCOPE). Le rattachement est écrit à la
 * main, d'après le niveau, les examens et les titres de chapitres du fichier.
 */

export const PREPA_CM = {
  repo: "M12K-dot/prepa-cm",
  commit: "ddac740",
  fetchedAt: "2026-12-18",
  total: 156,
  validation: "Programme non officiel repris de Prépa CM, vérifié et validé par le responsable du contenu le 2026-12-18",
} as const;

/** Classe, et séries concernées : aucune = toute la classe ; "ALL" = chaque série ouverte dans la classe. */
export type Scope = { level: string; tracks?: string[] | "ALL" };
export type ChapterMap = { subject?: string; scopes?: Scope[] };
export type ProgrammeMap = {
  curriculum: "CM-FR" | "CM-EN";
  subject: string;
  scopes: Scope[];
  /** Une entrée par chapitre du fichier, dans l'ordre, quand un chapitre diffère du programme (matière ou classe). */
  chapters?: ChapterMap[];
  note?: string;
};

const A_SERIES = ["A1", "A2", "A3", "A4", "A5", "ABI"];
const CDE = ["C", "D", "E"];
const fr = (subject: string, ...scopes: Scope[]): ProgrammeMap => ({ curriculum: "CM-FR", subject, scopes });
const en = (subject: string, ...scopes: Scope[]): ProgrammeMap => ({ curriculum: "CM-EN", subject, scopes });
const BEPC: Scope[] = [{ level: "QUATRIEME" }, { level: "TROISIEME" }];
const SECONDE: Scope = { level: "SECONDE" };
const SIXTH: Scope[] = [{ level: "LOWER_SIXTH" }, { level: "UPPER_SIXTH" }];
const NO_SECONDE_SERIES = "Le fichier vise « 2nde C et 2nde A » ; P2 ne modélise pas encore de séries en Seconde : rattaché à toute la classe.";

export const IN_SCOPE: Record<string, ProgrammeMap> = {
  // ── Francophone : CM2 (CEP) ──
  "cep-connaissances": {
    ...fr("SCIENCES", { level: "CM2" }),
    chapters: [{ subject: "SCIENCES" }, { subject: "ECM" }, { subject: "HISTOIRE_GEOGRAPHIE" }],
  },
  "cep-francais": fr("LANGUE_FRANCAISE", { level: "CM2" }),
  "cep-math": fr("MATH", { level: "CM2" }),

  // ── Francophone : 4e-3e (BEPC) ──
  "bepc-lettres-anglais": fr("ANGLAIS", ...BEPC),
  "bepc-lettres-citoyennete": fr("ECM", ...BEPC),
  "bepc-lettres-francais": fr("LANGUE_FRANCAISE", ...BEPC),
  "bepc-lettres-geographie": fr("GEOGRAPHY", ...BEPC),
  "bepc-lettres-histoire": fr("HISTORY", ...BEPC),
  "bepc-math-3e": fr("MATH", ...BEPC),
  "bepc-sci-pct": fr("PCT", ...BEPC),
  "bepc-sci-svteehb": fr("SVTEEHB", ...BEPC),

  // ── Francophone : Seconde ──
  "seconde-anglais": { ...fr("ANGLAIS", SECONDE), note: NO_SECONDE_SERIES },
  "seconde-ecm": { ...fr("ECM", SECONDE), note: NO_SECONDE_SERIES },
  "seconde-francais": { ...fr("LANGUE_FRANCAISE", SECONDE), note: NO_SECONDE_SERIES },
  "seconde-hg": { ...fr("HISTORY", SECONDE), chapters: [{ subject: "HISTORY" }, { subject: "GEOGRAPHY" }], note: NO_SECONDE_SERIES },
  "seconde-info": { ...fr("COMPUTER_SCIENCE", SECONDE), note: NO_SECONDE_SERIES },
  "seconde-math": { ...fr("MATH", SECONDE), note: NO_SECONDE_SERIES },
  "seconde-pc": { ...fr("PHYSICS", SECONDE), chapters: [{ subject: "PHYSICS" }, { subject: "PHYSICS" }, { subject: "CHEMISTRY" }], note: NO_SECONDE_SERIES },
  "seconde-svt": { ...fr("SVTEEHB", SECONDE), note: NO_SECONDE_SERIES },

  // ── Francophone : Première (Probatoire) ──
  "premiere-chimie-ti": fr("CHEMISTRY", { level: "PREMIERE", tracks: ["TI"] }),
  "premiere-info": fr("COMPUTER_SCIENCE", { level: "PREMIERE", tracks: CDE }),
  "premiere-math-espace": fr("MATH", { level: "PREMIERE", tracks: ["C", "E"] }),
  "premiere-math": fr("MATH", { level: "PREMIERE", tracks: ["C", "D"] }),
  "premiere-pc": { ...fr("PHYSICS", { level: "PREMIERE", tracks: ["C", "D"] }), chapters: [{ subject: "PHYSICS" }, { subject: "PHYSICS" }, { subject: "CHEMISTRY" }] },
  "premiere-svt-a": { ...fr("SVTEEHB", { level: "PREMIERE", tracks: A_SERIES }), note: "Le fichier vise « Première A » : rattaché aux séries A1 à A5 et ABI." },
  "premiere-svt": fr("SVTEEHB", { level: "PREMIERE", tracks: ["C", "D"] }),

  // ── Francophone : Première et Terminale (Probatoire et Bac) ──
  "bac-hg-ecm-ecm": fr("ECM", { level: "TERMINALE", tracks: "ALL" }),
  "bac-hg-ecm-geographie": fr("GEOGRAPHY", { level: "TERMINALE", tracks: "ALL" }),
  "bac-hg-ecm-histoire": {
    ...fr("HISTORY", { level: "PREMIERE", tracks: "ALL" }, { level: "TERMINALE", tracks: "ALL" }),
    chapters: [
      { scopes: [{ level: "PREMIERE", tracks: "ALL" }] },
      { scopes: [{ level: "TERMINALE", tracks: "ALL" }] },
      { scopes: [{ level: "TERMINALE", tracks: "ALL" }] },
    ],
  },
  "bac-math-a-1ere-tle": {
    ...fr("MATH", { level: "PREMIERE", tracks: A_SERIES }, { level: "TERMINALE", tracks: A_SERIES }),
    note: "Le fichier vise « Première et Terminale A (A1 à A5, ABI) » sans dire quel chapitre est de quelle classe : rattaché aux deux classes.",
  },
  "bac-math-cde-tle": fr("MATH", { level: "TERMINALE", tracks: ["C", "D", "E", "TI"] }),
  "bac-pc-chimie": {
    ...fr("CHEMISTRY", SECONDE, { level: "PREMIERE", tracks: CDE }, { level: "TERMINALE", tracks: CDE }),
    chapters: [{ scopes: [SECONDE] }, { scopes: [{ level: "PREMIERE", tracks: CDE }] }, { scopes: [{ level: "TERMINALE", tracks: CDE }] }],
    note: NO_SECONDE_SERIES,
  },
  "bac-pc-physique": {
    ...fr("PHYSICS", SECONDE, { level: "PREMIERE", tracks: CDE }, { level: "TERMINALE", tracks: CDE }),
    chapters: [
      { scopes: [SECONDE] },
      { scopes: [{ level: "PREMIERE", tracks: CDE }] },
      { scopes: [{ level: "TERMINALE", tracks: CDE }] },
      { scopes: [{ level: "TERMINALE", tracks: CDE }] },
      { scopes: [{ level: "TERMINALE", tracks: CDE }] },
    ],
    note: NO_SECONDE_SERIES,
  },
  "bac-philo-lettres-anglais": fr("ANGLAIS", { level: "PREMIERE", tracks: "ALL" }, { level: "TERMINALE", tracks: "ALL" }),
  "bac-philo-lettres-francais": {
    ...fr("LITTERATURE", { level: "PREMIERE", tracks: "ALL" }, { level: "TERMINALE", tracks: "ALL" }),
    chapters: [{ subject: "LITTERATURE" }, { subject: "LITTERATURE" }, { subject: "LANGUE_FRANCAISE" }],
    note: "Le fichier traite le français comme une seule matière ; P2 sépare littérature et langue française comme le Bac : exercices écrits et culture littéraire en littérature, le chapitre de langue en langue française.",
  },
  "bac-philo-lettres-philo": fr("PHILOSOPHY", { level: "TERMINALE", tracks: "ALL" }),
  "bac-svt-tle": {
    ...fr("SVTEEHB", SECONDE, { level: "PREMIERE", tracks: ["D"] }, { level: "TERMINALE", tracks: ["D"] }),
    chapters: [
      { scopes: [SECONDE] },
      { scopes: [{ level: "PREMIERE", tracks: ["D"] }] },
      { scopes: [{ level: "PREMIERE", tracks: ["D"] }] },
      { scopes: [{ level: "PREMIERE", tracks: ["D"] }] },
      { scopes: [{ level: "TERMINALE", tracks: ["D"] }] },
      { scopes: [{ level: "TERMINALE", tracks: ["D"] }] },
      { scopes: [{ level: "TERMINALE", tracks: ["D"] }] },
    ],
  },

  // ── Anglophone : Form 3 et Form 4 ──
  "form3-4-biology": en("BIOLOGY", { level: "FORM_3" }, { level: "FORM_4" }),
  "form3-4-chemistry": en("CHEMISTRY", { level: "FORM_3" }, { level: "FORM_4" }),
  "form3-4-computer-science": en("COMPUTER_SCIENCE", { level: "FORM_3" }),
  "form3-4-mathematics": en("MATH", { level: "FORM_3" }, { level: "FORM_4" }),
  "form3-4-physics": en("PHYSICS", { level: "FORM_3" }, { level: "FORM_4" }),

  // ── Anglophone : Form 5 (GCE O Level) ──
  "gce-o-accounting": en("ACCOUNTING", { level: "FORM_5" }),
  "gce-o-additional-mathematics": en("ADD_MATH", { level: "FORM_5" }),
  "gce-o-biology-biotechnology": en("BIOLOGY", { level: "FORM_5" }),
  "gce-o-biology": en("BIOLOGY", { level: "FORM_5" }),
  "gce-o-chemistry": en("CHEMISTRY", { level: "FORM_5" }),
  "gce-o-citizenship": en("CITIZENSHIP", { level: "FORM_5" }),
  "gce-o-commerce": en("COMMERCE", { level: "FORM_5" }),
  "gce-o-computer-science": en("COMPUTER_SCIENCE", { level: "FORM_5" }),
  "gce-o-economics": en("ECONOMICS", { level: "FORM_5" }),
  "gce-o-english-language": en("ENGLISH_LANGUAGE", { level: "FORM_5" }),
  "gce-o-food-nutrition": en("FOOD_NUTRITION", { level: "FORM_5" }),
  "gce-o-french": en("FRENCH", { level: "FORM_5" }),
  "gce-o-geography": en("GEOGRAPHY", { level: "FORM_5" }),
  "gce-o-geology": en("GEOLOGY", { level: "FORM_5" }),
  "gce-o-history": en("HISTORY", { level: "FORM_5" }),
  "gce-o-human-biology": en("HUMAN_BIOLOGY", { level: "FORM_5" }),
  "gce-o-ict": en("ICT", { level: "FORM_5" }),
  "gce-o-literature": en("LITERATURE_ENGLISH", { level: "FORM_5" }),
  "gce-o-logic": en("LOGIC", { level: "FORM_5" }),
  "gce-o-mathematics": en("MATH", { level: "FORM_5" }),
  "gce-o-physics": en("PHYSICS", { level: "FORM_5" }),
  "gce-o-religious-studies": en("RELIGIOUS_STUDIES", { level: "FORM_5" }),

  // ── Anglophone : Lower Sixth ──
  "lower6-biology": en("BIOLOGY", { level: "LOWER_SIXTH" }),
  "lower6-chemistry": en("CHEMISTRY", { level: "LOWER_SIXTH" }),
  "lower6-mathematics": en("PURE_MATH", { level: "LOWER_SIXTH" }),
  "lower6-physics": en("PHYSICS", { level: "LOWER_SIXTH" }),

  // ── Anglophone : Lower et Upper Sixth (GCE A Level) ──
  "gce-a-accounting": en("ACCOUNTING", ...SIXTH),
  "gce-a-biology": en("BIOLOGY", ...SIXTH),
  "gce-a-chemistry": en("CHEMISTRY", ...SIXTH),
  "gce-a-computer-science": en("COMPUTER_SCIENCE", ...SIXTH),
  "gce-a-economics": en("ECONOMICS", ...SIXTH),
  "gce-a-english-language": en("ENGLISH_LANGUAGE", ...SIXTH),
  "gce-a-film-studies": en("CINEMATIC_ART", ...SIXTH),
  "gce-a-french": en("FRENCH", ...SIXTH),
  "gce-a-further-maths": en("FURTHER_MATH", { level: "UPPER_SIXTH" }),
  "gce-a-geography": en("GEOGRAPHY", ...SIXTH),
  "gce-a-geology": en("GEOLOGY", ...SIXTH),
  "gce-a-history-cameroon": en("HISTORY", ...SIXTH),
  "gce-a-history": en("HISTORY", ...SIXTH),
  "gce-a-ict-project": en("ICT", ...SIXTH),
  "gce-a-literature-prose": en("LITERATURE_ENGLISH", ...SIXTH),
  "gce-a-literature": en("LITERATURE_ENGLISH", ...SIXTH),
  "gce-a-mathematics": {
    ...en("PURE_MATH", ...SIXTH),
    chapters: [{ subject: "PURE_MATH" }, { subject: "PURE_MATH_MECH" }, { subject: "PURE_MATH_STAT" }],
    note: "Chapitres répartis comme les épreuves du GCE Board : partie pure, mécanique (0765), statistiques (0770).",
  },
  "gce-a-nutrition": en("FOOD_SCIENCE_NUTRITION", ...SIXTH),
  "gce-a-pg-biology": en("BIOLOGY", ...SIXTH),
  "gce-a-pg-chemistry-organic": en("CHEMISTRY", ...SIXTH),
  "gce-a-pg-chemistry": en("CHEMISTRY", ...SIXTH),
  "gce-a-pg-logic": en("PURE_MATH", ...SIXTH),
  "gce-a-pg-mathematics": en("PURE_MATH", ...SIXTH),
  "gce-a-pg-physics": en("PHYSICS", ...SIXTH),
  "gce-a-philosophy-inference": en("PHILOSOPHY", ...SIXTH),
  "gce-a-philosophy": en("PHILOSOPHY", ...SIXTH),
  "gce-a-physics": en("PHYSICS", ...SIXTH),
  "gce-a-religious-studies": en("RELIGIOUS_STUDIES", ...SIXTH),
};

const TECH = "Enseignement technique (Probatoire et Bac F/G, BT, CAP) : P2 n'a encore ni programme technique, ni classes, ni séries techniques où le rattacher.";
const BTS = "BTS : enseignement supérieur, hors du périmètre CM2 → Terminale.";
const CONCOURS = "Concours d'entrée (écoles, administration, corps en tenue) : hors du périmètre CM2 → Terminale.";

export const OUT_OF_SCOPE: Record<string, string> = {
  ...Object.fromEntries(["tech-bt-math", "tech-industriel", "tech-tertiaire",
    "recon-bt-chi", "recon-bt-eco", "recon-bt-fr", "recon-bt-math", "recon-bt-tech",
    "recon-tech-commun-bureau", "recon-tech-commun-comm", "recon-tech-commun-compta", "recon-tech-commun-ecm", "recon-tech-commun-eco",
    "recon-tech-commun-fr", "recon-tech-commun-math", "recon-tech-commun-phy", "recon-tech-commun-tech"].map((id) => [id, TECH])),
  ...Object.fromEntries(["bts-acc", "bts-cge", "bts-elt", "bts-gl", "bts-glt", "bts-tronc-commun"].map((id) => [id, BTS])),
  ...Object.fromEntries(["concours-admin-culture-generale", "concours-admin-enieg-calcul", "concours-admin-enieg",
    "concours-admin-institutions-droit-economie", "concours-admin-logique", "concours-sci-biologie", "concours-sci-chimie",
    "concours-sci-math", "concours-sci-physique",
    "recon-concours-admin-ang-en", "recon-concours-admin-art", "recon-concours-admin-cg", "recon-concours-admin-ecm",
    "recon-concours-admin-eco", "recon-concours-admin-fr", "recon-concours-admin-logic", "recon-concours-admin-math",
    "recon-concours-admin-phy", "recon-concours-sci-cg", "recon-concours-sci-chi", "recon-concours-sci-info",
    "recon-concours-sci-logic", "recon-concours-sci-svt", "recon-corps-en-tenue-cg", "recon-douanes-tresor-cg",
    "recon-douanes-tresor-ecm", "recon-douanes-tresor-math", "recon-eaux-forets-cg", "recon-eaux-forets-ecm",
    "recon-eaux-forets-svt", "recon-eaux-forets-tech", "recon-enieg-fr", "recon-enieg-math", "recon-ide-cg",
    "recon-ide-chi", "recon-ide-math", "recon-ide-svt"].map((id) => [id, CONCOURS])),
};

/**
 * Listes de matières complètes, lues dans un texte officiel : une matière
 * absente de ces listes n'est pas ajoutée à la carte des matières par un
 * programme non officiel ; le conflit est signalé.
 */
export const CLOSED_LISTS: { curriculum: string; level: string; track?: string; source: string }[] = [
  { curriculum: "CM-FR", level: "TERMINALE", track: "A1", source: "arrêté n° 9482/MINESEC (épreuves du Bac A1)" },
  { curriculum: "CM-FR", level: "TERMINALE", track: "A2", source: "arrêté n° 9482/MINESEC (épreuves du Bac A2)" },
  { curriculum: "CM-EN", level: "FORM_5", source: "GCE Board, liste des matières O Level" },
  { curriculum: "CM-EN", level: "UPPER_SIXTH", source: "GCE Board, liste des matières A Level" },
];

/** Matières que seuls ces programmes font apparaître. */
export const NEW_SUBJECTS = [
  { code: "PCT", name: "Physique, chimie et technologie", nameEn: "Physics, Chemistry and Technology" },
  { code: "HISTOIRE_GEOGRAPHIE", name: "Histoire et géographie", nameEn: "History and Geography" },
];
