import type { Visage } from "./personnages";

/** Ce que la page donne à la scène. La scène ne décide de rien : elle montre, et rend le choix touché. */
export const EPREUVES = ["examen-ecrit", "foret-de-la-mort", "parchemins-sacres", "eliminatoires", "tournoi-final", "equipes-de-trois", "champ-des-pieges", "mission-d-infiltration", "test-de-strategie", "mission-de-livraison", "voile-d-illusion", "la-grande-promotion"] as const;
export type Epreuve = (typeof EPREUVES)[number];
export type SceneSeat = { i: number; short: string; look: Visage; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: Epreuve; world: unknown; seats: SceneSeat[]; me: number | null;
  /** Vrai quand le joueur peut toucher la scène pour choisir. */
  can: boolean; /** Choix en cours ou confirmé du joueur. */ pick: unknown; /** Choix visibles des équipiers. */ picks: { seat: number; choice: unknown }[];
  /** Noms courts des matières, par code. */ subjects: Record<string, string>; words: Mots;
};
/** Les seuls mots écrits dans l'image. */
export type Mots = { you: string; team: (n: number) => string; wardens: string; safe: string; maps: string; exit: string; /** Séparateur décimal. */ virgule: string; /** Porter, ouvrir, caler. */ roles: readonly string[]; /** Sûre, audacieuse, entraide. */ voies: readonly string[] };
export type SoundName = "pose" | "juste" | "rate" | "tambour" | "gong" | "souffle" | "coup" | "parade" | "bois" | "pas" | "corne" | "tache" | "sceau" | "fele" | "voile" | "clochette" | "victoire" | "defaite";
export type EpreuveOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: SoundName): void; /** Le navigateur ne le remplit jamais : sert au banc d'essai. */ canvas?: boolean };
export type EpreuveHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `next`. */ play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
