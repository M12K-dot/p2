/** Compétences ouvertes par classe et matière, lues dans les chapitres publiés de P2. */
import { ARCADE_CHAPTERS, SCIENCE_CHAPTERS } from "../arcade-content";
import { baseOfKey } from "../arcade";
import type { Competence } from "./lexique";

/** Sans les jeux de préparation au CEP, que le lecteur d'épreuves ne connaît pas. */
const CHAPITRES = [...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS.filter((c) => c.level !== "CM2" && c.level !== "CLASS_6")];

export type Classe = { curriculum: string; level: string; track: string | null };
export type Matiere = "MATH" | "PHYSICS" | "CHEMISTRY" | "PCT";

/** Classes d'un même parcours, de la plus jeune à la plus avancée. */
const PARCOURS: Record<string, readonly string[]> = {
  "CM-FR": ["CM2", "SIXIEME", "CINQUIEME", "QUATRIEME", "TROISIEME", "SECONDE", "PREMIERE", "TERMINALE"],
  "CM-EN": ["CLASS_6", "FORM_1", "FORM_2", "FORM_3", "FORM_4", "FORM_5", "LOWER_SIXTH", "UPPER_SIXTH"],
};
const MATHS = new Set(["MATH", "ADD_MATH", "PURE_MATH", "FURTHER_MATH", "PURE_MATH_MECH", "PURE_MATH_STAT"]);
const memeMatiere = (m: Matiere, sujet: string) =>
  m === "MATH" ? MATHS.has(sujet) : m === "PCT" ? !MATHS.has(sujet) : sujet === m || sujet === "PCT";

/** Matières enseignées dans la classe, telles que les chapitres publiés de P2 les nomment : PCT au collège, physique et chimie ensuite. */
export function matieresDe(cl: Classe): Matiere[] {
  const vues = new Set(CHAPITRES.filter((c) => c.curriculum === cl.curriculum && c.level === cl.level && (!cl.track || !c.tracks.length || (c.tracks as readonly string[]).includes(cl.track))).map((c) => (MATHS.has(c.subject) ? "MATH" : c.subject)));
  return (["MATH", "PHYSICS", "CHEMISTRY", "PCT"] as const).filter((m) => vues.has(m));
}

/** Compétence → nombre de classes d'écart (0 : au programme de l'élève). */
export function competencesOuvertes(cl: Classe, m: Matiere): Map<Competence, number> {
  const p = PARCOURS[cl.curriculum] ?? [cl.level], ici = Math.max(0, p.indexOf(cl.level)), out = new Map<Competence, number>();
  for (const c of CHAPITRES) {
    if (c.curriculum !== cl.curriculum || !memeMatiere(m, c.subject)) continue;
    const rang = p.indexOf(c.level), ecart = ici - (rang < 0 ? 0 : rang);
    if (c.level !== cl.level && (rang < 0 || ecart < 0)) continue;
    if (ecart === 0 && cl.track && c.tracks.length && !(c.tracks as readonly string[]).includes(cl.track)) continue;
    for (const e of [...c.pool, ...c.lessons.flatMap((l) => l.exercises)]) {
      const nom = (baseOfKey(e.generator) ?? e.generator.replace(/\.(fr|en)\.v1$/, "")) as Competence;
      if (!(out.get(nom)! <= ecart)) out.set(nom, ecart);
    }
  }
  return out;
}
