import type { StudentLook } from "./eleves";

/** Ce que la page donne à la scène. La scène montre et rend le choix touché ; elle ne décide de rien. */
export type SceauxMode = "exorcisme" | "tournoi-des-ecoles" | "missions-d-exorcisme" | "techniques-maudites" | "domaine-absolu" | "combat-des-fleaux" | "reliques-maudites" | "eclair-noir" | "transfiguration" | "la-nuit-des-breches" | "echange-entre-ecoles" | "entrainement-des-exorcistes" | "chasse-aux-fleaux" | "les-vingt-fragments" | "la-loi-des-barrieres";
export type SceneSeat = { i: number; short: string; look: StudentLook; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: SceauxMode; world: unknown; seats: SceneSeat[]; me: number | null; can: boolean; pick: unknown; picks: { seat: number; choice: unknown }[];
  /** Noms courts des matières, par code. */ subjects: Record<string, string>;
  /** Mots que la scène écrit. */ words: { you: string; calm: string; circle?: string; colonies?: Record<string, string> };
};
export type SoundName = "geste" | "pose" | "frappe" | "forte" | "rate" | "lit" | "assaut" | "apaise" | "domaine" | "brise" | "alerte" | "gong" | "eclair" | "victoire" | "defaite" | "compte" | "indice";
export type SceauxOptions = { reduced: boolean; onPick(choice: unknown): void; sound(n: SoundName): void };
export type SceauxHandle = { prete: Promise<void>; set(m: SceneModel): void; play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
