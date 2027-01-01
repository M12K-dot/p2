import type { ArtisanLook } from "./artisans";

/** Ce que la page donne à la scène. La scène ne décide de rien : elle montre, et rend le choix touché. */
export type SceneSeat = { i: number; short: string; look: ArtisanLook; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: string; world: unknown; seats: SceneSeat[]; me: number | null;
  /** Vrai quand le joueur peut toucher la scène pour choisir. */
  can: boolean; /** Choix en cours ou confirmé du joueur. */ pick: unknown; /** Choix visibles des coéquipiers. */ picks: { seat: number; choice: unknown }[];
  /** Noms courts des matières, par code. */ subjects: Record<string, string>; /** Les rares mots qu'une scène écrit. */ words: Record<string, string>;
};
export const SOUNDS = ["marteau", "souffle", "goutte", "vapeur", "pas", "roue", "pierre", "etincelle", "casse", "cloche", "eteint", "victoire", "defaite", "compte", "touche", "rate"] as const;
export type SoundName = (typeof SOUNDS)[number];
export type SparkOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: SoundName): void };
export type SparkHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `next`. */ play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
/** Couleurs des villages et des équipes, dans l'ordre. */
export const TEAMS = ["#c9622a", "#274b9f", "#a8bd4f", "#b5322b"] as const;
