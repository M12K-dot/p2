/**
 * Référentiel Cameroun : programmes, classes (CM2/Class 6 → Terminale/Upper
 * Sixth), séries et filières, carte des matières.
 *
 * Règle : chaque ligne porte sa source. VERIFIED = lue dans un texte officiel
 * (MINESEC, GCE Board, texte réglementaire). UNVERIFIED = source tierce ou
 * article de presse, à confirmer. Ce qui n'a pas de source n'est pas saisi :
 * une case vide vaut mieux qu'une matière inventée.
 */
import type { ContentStatus, EducationBranch, SchoolCycle, SourceStatus, TrackKind } from "../../src/index";

export const SOURCES = {
  IQAS: "Gouvernement de l'Alberta, IQAS Education Guide – Cameroon, mai 2025 (structure du système, examens, séries)",
  CT_2022: "Cameroon Tribune, 25 mars 2022 : arrêté MINESEC du 17 mars 2022 (série E), séries du Bac ESG",
  MINESEC_PROG_MATH: "MINESEC, Inspection de pédagogie (sciences), National Harmonised Progression Sheets – Mathematics, 2024-2025",
  GCE_O: "GCE Board, page officielle « GCE Ordinary Level » (camgceb.org), liste des matières et codes",
  GCE_A: "GCE Board, page officielle « GCE Advanced Level » (camgceb.org), liste des matières et codes",
  GCE_CINEMA: "GCE Board, camgceb.org, publication du 13 octobre 2025 : syllabus 0736 Cinematic Art",
  ARRETE_9482: "Arrêté n° 9482/MINESEC du 17 mars 2022 relatif à la nature et à la définition des épreuves du Baccalauréat ESG (extrait lu : séries A1 et A2)",
  EXAMGRADECALC: "examgradecalc.com, « Coefficient bac Cameroun » (site tiers, cite l'arrêté MINESEC du 17 mars 2022) : séries A4, C, D, E, TI",
} as const;

type Src = { sourceRef: string; sourceStatus: SourceStatus };
const verified = (sourceRef: string): Src => ({ sourceRef, sourceStatus: "VERIFIED" });
const unverified = (sourceRef: string): Src => ({ sourceRef, sourceStatus: "UNVERIFIED" });

export type LevelDef = { code: string; name: string; order: number; cycle?: SchoolCycle; examCode?: string };
export type TrackDef = { code: string; name: string; kind: TrackKind; order: number; description?: string; levels: string[] } & Src;
export type OfferingDef = { level: string; track?: string; subject: string; examSubjectCode?: string; coefficient?: number; notes?: string } & Src;
export type CurriculumDef = {
  code: string; name: string; language: "fr" | "en"; subsystem: "FRANCOPHONE" | "ANGLOPHONE";
  levels: LevelDef[]; tracks: TrackDef[]; offerings: OfferingDef[];
  branch?: EducationBranch;
  /** Statut à la création ; IN_REVIEW = absent de l'inscription. */
  status?: ContentStatus;
};

