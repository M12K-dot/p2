/** Former un élève à partir de son épreuve : découpe, reconnaissance, corrigé. Aucun service extérieur. */
import type { Loc } from "../arcade";
import { CONSIGNE, type QuestionLue, decouper } from "./decoupe";
import type { Competence } from "./lexique";
import type { Classe, Matiere } from "./programmes";
import { type Candidat, type Reconnaissance, reconnaitre } from "./reconnaitre";
import { type Corrige, resoudre } from "./resoudre";
import { plat } from "./texte";

export { decouper, type QuestionLue } from "./decoupe";
export { type Competence, estCompetence, estScience, nomCompetence } from "./lexique";
export { type Classe, type Matiere, competencesOuvertes, matieresDe } from "./programmes";
export { type Candidat, type Reconnaissance, reconnaitre } from "./reconnaitre";
export { type Corrige, resoudre } from "./resoudre";
export { MAX_TEXTE, propre } from "./texte";
export { type Exemple, type Methode, exempleProche, generateursProches, methode } from "./methode";

export type QuestionAnalysee = QuestionLue & { avis: Reconnaissance["avis"]; candidats: Candidat[]; corrige: Corrige | null };

export function analyserQuestions(qs: readonly QuestionLue[], d: { locale: Loc; classe: Classe; matiere: Matiere }): QuestionAnalysee[] {
  const faits: (Corrige | null)[] = [];
  return qs.map((q0, i) => {
    // « Résoudre dans ℝ : » puis « a) (2x − 7)(x + 4) = 0 » : la consigne appartient à la question.
    const der = q0.enonce.split("\n").pop() ?? "", q = q0, dit = !CONSIGNE.test(plat(q.texte)) && der.length < 140 && CONSIGNE.test(plat(der)) ? `${der} ${q.texte}` : q.texte;
    const memes = qs.slice(0, i).map((x, k) => ({ x, c: faits[k] })).filter(({ x }) => x.exercice === q.exercice);
    // Les résultats déjà trouvés servent aux questions suivantes : « R = 4 700 Ω », puis la tension à ses bornes.
    // Seules les questions qui partagent le même énoncé parlent de la même situation.
    const soeurs = memes.filter(({ x }) => x.enonce === q.enonce), avant = soeurs.map(({ x }) => x.texte), resultats = soeurs.filter(({ c }) => c && !c.partiel).map(({ c }) => c!.reponse.replace(/≈/g, "=")).join("\n");
    const corrige = resoudre({ texte: dit, enonce: q.enonce, avant, resultats, locale: d.locale, matiere: d.matiere, level: d.classe.level });
    faits.push(corrige);
    const r = reconnaitre({ texte: dit, enonce: q.enonce, locale: d.locale, classe: d.classe, matiere: d.matiere });
    if (!corrige) return { ...q, ...r, corrige };
    // Le calcul effectué dit de quelle leçon il s'agit : c'est l'indice le plus sûr.
    const c: Competence = corrige.competence, deja = r.candidats.find((x) => x.competence === c);
    const candidats = [{ competence: c, score: (deja?.score ?? 0) + 12 }, ...r.candidats.filter((x) => x.competence !== c)].slice(0, 4);
    return { ...q, avis: "sur" as const, candidats, corrige };
  });
}
export const analyser = (texte: string, d: { locale: Loc; classe: Classe; matiere: Matiere }): QuestionAnalysee[] => analyserQuestions(decouper(texte), d);
