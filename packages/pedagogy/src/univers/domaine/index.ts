/** Les moteurs du Domaine : les quinze modes. */
import type { Engine } from "../moteur";
import { carte } from "./carte";
import { collecte } from "./collecte";
import { double } from "./double";
import { foret } from "./foret";
import { gardien } from "./gardien";
import { nuit } from "./nuit";
import { plan } from "./plan";
import { porte } from "./porte";
import { rebours } from "./rebours";
import { ressources } from "./ressources";
import { sauvetage } from "./sauvetage";
import { secret } from "./secret";
import { sortie } from "./sortie";
import { taupe } from "./taupe";
import { ultime } from "./ultime";

export * from "./client";
export { solution } from "./porte";

export const CODE = "domaine";
const all = {
  "le-plan-d-evasion": plan, "la-collecte-d-informations": collecte, "le-compte-a-rebours": rebours, "le-gardien": gardien, "les-ressources-limitees": ressources, "le-plan-secret": secret, "la-taupe": taupe, "la-porte-interdite": porte,
  "la-carte-incomplete": carte, "le-sauvetage": sauvetage, "la-double-mission": double, "la-fausse-sortie": sortie, "la-nuit-de-l-evasion": nuit, "la-survie-en-foret": foret, "l-evasion-ultime": ultime,
};
export type DomaineMode = keyof typeof all;
export const DOMAINE_ENGINES: Readonly<Record<string, Engine>> = Object.fromEntries(Object.entries(all).map(([k, e]) => [`${CODE}/${k}`, e as unknown as Engine]));
/** Noms anglais des fiches, pour le chargement. */
export const DOMAINE_EN: Readonly<Record<string, string>> = {
  [CODE]: "The Estate", ...Object.fromEntries(Object.entries({
    "le-plan-d-evasion": "The Escape Plan", "la-collecte-d-informations": "Gathering Intelligence", "le-compte-a-rebours": "The Countdown", "le-gardien": "The Keeper", "les-ressources-limitees": "Limited Supplies", "le-plan-secret": "The Secret Plan", "la-taupe": "The Mole",
    "la-porte-interdite": "The Forbidden Door", "la-carte-incomplete": "The Incomplete Map", "le-sauvetage": "The Rescue", "la-double-mission": "The Double Mission", "la-fausse-sortie": "The False Exit", "la-nuit-de-l-evasion": "The Night of the Escape", "la-survie-en-foret": "Surviving in the Forest", "l-evasion-ultime": "The Ultimate Escape",
  } satisfies Record<DomaineMode, string>).map(([k, v]) => [`${CODE}/${k}`, v])),
};