/** Matières : code stable, nom français, nom anglais. */
export const SUBJECTS: { code: string; name: string; nameEn: string }[] = [
  { code: "MATH", name: "Mathématiques", nameEn: "Mathematics" },
  { code: "ADD_MATH", name: "Mathématiques additionnelles", nameEn: "Additional Mathematics" },
  { code: "PURE_MATH", name: "Mathématiques pures", nameEn: "Pure Mathematics" },
  { code: "PURE_MATH_MECH", name: "Mathématiques pures et mécanique", nameEn: "Pure Mathematics with Mechanics" },
  { code: "PURE_MATH_STAT", name: "Mathématiques pures et statistiques", nameEn: "Pure Mathematics with Statistics" },
  { code: "FURTHER_MATH", name: "Mathématiques approfondies", nameEn: "Further Mathematics" },
  { code: "PHYSICS", name: "Physique", nameEn: "Physics" },
  { code: "CHEMISTRY", name: "Chimie", nameEn: "Chemistry" },
  { code: "SVTEEHB", name: "Sciences de la vie et de la Terre, éducation à l'environnement, hygiène et biotechnologie", nameEn: "Life and Earth Sciences (SVTEEHB)" },
  { code: "BIOLOGY", name: "Biologie", nameEn: "Biology" },
  { code: "HUMAN_BIOLOGY", name: "Biologie humaine", nameEn: "Human Biology" },
  { code: "GEOLOGY", name: "Géologie", nameEn: "Geology" },
  { code: "SCIENCES", name: "Sciences", nameEn: "Science" },
  { code: "COMPUTER_SCIENCE", name: "Informatique", nameEn: "Computer Science" },
  { code: "ICT", name: "Technologies de l'information et de la communication", nameEn: "Information and Communication Technology" },
  { code: "INFO_SYSTEMS", name: "Systèmes d'information", nameEn: "Information Systems" },
  { code: "PROGRAMMING", name: "Programmation", nameEn: "Programming" },
  { code: "NETWORKS_SECURITY", name: "Réseaux, Internet et sécurité informatique", nameEn: "Networks, Internet and Computer Security" },
  { code: "PRACTICAL_COMPUTING", name: "Travaux pratiques d'informatique", nameEn: "Practical Computing" },
  { code: "MECH_DRAWING_TECH", name: "Dessin et technologie des systèmes mécaniques", nameEn: "Mechanical Systems Drawing and Technology" },
  { code: "MECH_MANUFACTURING", name: "Fabrication mécanique", nameEn: "Mechanical Parts Manufacturing" },
  { code: "LANGUE_FRANCAISE", name: "Langue française", nameEn: "French Language (francophone subsystem)" },
  { code: "LITTERATURE", name: "Littérature ou culture générale", nameEn: "Literature or General Culture" },
  { code: "FRENCH", name: "Français (sous-système anglophone)", nameEn: "French" },
  { code: "SBE_FRENCH", name: "Français, éducation bilingue spéciale", nameEn: "Special Bilingual Education French" },
  { code: "ANGLAIS", name: "Anglais (sous-système francophone)", nameEn: "English (francophone subsystem)" },
  { code: "ENGLISH_LANGUAGE", name: "Langue anglaise", nameEn: "English Language" },
  { code: "LITERATURE_ENGLISH", name: "Littérature anglaise", nameEn: "Literature in English" },
  { code: "LV2", name: "Langue vivante II", nameEn: "Second Modern Language" },
  { code: "LATIN", name: "Latin", nameEn: "Latin" },
  { code: "GREC", name: "Grec", nameEn: "Greek" },
  { code: "PHILOSOPHY", name: "Philosophie", nameEn: "Philosophy" },
  { code: "LOGIC", name: "Logique", nameEn: "Logic" },
  { code: "HISTORY", name: "Histoire", nameEn: "History" },
  { code: "GEOGRAPHY", name: "Géographie", nameEn: "Geography" },
  { code: "ECM", name: "Éducation à la citoyenneté et à la morale", nameEn: "Citizenship and Moral Education" },
  { code: "CITIZENSHIP", name: "Éducation à la citoyenneté", nameEn: "Citizenship Education" },
  { code: "EPS", name: "Éducation physique et sportive", nameEn: "Physical Education and Sport" },
  { code: "LANGUES_NATIONALES", name: "Langues nationales", nameEn: "National Languages" },
  { code: "CULTURES_NATIONALES", name: "Cultures nationales", nameEn: "National Cultures" },
  { code: "EDUCATION_ARTISTIQUE", name: "Éducation artistique", nameEn: "Art Education" },
  { code: "CINEMATIC_ART", name: "Art cinématographique", nameEn: "Cinematic Art" },
  { code: "RELIGIOUS_STUDIES", name: "Études religieuses", nameEn: "Religious Studies" },
  { code: "ECONOMICS", name: "Économie", nameEn: "Economics" },
  { code: "ACCOUNTING", name: "Comptabilité", nameEn: "Accounting" },
  { code: "COMMERCE", name: "Commerce", nameEn: "Commerce" },
  { code: "FOOD_NUTRITION", name: "Alimentation et nutrition", nameEn: "Food and Nutrition" },
  { code: "FOOD_SCIENCE_NUTRITION", name: "Sciences de l'alimentation et nutrition", nameEn: "Food Science and Nutrition" },
];

