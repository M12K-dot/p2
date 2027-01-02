/** Rattache chaque question à une compétence de P2 : vocabulaire, forme du calcul, énoncé commun. */
import type { Loc } from "../arcade";
import { type Competence, estCompetence, lexique, mots, proximite } from "./lexique";
import { REGLES } from "./regles";
import { type Classe, type Matiere, competencesOuvertes } from "./programmes";
import { plat } from "./texte";

export type Candidat = { competence: Competence; score: number };
export type Reconnaissance = {
  /** Meilleures pistes, la première d'abord. */
  candidats: Candidat[];
  /** sur : on rattache ; hesite : l'élève choisit ; inconnu : rien d'assez proche. */
  avis: "sur" | "hesite" | "inconnu";
};

const caches = new Map<string, Map<Competence, number>>();
const ouvertes = (c: Classe, m: Matiere) => {
  const k = `${c.curriculum}/${c.level}/${c.track ?? ""}/${m}`;
  const v = caches.get(k) ?? competencesOuvertes(c, m);
  caches.set(k, v);
  return v;
};

export type Demande = { texte: string; enonce: string; locale: Loc; classe: Classe; matiere: Matiere };

export function reconnaitre(d: Demande): Reconnaissance {
  const q = plat(d.texte), e = plat(d.enonce), t = `${e}\n${q}`, permis = ouvertes(d.classe, d.matiere), lex = lexique(d.locale);
  const regles = new Map<string, number>();
  for (const [c, motif, poids, ou = "q"] of REGLES) if (motif.test(ou === "q" ? q : ou === "e" ? e : t)) {
    // Deux motifs d'une même compétence se confirment sans s'additionner entièrement.
    const avant = regles.get(c) ?? 0;
    regles.set(c, avant < 0 || poids < 0 ? avant + poids : Math.max(avant, poids) + Math.min(avant, poids) * 0.4);
  }
  const mq = mots(d.texte), me = mots(d.enonce);
  const notes: Candidat[] = [];
  for (const [c, ecart] of permis) {
    if (!estCompetence(c)) continue;
    const score = Math.min(proximite(lex, c, mq) * 0.45, 8) + Math.min(proximite(lex, c, me) * 0.06, 3) + (regles.get(c) ?? 0) - Math.min(ecart, 4) * 0.8;
    if (score > 0) notes.push({ competence: c, score: Math.round(score * 100) / 100 });
  }
  notes.sort((a, b) => b.score - a.score);
  const candidats = notes.slice(0, 4), un = candidats[0]?.score ?? 0, deux = candidats[1]?.score ?? 0;
  return { candidats, avis: un < 5 ? "inconnu" : un - deux >= 2.5 ? "sur" : "hesite" };
}
