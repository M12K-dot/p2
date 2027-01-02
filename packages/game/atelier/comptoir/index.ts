/** Les fichiers 3D du Grand Comptoir. */
import type { Fiche } from "../fiche";
import { ombres, type Jeu } from "../paquet";
import { gens } from "./gens";
import { SOLEIL, cuitSalle, salle } from "./salle";
import { DOREE, cuitGorge, gorge, pont } from "./gorge";
import { MATINEE, cuitMenuiserie, etals, menuiserie } from "./menuiserie";
import { ZENITH, cuitPuits, nacelle, puits } from "./puits";
import { MIDI_POSTE, cuitPoste, guichet, poste } from "./poste";
import { MIDI, cuitMarche, etal, marche } from "./marche";
import { COUCHANT, allumettes, cuitWagon, wagon } from "./wagon";
import { LANTERNES, billets, cuitFlottant, flottant } from "./flottant";
import { PORTE, colis, cuitEntrepot, entrepot } from "./entrepot";
import { PLUIE, contrats, cuitEtude, etude } from "./etude";
import { ECLAIRCIE, crue, cuitHalle, halle } from "./halle";
import { AUBE, courrier, cuitTri, tri } from "./tri";
import { ABRICOT, cuitTerrasse, maquette, terrasse } from "./terrasse";
import { AURORE, cuitTour, paliers, tour } from "./tour";
import { vente } from "./vente";
import { MATIN, bateaux, cuitPort, port } from "./port";

/** Une toile mince n'a pas de creux : sans cela, ses deux faces se noircissent l'une l'autre. */
const clair = (j: Jeu, ...noms: string[]) => { for (const n of noms) { const c = j[n]!.m.col; for (let i = 3; i < c.length; i += 4) c[i] = Math.max(c[i]!, 0.9); } };
export const FICHES: Record<string, Fiche> = {
  salle: () => { const j = salle(); ombres(j, 0.6, null, 160); cuitSalle(j); return { jeu: j, plus: { lampe: SOLEIL } }; },
  vente: () => { const j = vente(); ombres(j, 0.25, null, 180); return { jeu: j }; },
  port: () => { const j = port(); ombres(j, 0.5, null, 120); cuitPort(j); return { jeu: j, plus: { lampe: MATIN } }; },
  bateaux: () => { const j = bateaux(); ombres(j, 0.3, null, 140); clair(j, "voile", "drapeau"); return { jeu: j }; },
  marche: () => { const j = marche(); ombres(j, 0.5, null, 120); cuitMarche(j); return { jeu: j, plus: { lampe: MIDI } }; },
  etal: () => { const j = etal(); ombres(j, 0.25, null, 140); return { jeu: j }; },
  gorge: () => { const j = gorge(); ombres(j, 0.6, null, 120); cuitGorge(j); return { jeu: j, plus: { lampe: DOREE } }; },
  pont: () => { const j = pont(); ombres(j, 0.3, null, 140); return { jeu: j }; },
  menuiserie: () => { const j = menuiserie(); ombres(j, 0.5, null, 120); cuitMenuiserie(j); return { jeu: j, plus: { lampe: MATINEE } }; },
  etals: () => { const j = etals(); ombres(j, 0.2, null, 140); return { jeu: j }; },
  puits: () => { const j = puits(); ombres(j, 0.6, null, 120); cuitPuits(j); return { jeu: j, plus: { lampe: ZENITH } }; },
  nacelle: () => { const j = nacelle(); ombres(j, 0.3, null, 140); return { jeu: j }; },
  poste: () => { const j = poste(); ombres(j, 0.5, null, 120); cuitPoste(j); return { jeu: j, plus: { lampe: MIDI_POSTE } }; },
  guichet: () => { const j = guichet(); ombres(j, 0.2, null, 140); return { jeu: j }; },
  wagon: () => { const j = wagon(); ombres(j, 0.5, null, 120); cuitWagon(j); return { jeu: j, plus: { lampe: COUCHANT } }; },
  allumettes: () => { const j = allumettes(); ombres(j, 0.2, null, 140); return { jeu: j }; },
  flottant: () => { const j = flottant(); ombres(j, 0.5, null, 120); cuitFlottant(j); return { jeu: j, plus: { lampe: LANTERNES } }; },
  billets: () => { const j = billets(); ombres(j, 0.2, null, 140); return { jeu: j }; },
  tour: () => { const j = tour(); ombres(j, 0.5, null, 120); cuitTour(j); return { jeu: j, plus: { lampe: AURORE } }; },
  paliers: () => { const j = paliers(); ombres(j, 0.3, null, 140); clair(j, "parasol", "drapeau", "nuage"); return { jeu: j }; },
  entrepot: () => { const j = entrepot(); ombres(j, 0.5, null, 120); cuitEntrepot(j); return { jeu: j, plus: { lampe: PORTE } }; },
  colis: () => { const j = colis(); ombres(j, 0.2, null, 140); return { jeu: j }; },
  etude: () => { const j = etude(); ombres(j, 0.5, null, 120); cuitEtude(j); return { jeu: j, plus: { lampe: PLUIE } }; },
  contrats: () => { const j = contrats(); ombres(j, 0.2, null, 140); clair(j, "pate", "cage", "feuille-0", "feuille-1", "ligne-0", "ligne-1", "ligne-2", "rature", "signature", "plume"); return { jeu: j }; },
  halle: () => { const j = halle(); ombres(j, 0.5, null, 120); cuitHalle(j); return { jeu: j, plus: { lampe: ECLAIRCIE } }; },
  crue: () => { const j = crue(); ombres(j, 0.2, null, 140); clair(j, "vague", "remous", "parapluie", "fissure-0", "fissure-1", "fissure-2"); return { jeu: j }; },
  tri: () => { const j = tri(); ombres(j, 0.5, null, 120); cuitTri(j); return { jeu: j, plus: { lampe: AUBE } }; },
  courrier: () => { const j = courrier(); ombres(j, 0.2, null, 140); clair(j, "avion", "lettre"); return { jeu: j }; },
  terrasse: () => { const j = terrasse(); ombres(j, 0.5, null, 120); cuitTerrasse(j); return { jeu: j, plus: { lampe: ABRICOT } }; },
  maquette: () => { const j = maquette(); ombres(j, 0.12, null, 140); clair(j, "fanion", "soleil", "nuee", "cerf", "ailes", "ballon"); return { jeu: j }; },
  gens: () => { const j = gens(); ombres(j, 0.3, null, 180); /* un visage garde de la lumière sous le nez : sinon, de loin, on lit une moustache */ for (const [k, p] of Object.entries(j)) { const min = k === "tete" ? 0.82 : /^(yeux|rire|oh|moue|clos|ravi|marque)/.test(k) ? 0.8 : 0; for (let i = 3; i < p.m.col.length; i += 4) p.m.col[i] = Math.max(p.m.col[i]!, min); } return { jeu: j }; },
};