// ───────────────────────────── Francophone ─────────────────────────────

const FR_SERIES: { code: string; name: string; description?: string; src: Src }[] = [
  { code: "A1", name: "Série A1", description: "Lettres, latin et grec", src: verified(SOURCES.ARRETE_9482) },
  { code: "A2", name: "Série A2", description: "Lettres, latin et langue vivante II", src: verified(SOURCES.ARRETE_9482) },
  { code: "A3", name: "Série A3", description: "Lettres, latin", src: verified(SOURCES.ARRETE_9482) },
  { code: "A4", name: "Série A4", src: unverified(SOURCES.CT_2022) },
  { code: "A5", name: "Série A5", src: unverified(SOURCES.CT_2022) },
  { code: "ABI", name: "Série ABI", description: "A4 bilingue", src: unverified(SOURCES.CT_2022) },
  { code: "B", name: "Série B", src: unverified(SOURCES.IQAS) },
  { code: "C", name: "Série C", src: unverified(SOURCES.CT_2022) },
  { code: "D", name: "Série D", src: unverified(SOURCES.CT_2022) },
  { code: "E", name: "Série E", description: "Mathématiques et techniques", src: unverified(SOURCES.CT_2022) },
  { code: "TI", name: "Série TI", src: unverified(SOURCES.CT_2022) },
  { code: "AC", name: "Série AC", description: "Arts cinématographiques (certains établissements, depuis 2019)", src: unverified(SOURCES.CT_2022) },
  { code: "SH", name: "Série SH", description: "Sciences humaines (certains établissements, depuis 2019)", src: unverified(SOURCES.CT_2022) },
];

// Coefficients du Bac ESG. A1, A2 : lus dans l'arrêté. A4, C, D, E, TI : site tiers.
type Coef = [subject: string, coefficient: number, notes?: string];
const BAC_A1: Coef[] = [
  ["LATIN", 3], ["GREC", 3], ["LITTERATURE", 3], ["LANGUE_FRANCAISE", 2], ["PHILOSOPHY", 3], ["ANGLAIS", 4],
  ["COMPUTER_SCIENCE", 2], ["ECM", 2], ["EPS", 2, "épreuve théorique"], ["HISTORY", 2], ["GEOGRAPHY", 2], ["SCIENCES", 1],
  ["LANGUES_NATIONALES", 1], ["EDUCATION_ARTISTIQUE", 1], ["CULTURES_NATIONALES", 1],
];
const BAC_A2: Coef[] = BAC_A1.map(([s, c, n]): Coef => (s === "GREC" ? ["LV2", 3] : [s, c, n]));
const BAC_A4: Coef[] = [
  ["MATH", 2], ["COMPUTER_SCIENCE", 2], ["LITTERATURE", 3], ["LANGUE_FRANCAISE", 2], ["ANGLAIS", 4], ["PHILOSOPHY", 4], ["GEOGRAPHY", 2],
  ["ECM", 2], ["EPS", 2], ["LV2", 3], ["HISTORY", 2], ["SCIENCES", 1], ["CULTURES_NATIONALES", 1], ["EDUCATION_ARTISTIQUE", 1], ["LANGUES_NATIONALES", 1],
];
const BAC_C: Coef[] = [
  ["MATH", 7], ["PHYSICS", 4, "théorie 3, pratique 1"], ["CHEMISTRY", 2, "théorie 1,5, pratique 0,5"], ["SVTEEHB", 2], ["COMPUTER_SCIENCE", 2],
  ["LITTERATURE", 2], ["LANGUE_FRANCAISE", 1], ["ANGLAIS", 3], ["PHILOSOPHY", 2], ["GEOGRAPHY", 1], ["ECM", 2], ["EPS", 2],
];
const BAC_D: Coef[] = [
  ["MATH", 4], ["SVTEEHB", 6, "théorie 4, pratique 2"], ["CHEMISTRY", 2, "théorie 1,5, pratique 0,5"], ["PHYSICS", 2], ["COMPUTER_SCIENCE", 2],
  ["LITTERATURE", 2], ["LANGUE_FRANCAISE", 1], ["ANGLAIS", 3], ["PHILOSOPHY", 2], ["GEOGRAPHY", 1], ["ECM", 2], ["EPS", 2],
];
const BAC_E: Coef[] = [
  ["MATH", 6], ["PHYSICS", 3], ["CHEMISTRY", 2], ["MECH_DRAWING_TECH", 6], ["MECH_MANUFACTURING", 4], ["COMPUTER_SCIENCE", 2],
  ["LITTERATURE", 2], ["LANGUE_FRANCAISE", 1], ["ANGLAIS", 3], ["PHILOSOPHY", 2], ["ECM", 1], ["EPS", 2],
];
const BAC_TI: Coef[] = [
  ["MATH", 4], ["PHYSICS", 2], ["CHEMISTRY", 2], ["SVTEEHB", 2], ["INFO_SYSTEMS", 3], ["PROGRAMMING", 3], ["NETWORKS_SECURITY", 2],
  ["PRACTICAL_COMPUTING", 2], ["LITTERATURE", 2], ["LANGUE_FRANCAISE", 1], ["ANGLAIS", 3], ["PHILOSOPHY", 2], ["GEOGRAPHY", 2], ["ECM", 2], ["EPS", 2],
];

