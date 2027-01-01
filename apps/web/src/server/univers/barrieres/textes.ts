import "server-only";
import { RuleError } from "@p2/pedagogy";
import { LearningError } from "../../learning/service";
import { RULE_TEXT } from "../service";

/** Refus propres à la campagne. Ceux de la partie rapide sont dans `service.ts`. */
const TEXTES: Record<string, [string, string]> = {
  "campagne-finie": ["Cette campagne est terminée.", "This campaign is over."], "pas-inscrit": ["Cette personne n'est plus dans la campagne.", "That person is no longer in the campaign."], captif: ["Tu es capturé. Joue ton évasion, ou attends que la porte s'ouvre.", "You are captured. Play your escape, or wait for the door to open."], "pas-captif": ["Tu n'es pas capturé.", "You are not captured."],
  "sans-colonie": ["Choisis d'abord une colonie.", "Choose a colony first."], "sans-elan": ["Tu n'as plus assez d'élan. Il revient tout seul, au fil des heures.", "You don't have enough drive left. It comes back by itself over the hours."], "accord-treve": ["Vous avez signé une trêve.", "You two signed a truce."], "au-repos": ["Cette personne se repose : on ne peut pas la défier.", "That person is resting: they can't be challenged."],
  "deja-captif": ["Cette personne est déjà capturée.", "That person is already captured."], "deja-defie": ["Tu as déjà défié cette personne aujourd'hui.", "You already challenged that person today."], "trop-defie": ["Cette personne a été assez défiée pour aujourd'hui.", "That person has been challenged enough for today."], "defi-fini": ["Ce duel est déjà réglé.", "That duel is already settled."], "deja-repondu": ["Tu as déjà joué ta part.", "You have already played your part."],
  "deja-un-piege": ["Tu as déjà un piège en place.", "You already have a trap set."], "finale-fermee": ["Le Roi des Fléaux n'est pas là.", "The King of Plagues is not here."], "mission-finie": ["Cette mission n'est plus ouverte.", "That mission is no longer open."], "personne-a-sauver": ["Personne n'est capturé ici.", "Nobody is captured here."], "sans-matiere": ["Aucune question n'est prête pour ta classe dans cette campagne.", "No question is ready for your class in this campaign."], "matiere-absente": ["Cette matière ne se joue pas ici.", "That subject isn't played here."],
  bloque: ["Cette personne ne reçoit pas de proposition.", "That person isn't taking offers."], "deja-propose": ["Tu lui as déjà proposé. Attends sa réponse.", "You already made that offer. Wait for an answer."], "trop-propose": ["Assez de propositions pour aujourd'hui.", "Enough offers for today."], "deja-accord": ["Vous avez déjà cet accord.", "You already have that deal."], "epreuve-en-cours": ["Finis d'abord l'épreuve commencée.", "Finish the trial you started first."],
};
export const refuser = (e: unknown, lang: "fr" | "en"): never => {
  if (e instanceof RuleError) throw new LearningError(409, (TEXTES[e.code] ?? RULE_TEXT[e.code] ?? ["Ce choix n'est pas possible maintenant.", "That choice isn't possible right now."])[lang === "en" ? 1 : 0]);
  throw e;
};
