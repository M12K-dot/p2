/**
 * Combattants de l'arène : un nom et un visage tirés d'une seule graine.
 *
 * Un élève n'apparaît dans les classements et les tournois que sous ce nom inventé :
 * jamais son prénom, et rien à saisir (donc rien à modérer). Tous les personnages
 * sont originaux ; les noms sont composés ici et n'imitent aucune série existante.
 * Pur et sans réponse d'exercice : le navigateur peut l'importer.
 */
import { Rng } from "./rng";

const NAMES = [
  "Kazuro", "Zentaro", "Rakuzo", "Orukaï", "Shizuma", "Vorhan", "Kyrano", "Zéphiro", "Nakuro", "Raïkan", "Suzaro", "Drazeno",
  "Akemiro", "Toruga", "Volkaï", "Hayazen", "Mirako", "Yumeka", "Kirana", "Azumira", "Nahoka", "Reïnara", "Tsukara", "Zaëlia",
  "Oriako", "Kaëda", "Izanka", "Ryzeka", "Nyokaro", "Zulembo", "Kwezaro", "Barako", "Tchaïko", "Ndozaro", "Malikaï", "Sorazen",
  "Fenriko", "Galdur", "Ombelia", "Ashinda", "Tazmiro", "Lunako", "Sefirah", "Kodjiro", "Wendaro", "Yandako", "Zirako", "Amatsuri",
] as const;
/** Un titre va à n'importe quel nom, sans accord à faire. */
const TITLES: readonly (readonly [fr: string, en: string])[] = [
  ["Poing de Foudre", "Thunder Fist"], ["Œil de Tempête", "Storm Eye"], ["Lame de Vent", "Wind Blade"], ["Cœur de Volcan", "Volcano Heart"],
  ["Souffle de Dragon", "Dragon Breath"], ["Pas de l'Ombre", "Shadow Step"], ["Voix du Tonnerre", "Voice of Thunder"], ["Griffe d'Acier", "Steel Claw"],
  ["des Neuf Soleils", "of the Nine Suns"], ["Main de Givre", "Frost Hand"], ["du Dernier Zénith", "of the Last Zenith"], ["Regard de Feu", "Fire Gaze"],
  ["Marteau de Lune", "Moon Hammer"], ["Aile de Braise", "Ember Wing"], ["du Ciel Fendu", "of the Split Sky"], ["Étoile Filante", "Shooting Star"],
  ["aux Mille Éclairs", "of a Thousand Bolts"], ["de la Nuit Rouge", "of the Red Night"], ["Bouclier de Roc", "Rock Shield"], ["Lance d'Aurore", "Dawn Spear"],
  ["Vague Noire", "Black Wave"], ["Croc de Lion", "Lion Fang"], ["du Mont Hurlant", "of Howling Peak"], ["Esprit du Fleuve", "River Spirit"],
];

export const FIGHTER_SEED_MAX = 2 ** 31 - 1;
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
export const LOOKS = { hair: 8, hairColor: 6, skin: 4, eyes: 4, mark: 5, outfit: 5 } as const;
export type Fighter = { name: string; look: Look };

export function fighterOf(seed: number, lang: "fr" | "en" = "fr"): Fighter {
  const r = new Rng(seed);
  const first = r.pick(NAMES), title = r.pick(TITLES)[lang === "en" ? 1 : 0];
  const of = (k: keyof typeof LOOKS) => r.int(0, LOOKS[k] - 1);
  return { name: `${first} ${title}`, look: { hair: of("hair"), hairColor: of("hairColor"), skin: of("skin"), eyes: of("eyes"), mark: of("mark"), outfit: of("outfit") } };
}
/** Prénom de combat seul, pour les petites étiquettes. */
export const shortName = (name: string) => name.split(" ")[0]!;

/** `count` graines dont les noms diffèrent entre eux et de ceux déjà pris. */
export function drawFighters(seed: number, count: number, taken: Iterable<number> = []): number[] {
  const r = new Rng(seed), used = new Set([...taken].map((s) => shortName(fighterOf(s).name))), out: number[] = [];
  for (let tries = 0; out.length < count && tries < 5000; tries++) {
    const s = r.int(1, FIGHTER_SEED_MAX - 1), n = shortName(fighterOf(s).name);
    // au-delà de la réserve de prénoms, deux combattants peuvent partager le leur : le titre les distingue
    if (used.has(n) && used.size < NAMES.length) continue;
    used.add(n); out.push(s);
  }
  return out;
}