const bac = (track: string, rows: Coef[], src: Src): OfferingDef[] =>
  rows.map(([subject, coefficient, notes]) => ({ level: "TERMINALE", track, subject, coefficient, notes, ...src }));

export const CM_FR: CurriculumDef = {
  code: "CM-FR",
  name: "Enseignement général francophone (Cameroun)",
  language: "fr",
  subsystem: "FRANCOPHONE",
  levels: [
    { code: "CM2", name: "CM2", order: 1, cycle: "PRIMARY", examCode: "CEP" },
    { code: "SIXIEME", name: "Sixième", order: 2, cycle: "LOWER_SECONDARY" },
    { code: "CINQUIEME", name: "Cinquième", order: 3, cycle: "LOWER_SECONDARY" },
    { code: "QUATRIEME", name: "Quatrième", order: 4, cycle: "LOWER_SECONDARY" },
    { code: "TROISIEME", name: "Troisième", order: 5, cycle: "LOWER_SECONDARY", examCode: "BEPC" },
    { code: "SECONDE", name: "Seconde", order: 6, cycle: "UPPER_SECONDARY" },
    { code: "PREMIERE", name: "Première", order: 7, cycle: "UPPER_SECONDARY", examCode: "PROBATOIRE" },
    { code: "TERMINALE", name: "Terminale", order: 8, cycle: "UPPER_SECONDARY", examCode: "BAC" },
  ],
  // Séries rattachées à la Première et à la Terminale (examens Probatoire et Bac).
  // Les séries ouvertes en Seconde ne sont pas saisies faute de source.
  tracks: FR_SERIES.map((t, i) => ({
    code: t.code, name: t.name, kind: "SERIES", order: i + 1, description: t.description,
    levels: ["PREMIERE", "TERMINALE"], ...t.src,
  })),
  offerings: [
    ...bac("A1", BAC_A1, verified(SOURCES.ARRETE_9482)),
    ...bac("A2", BAC_A2, verified(SOURCES.ARRETE_9482)),
    ...bac("A4", BAC_A4, unverified(SOURCES.EXAMGRADECALC)),
    ...bac("C", BAC_C, unverified(SOURCES.EXAMGRADECALC)),
    ...bac("D", BAC_D, unverified(SOURCES.EXAMGRADECALC)),
    ...bac("E", BAC_E, unverified(SOURCES.EXAMGRADECALC)),
    ...bac("TI", BAC_TI, unverified(SOURCES.EXAMGRADECALC)),
  ],
};

