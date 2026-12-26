/** Lecture complète d'une page en image, la même dans le navigateur et dans les essais. */
import { accorder, motsA } from "./accord";
import { NETTOYAGES, choisir } from "./choix";
import { type Gris, agrandir, dessiner, forces, preparer } from "./image";
import type { Ligne, Mot, lecteur } from "./lecteur";

/** Plus grand côté de la page dessinée, et sa limite pour la mémoire d'un téléphone. */
const COTE = 3400, COTE_MAX = 4600;
/** Tailles auxquelles les formules sont relues : une lecture qui change est à vérifier. */
const TAILLES = [0.88, 0.94, 1.06, 1.14];
/** Sur un téléphone lent, on ne relance pas une relecture qui ferait dépasser cette durée par page, en millisecondes. */
const PATIENCE = 60_000;

export type Source = {
  /** Plus grand côté de l'image d'origine : la taille où rien n'est déformé. */ native: number;
  /** Dessine la page, son plus grand côté à la taille demandée. */ dessin: (cote: number) => Promise<Gris>;
  /** Mots lus sur une page nettoyée. */ mots: (g: Gris) => Promise<Mot[]>;
};

async function passe(s: Source, l: ReturnType<typeof lecteur>, taille: number, durete?: number): Promise<{ lignes: Ligne[]; gris: Gris; w: number }> {
  const cote = Math.min(COTE_MAX, (s.native >= 2400 && s.native <= COTE_MAX ? s.native : COTE) * taille); let g = await s.dessin(cote); const force = forces(g);
  if (force.length) g = await s.dessin(Math.min(COTE_MAX, Math.round(1.5 * cote)));
  let e = preparer(g, force[0], durete);
  // petites lettres : la page est redessinée plus grand, jusqu'à la taille où les signes se distinguent
  if (e.X < 16 && e.taches.length > 50) { g = await s.dessin(Math.min(COTE_MAX, Math.round((cote * 22) / e.X))); e = preparer(g, force[0], durete); }
  const mots = await s.mots(dessiner(e));
  return { gris: e.gris, w: g.w, lignes: accorder([{ k: 1, lignes: l.lignes(e, mots) }, ...TAILLES.map((k, j) => ({ k, lignes: l.lignes(preparer(agrandir(g, k), force[j + 1], durete), motsA(mots, k)) }))]) };
}

/** Lit la page nettoyée de plusieurs façons, et garde pour chaque ligne la lecture la plus vraisemblable. Une relecture qui échoue, faute de mémoire, est ignorée. */
export async function lirePage(s: Source, l: ReturnType<typeof lecteur>, score: (ligne: string) => number, heure: () => number = Date.now): Promise<{ lignes: Ligne[]; gris: Gris }> {
  const debut = heure(), base = await passe(s, l, 1), duree = heure() - debut, lectures = [{ k: 1, lignes: base.lignes }];
  for (const { durete, k } of NETTOYAGES) { if (heure() - debut + duree > PATIENCE) break; try { const p = await passe(s, l, k, durete); lectures.push({ k: p.w / base.w, lignes: p.lignes }); } catch { break; } }
  return { lignes: choisir(lectures, score), gris: base.gris };
}
