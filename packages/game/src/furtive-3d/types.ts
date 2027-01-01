import type { FurtiveHandle, FurtiveOptions, SceneModel } from "../furtive/types";
import type { Niveau } from "../trois-d/qualite";

/** Un point à viser, à l'écran : la page y pose son bouton. */
export type Place = { x: number; y: number; r: number; vu: boolean };
/** Ce que la scène fait surgir par-dessus l'image. La page l'écrit, dans sa langue. */
export type Annonce = { sorte: "degats" | "mien" | "groupe" | "rate" | "tenu" | "abri" | "choc"; n?: number; qui?: number; x: number; y: number };
/** `choix` : on vise. `question` : l'élastique est tendu, l'élève répond. `attente` : les autres jouent. */
export type Phase = "entree" | "choix" | "question" | "attente" | "recit" | "fin";
export type Options3D = FurtiveOptions & { /** À chaque image : où sont les points à viser. */ onImage(p: Place[]): void; annonce(a: Annonce): void; /** L'image 3D ne tient pas : la page revient à la scène dessinée. */ onRepli(): void; niveau?: Niveau; progres?(part: number): void };
export type Cible3D = FurtiveHandle & {
  phase(p: Phase): void;
  /** Viseur en direct, en pixels de la scène ; `tension` de 0 à 1. Rend le point accroché, ou null. `null` : on lâche. */
  vise(x: number | null, y?: number, tension?: number): number | null;
  /** Part de l'écran couverte par la question, en bas ou à droite : l'action reste visible à côté. */
  cadre(bas: number, droite: number): void;
  /** Entrée dans la salle, pendant le décompte. */ entree(): Promise<void>;
  niveau(): Niveau;
};
export type { SceneModel };