// ───────────────────────────── Anglophone ─────────────────────────────

const GCE_O: [code: string, subject: string][] = [
  ["0505", "ACCOUNTING"], ["0510", "BIOLOGY"], ["0515", "CHEMISTRY"], ["0520", "COMMERCE"], ["0525", "ECONOMICS"],
  ["0530", "ENGLISH_LANGUAGE"], ["0535", "LITERATURE_ENGLISH"], ["0540", "FOOD_NUTRITION"], ["0545", "FRENCH"], ["0546", "SBE_FRENCH"],
  ["0550", "GEOGRAPHY"], ["0555", "GEOLOGY"], ["0560", "HISTORY"], ["0562", "CITIZENSHIP"], ["0565", "HUMAN_BIOLOGY"],
  ["0570", "MATH"], ["0575", "ADD_MATH"], ["0580", "PHYSICS"], ["0585", "RELIGIOUS_STUDIES"], ["0590", "LOGIC"], ["0595", "COMPUTER_SCIENCE"],
];
const GCE_A: [code: string, subject: string][] = [
  ["0705", "ACCOUNTING"], ["0710", "BIOLOGY"], ["0715", "CHEMISTRY"], ["0725", "ECONOMICS"], ["0730", "ENGLISH_LANGUAGE"],
  ["0735", "LITERATURE_ENGLISH"], ["0740", "FOOD_SCIENCE_NUTRITION"], ["0745", "FRENCH"], ["0746", "SBE_FRENCH"], ["0750", "GEOGRAPHY"],
  ["0755", "GEOLOGY"], ["0760", "HISTORY"], ["0765", "PURE_MATH_MECH"], ["0770", "PURE_MATH_STAT"], ["0775", "FURTHER_MATH"],
  ["0780", "PHYSICS"], ["0785", "RELIGIOUS_STUDIES"], ["0790", "PHILOSOPHY"], ["0795", "COMPUTER_SCIENCE"], ["0796", "ICT"],
];

const progMath = (level: string, subject: string): OfferingDef => ({ level, subject, ...verified(SOURCES.MINESEC_PROG_MATH) });

export const CM_EN: CurriculumDef = {
  code: "CM-EN",
  name: "Anglophone general education (Cameroon)",
  language: "en",
  subsystem: "ANGLOPHONE",
  levels: [
    { code: "CLASS_6", name: "Class 6", order: 1, cycle: "PRIMARY", examCode: "FSLC" },
    { code: "FORM_1", name: "Form 1", order: 2, cycle: "LOWER_SECONDARY" },
    { code: "FORM_2", name: "Form 2", order: 3, cycle: "LOWER_SECONDARY" },
    { code: "FORM_3", name: "Form 3", order: 4, cycle: "LOWER_SECONDARY" },
    { code: "FORM_4", name: "Form 4", order: 5, cycle: "LOWER_SECONDARY" },
    { code: "FORM_5", name: "Form 5", order: 6, cycle: "LOWER_SECONDARY", examCode: "GCE_O" },
    { code: "LOWER_SIXTH", name: "Lower Sixth", order: 7, cycle: "UPPER_SECONDARY" },
    { code: "UPPER_SIXTH", name: "Upper Sixth", order: 8, cycle: "UPPER_SECONDARY", examCode: "GCE_A" },
  ],
  tracks: [
    ...[1, 2, 3, 4, 5].map((n): TrackDef => ({ code: `A${n}`, name: `Arts A${n}`, kind: "STREAM", order: n, levels: ["LOWER_SIXTH", "UPPER_SIXTH"], ...unverified(SOURCES.IQAS) })),
    ...[1, 2, 3, 4, 5].map((n): TrackDef => ({ code: `S${n}`, name: `Science S${n}`, kind: "STREAM", order: 5 + n, levels: ["LOWER_SIXTH", "UPPER_SIXTH"], ...unverified(SOURCES.IQAS) })),
  ],
  offerings: [
    progMath("FORM_1", "MATH"), progMath("FORM_2", "MATH"), progMath("FORM_3", "MATH"),
    progMath("FORM_4", "MATH"), progMath("FORM_4", "ADD_MATH"),
    progMath("LOWER_SIXTH", "PURE_MATH"), progMath("LOWER_SIXTH", "FURTHER_MATH"),
    ...GCE_O.map(([examSubjectCode, subject]): OfferingDef => ({ level: "FORM_5", subject, examSubjectCode, ...verified(SOURCES.GCE_O) })),
    ...GCE_A.map(([examSubjectCode, subject]): OfferingDef => ({ level: "UPPER_SIXTH", subject, examSubjectCode, ...verified(SOURCES.GCE_A) })),
    { level: "UPPER_SIXTH", subject: "CINEMATIC_ART", examSubjectCode: "0736", ...verified(SOURCES.GCE_CINEMA) },
  ],
};

