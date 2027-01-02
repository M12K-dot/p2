/** Les fichiers 3D de L'Académie des Sceaux. */
import type { Fiche } from "../fiche";
import { ombres, type Jeu } from "../paquet";
import { BOUGIES, CLARTE, VEILLEUSES, crypte, cuitCrypte } from "./crypte";
import { eleves } from "./eleves";
import { FLEAUX } from "./fleaux";
import { sceaux } from "./sceaux";
import { eclaire, lampeDuJeu } from "../lumiere";
import { cour, jeuCartes, jeuCour, jeuDomaine, jeuTechniques, salleCartes, terrasse, vides, type LieuCuit } from "./lieux-1";
import { jeuColonies, nues } from "./lieux-4";
import { beffroi, foret, gorge, jeuCloche, jeuForet, jeuPont, jeuSalle, salleArmes } from "./lieux-3";
import { belvedere, galerie, jeuBreches, jeuEclair, jeuMiroirs, jeuPorte, jeuReliques, porte, reliquaire, toits } from "./lieux-2";

/** Cuit un lieu. `RAYONS=40` pour un brouillon. */
const lieu = (f: () => LieuCuit): Fiche => () => { const x = f(), r = Number(process.env.RAYONS ?? 150); ombres(x.jeu, 0.9, null, Math.min(96, r)); const c = x.peintes ?? {}; eclaire(x.jeu, [lampeDuJeu(x.lampe), ...x.lampes], r, { sol: () => c.sol ?? "#182426", mur: () => c.mur ?? "#1c3034", toile: () => c.toile ?? "#888888" }); return { jeu: x.jeu, plus: { lampe: x.lampe, ...x.plus } }; };
const objets = (f: () => Jeu): Fiche => () => { const j = f(); ombres(j, 0.3, null, 80); return { jeu: j }; };

export const FICHES: Record<string, Fiche> = {
  crypte: () => { const j = crypte(); const r = Number(process.env.RAYONS ?? 240); ombres(j, 0.9, null, Math.min(128, r)); cuitCrypte(j, r); return { jeu: j, plus: { lampe: CLARTE, bougies: BOUGIES, veilleuses: VEILLEUSES } }; },
  eleves: () => { const j = eleves(); ombres(j, 0.3, null, 160); return { jeu: j }; },
  sceaux: () => { const j = sceaux(); ombres(j, 0.25, null, 96); return { jeu: j }; },
  "cour": lieu(cour), "jeu-cour": objets(jeuCour), "salle-cartes": lieu(salleCartes), "jeu-cartes": objets(jeuCartes),
  "terrasse": lieu(terrasse), "jeu-techniques": objets(jeuTechniques), "vide": lieu(vides), "jeu-domaine": objets(jeuDomaine),
  "porte": lieu(porte), "jeu-porte": objets(jeuPorte), "reliquaire": lieu(reliquaire), "jeu-reliques": objets(jeuReliques), "toits": lieu(toits), "jeu-eclair": objets(jeuEclair),
  "galerie": lieu(galerie), "jeu-miroirs": objets(jeuMiroirs), "belvedere": lieu(belvedere), "jeu-breches": objets(jeuBreches),
  "gorge": lieu(gorge), "jeu-pont": objets(jeuPont), "salle-armes": lieu(salleArmes), "jeu-salle": objets(jeuSalle), "foret": lieu(foret), "jeu-foret": objets(jeuForet), "beffroi": lieu(beffroi), "jeu-cloche": objets(jeuCloche), "nues": lieu(nues), "jeu-colonies": objets(jeuColonies),
  ...Object.fromEntries(Object.entries(FLEAUX).map(([k, f]) => [`fleau-${k}`, (): ReturnType<Fiche> => { const { jeu, plus } = f(); ombres(jeu, 0.9, null, 160); return { jeu, plus }; }])),
};
