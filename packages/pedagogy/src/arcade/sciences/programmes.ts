/** Lecture des programmes de physique et de chimie, et des leçons du CM2 pour le CEP, écrits en texte : une leçon par ligne. */
import { SCIENCES, type ScienceName } from "./index";
import { FSLC } from "./cep/fslc";
import { SECONDAIRE } from "./secondaire";
import { LETTRES } from "./cep/lettres";
import { PROGRAMMES_CEP } from "./programmes-cep";
import { PROGRAMMES_EN } from "./programmes-en";
import { PROGRAMMES_FR } from "./programmes-fr";
import { PROGRAMMES_FSLC } from "./programmes-fslc";
import { PROGRAMMES_TECH } from "./programmes-tech";

/** `id` : rang de la leçon dans la liste officielle, ou code Prépa CM ; plusieurs, séparés par +, quand un même jeu sert deux leçons. */
export type SciLesson = { id: string; gens: readonly ScienceName[]; title: string };
export type SciClass = { curriculum: string; level: string; subject: string; tracks: readonly string[]; chapters: { title: string; lessons: SciLesson[]; late?: boolean }[] };

const isName = (s: string): s is ScienceName => Object.hasOwn(SCIENCES, s);
/**
 * `@ programme classe matière séries` ouvre une classe, `# titre` un chapitre,
 * puis `numéro jeu,jeu = titre` une leçon. `#+ titre` : chapitre ajouté après coup ;
 * les épreuves blanches et le combat final, déjà en ligne, n'en tiennent pas compte. Une ligne mal écrite arrête tout.
 */
export function readProgrammes(text: string): SciClass[] {
  const out: SciClass[] = [];
  for (const row of text.split("\n").filter(Boolean)) {
    const head = /^@ (\S+) (\S+) (\S+) (\S+)$/.exec(row), lesson = /^(\S+) (\S+) = (.+)$/.exec(row), c = out.at(-1), ch = c?.chapters.at(-1);
    if (head) out.push({ curriculum: head[1]!, level: head[2]!, subject: head[3]!, tracks: head[4] === "-" ? [] : head[4]!.split(","), chapters: [] });
    else if (row.startsWith("# ") && c) c.chapters.push({ title: row.slice(2), lessons: [] });
    else if (row.startsWith("#+ ") && c) c.chapters.push({ title: row.slice(3), lessons: [], late: true });
    else if (lesson && ch) {
      const gens = lesson[2]!.split(","), bad = gens.filter((g) => !isName(g));
      if (bad.length) throw new Error(`Jeu inconnu : ${bad.join(", ")} (${row})`);
      ch.lessons.push({ id: lesson[1]!, gens: gens as ScienceName[], title: lesson[3]! });
    } else throw new Error(`Ligne illisible : ${row}`);
  }
  return out;
}
export const PROGRAMMES: readonly SciClass[] = [PROGRAMMES_FR, PROGRAMMES_EN, PROGRAMMES_TECH, PROGRAMMES_CEP, ...LETTRES.map((x) => x.programme), PROGRAMMES_FSLC, ...FSLC.map((x) => x.programme), ...SECONDAIRE.map((x) => x.programme)].flatMap(readProgrammes);
