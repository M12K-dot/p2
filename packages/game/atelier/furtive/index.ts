import { LAMPE as LAMPE_ECOLE, cuitEcole, ecole, poudre } from "./assaut";
import { LAMPE as LAMPE_COULOIR, butin, couloir, cuitCouloir } from "./vol";
import { LAMPE as LAMPE_CONSEIL, cuitConseil, escrime, salleConseil } from "./conseil";
/** Les fichiers 3D de La Classe Furtive. */
import type { Fiche } from "../fiche";
import { ombres } from "../paquet";
import { AUTOMATES } from "./automates";
import { LAMPE as LAMPE_CHAUFFERIE, chaufferie, cuitChaufferie, machine } from "./chaufferie";
import { LAMPE as LAMPE_ANNEXE, annexe, cuitAnnexe, mission } from "./annexe";
import { LAMPE as LAMPE_BALANCE, cuitBalance, masques, salleBalance } from "./balance";
import { LAMPE as LAMPE_COUR, bataille, cour, cuitCour } from "./cour";
import { eleves } from "./eleves";
import { LAMPE as LAMPE_ETUDE, cuitEtude, etude, lecon } from "./etude";
import { LAMPE as LAMPE_BASSIN, cuitPiscine, flottants, piscine } from "./survivant";
import { LAMPE as LAMPE_TOIT, cuitToit, planeur, toit } from "./traitre";
import { LAMPE as LAMPE_BUREAU, bureau, copies, cuitBureau } from "./examen";
import { LAMPE as LAMPE_ILE, cuitIle, ile, voyage } from "./ile";
import { LAMPE as LAMPE_NUIT, cuitNuit, galerie, nuit } from "./galerie";
import { LAMPE as LAMPE_QUARTIER, cuitQuartier, pistage, quartier } from "./quartier";
import { POURSUITE, cuitGymnase, gymnase } from "./gymnase";

export const FICHES: Record<string, Fiche> = {
  gymnase: () => { const j = gymnase(); ombres(j, 0.7, null, 196); cuitGymnase(j); return { jeu: j, plus: { lampe: POURSUITE } }; },
  chaufferie: () => { const j = chaufferie(); ombres(j, 0.7, null, 196); cuitChaufferie(j); return { jeu: j, plus: { lampe: LAMPE_CHAUFFERIE } }; },
  machine: () => { const j = machine(); ombres(j, 0.35, null, 196); return { jeu: j }; },
  cour: () => { const j = cour(); ombres(j, 0.8, null, 196); cuitCour(j); return { jeu: j, plus: { lampe: LAMPE_COUR } }; },
  bataille: () => { const j = bataille(); ombres(j, 0.3, null, 196); return { jeu: j }; },
  balance: () => { const j = salleBalance(); ombres(j, 0.7, null, 196); cuitBalance(j); return { jeu: j, plus: { lampe: LAMPE_BALANCE } }; },
  masques: () => { const j = masques(); ombres(j, 0.25, null, 196); return { jeu: j }; },
  annexe: () => { const j = annexe(); ombres(j, 0.5, null, 196); cuitAnnexe(j); return { jeu: j, plus: { lampe: LAMPE_ANNEXE } }; },
  mission: () => { const j = mission(); ombres(j, 0.3, null, 196); return { jeu: j }; },
  nuit: () => { const j = nuit(); cuitNuit(j); return { jeu: j, plus: { lampe: LAMPE_NUIT } }; },
  galerie: () => { const j = galerie(); ombres(j, 0.4, 0, 196); return { jeu: j }; },
  quartier: () => { const j = quartier(); ombres(j, 0.5, null, 128); cuitQuartier(j); return { jeu: j, plus: { lampe: LAMPE_QUARTIER } }; },
  pistage: () => { const j = pistage(); ombres(j, 0.3, null, 196); return { jeu: j }; },
  etude: () => { const j = etude(); ombres(j, 0.6, null, 196); cuitEtude(j); return { jeu: j, plus: { lampe: LAMPE_ETUDE } }; },
  lecon: () => { const j = lecon(); ombres(j, 0.3, null, 128); return { jeu: j }; },
  conseil: () => { const j = salleConseil(); ombres(j, 0.5, null, 96); cuitConseil(j); return { jeu: j, plus: { lampe: LAMPE_CONSEIL } }; },
  escrime: () => { const j = escrime(); ombres(j, 0.25, null, 128); return { jeu: j }; },
  couloir: () => { const j = couloir(); ombres(j, 0.4, null, 96); cuitCouloir(j); return { jeu: j, plus: { lampe: LAMPE_COULOIR } }; },
  butin: () => { const j = butin(); ombres(j, 0.2, null, 128); return { jeu: j }; },
  ecole: () => { const j = ecole(); ombres(j, 0.5, null, 96); cuitEcole(j); return { jeu: j, plus: { lampe: LAMPE_ECOLE } }; },
  poudre: () => { const j = poudre(); ombres(j, 0.3, null, 128); return { jeu: j }; },
  piscine: () => { const j = piscine(); ombres(j, 0.5, null, 96); cuitPiscine(j); return { jeu: j, plus: { lampe: LAMPE_BASSIN } }; },
  flottants: () => { const j = flottants(); ombres(j, 0.25, null, 128); return { jeu: j }; },
  toit: () => { const j = toit(); ombres(j, 0.5, null, 96); cuitToit(j); return { jeu: j, plus: { lampe: LAMPE_TOIT } }; },
  planeur: () => { const j = planeur(); ombres(j, 0.25, null, 128); return { jeu: j }; },
  bureau: () => { const j = bureau(); ombres(j, 0.5, null, 96); cuitBureau(j); return { jeu: j, plus: { lampe: LAMPE_BUREAU } }; },
  copies: () => { const j = copies(); ombres(j, 0.25, null, 128); return { jeu: j }; },
  ile: () => { const j = ile(); ombres(j, 0.5, null, 96); cuitIle(j); return { jeu: j, plus: { lampe: LAMPE_ILE } }; },
  voyage: () => { const j = voyage(); ombres(j, 0.25, null, 128); return { jeu: j }; },
  eleves: () => { const j = eleves(); ombres(j, 0.35, null, 196); return { jeu: j }; },
  ...Object.fromEntries(AUTOMATES.map((f, k) => [`automate-${k}`, (): ReturnType<Fiche> => { const j = f(); ombres(j, 0.8, 0, 196); return { jeu: j }; }])),
};
