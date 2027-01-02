import type { AgentLook } from "./agents";

/** Ce que la page donne à la scène. La scène ne décide de rien : elle montre, et rend le choix touché. */
export type FurtiveMode = "la-cible" | "les-defenses" | "classe-contre-classe" | "les-deux-camps" | "la-mission-secrete" | "infiltration" | NewFurtiveMode;
export type NewFurtiveMode = "la-traque" | "protection-du-professeur" | "operation-ile" | "examen-impossible" | "eleve-traitre" | "dernier-survivant" | "conseil-des-elites" | "vol-des-notes" | "bataille-generale";
export type SceneSeat = { i: number; short: string; look: AgentLook; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: FurtiveMode; world: unknown; seats: SceneSeat[]; me: number | null;
  /** Vrai quand le joueur peut toucher la scène pour choisir. */
  can: boolean; /** Choix en cours ou confirmé du joueur. */ pick: unknown; /** Choix visibles des coéquipiers. */ picks: { seat: number; choice: unknown }[];
  /** Noms des matières, par code. */ subjects: Record<string, string>; words: { you: string; unknown: string; exit: string; /** « Raté », au-dessus de soi. */ miss: string; /** Personne du camp n'a trouvé : rien n'avance. */ held: string; /** Mots courts des neuf derniers modes. */ more?: Record<string, string> };
};
export type FurtiveSound = (name: SoundName) => void;
export type SoundName = "touche" | "rate" | "tir" | "tache" | "brise" | "ressort" | "alerte" | "pas" | "papier" | "tampon" | "cloche" | "balance" | "victoire" | "defaite" | "compte" | "indice"
  /* scènes en volume */ | "elastique" | "verrou" | "metal" | "choc" | "explosion" | "lent" | "vapeur" | "moteur" | "abri";
export type FurtiveOptions = { reduced: boolean; onPick(choice: unknown): void; sound: FurtiveSound };
export type FurtiveHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `next`. */ play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