export const CURRICULA: CurriculumDef[] = [CM_FR, CM_EN];

// ─────────────── Programmes hors enseignement général (Prépa CM) ───────────────
// Créés pour rattacher les programmes techniques, BTS et concours repris de
// Prépa CM. Classes nommées d'après les examens cités par ces programmes, sans
// série ni filière (aucune source). Créés au statut IN_REVIEW, donc absents de
// l'inscription ; en production, `ouverture-au-deploiement.ts` les publie avec
// leurs chapitres (accord de maek du 25 déc. 2026). Une classe sans chapitre
// publié (CONCOURS_LICENCE) reste cachée : apps/web/src/server/classes-ouvertes.ts.

export const CM_TECH: CurriculumDef = {
  code: "CM-TECH",
  name: "Enseignement technique francophone (Cameroun)",
  language: "fr",
  subsystem: "FRANCOPHONE",
  branch: "TECHNICAL",
  status: "IN_REVIEW",
  levels: [
    { code: "CAP", name: "CAP", order: 1, cycle: "LOWER_SECONDARY", examCode: "CAP" },
    { code: "PREMIERE_TECH", name: "Première technique", order: 2, cycle: "UPPER_SECONDARY", examCode: "PROBATOIRE_TECH" },
    { code: "TERMINALE_TECH", name: "Terminale technique", order: 3, cycle: "UPPER_SECONDARY", examCode: "BAC_TECH" },
    { code: "BT", name: "Brevet de technicien", order: 4, cycle: "UPPER_SECONDARY", examCode: "BT" },
  ],
  tracks: [],
  offerings: [],
};

export const CM_BTS: CurriculumDef = {
  code: "CM-BTS",
  name: "Brevet de technicien supérieur (Cameroun)",
  language: "fr",
  subsystem: "FRANCOPHONE",
  branch: "TECHNICAL",
  status: "IN_REVIEW",
  levels: [
    { code: "BTS_1", name: "BTS 1re année", order: 1 },
    { code: "BTS_2", name: "BTS 2e année", order: 2, examCode: "BTS" },
  ],
  tracks: [],
  offerings: [],
};

export const CM_CONCOURS: CurriculumDef = {
  code: "CM-CONCOURS",
  name: "Concours d'entrée (Cameroun)",
  language: "fr",
  subsystem: "FRANCOPHONE",
  status: "IN_REVIEW",
  levels: [
    { code: "CONCOURS_BEPC", name: "Concours niveau BEPC", order: 1 },
    { code: "CONCOURS_BAC", name: "Concours niveau Bac", order: 2 },
    { code: "CONCOURS_LICENCE", name: "Concours niveau licence", order: 3 },
  ],
  tracks: [],
  offerings: [],
};

export const PROGRAMME_CURRICULA: CurriculumDef[] = [CM_TECH, CM_BTS, CM_CONCOURS];
