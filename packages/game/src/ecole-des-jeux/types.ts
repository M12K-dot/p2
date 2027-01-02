import type { Visage } from "./portraits";

/** Ce que la page donne à la scène. La scène ne décide de rien : elle montre, et rend le geste touché. */
export const MODES_ECOLE = ["la-table-des-engagements", "le-bluff", "la-main-secrete", "le-systeme-des-dettes", "le-conseil-des-eleves", "la-revolution", "le-jeu-des-mensonges", "la-roue-des-contraintes", "les-encheres", "le-match-a-handicap", "la-bataille-des-alliances", "le-jeu-a-information-cachee", "double-ou-rien", "le-defi-du-conseil", "la-reine-du-jeu"] as const;
export type ModeEcole = (typeof MODES_ECOLE)[number];
export type SceneSeat = { i: number; short: string; look: Visage; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: ModeEcole; world: unknown; seats: SceneSeat[]; me: number | null;
  /** Vrai quand le joueur peut toucher la scène pour choisir. */ can: boolean;
  /** Choix en cours ou confirmé. */ pick: unknown; /** Choix visibles des équipiers. */ picks: { seat: number; choice: unknown }[];
  /** Noms courts des matières, par code. */ subjects: Record<string, string>; /** Mots écrits dans la scène. */ mots: Record<string, string>;
};
export type Bruit = "carte" | "jeton" | "sceau" | "souffle" | "juste" | "rate" | "revele" | "tour" | "marteau" | "cadran" | "chute" | "cloche" | "compte" | "victoire" | "defaite";
export type EcoleOptions = { reduced: boolean; onPick(choice: unknown): void; sound(name: Bruit): void };
export type EcoleHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `next`. */ play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
