import type { Niveau } from "./qualite";

/**
 * Le contrat entre une page et une scène en volume, commun à tous les univers. Aucun import de Three.js ici :
 * les pages peuvent lire ce fichier sans charger le moteur 3D.
 */
export type { Niveau };
/** Un point à toucher, à l'écran, en pixels de la scène : la page y pose un vrai bouton. */
export type Place = { x: number; y: number; r: number; vu: boolean; /** On peut le saisir pour le glisser ailleurs. */ source?: boolean };
/** Ce que la scène fait surgir par-dessus l'image. La page l'écrit, dans la langue de l'élève. */
export type Annonce<S extends string = string> = { sorte: S; n?: number; qui?: number; x: number; y: number };
/** `choix` : on vise. `question` : le geste est en suspens, l'élève répond. `attente` : les autres jouent. */
export type Phase = "entree" | "choix" | "question" | "attente" | "recit" | "fin";
/** Un fait raconté par le serveur. La scène ne décide de rien. */
export type Fait = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type Options3D<Son extends string = string, Dit extends string = string> = {
  /** L'élève a demandé moins d'animations. */ reduced: boolean; sound(n: Son): void; /** À chaque image : où sont les points à toucher. */ onImage(p: Place[]): void; annonce(a: Annonce<Dit>): void;
  /** L'image 3D ne tient pas : la page revient à la scène dessinée. */ onRepli(): void; niveau?: Niveau; progres?(part: number): void; /** Le pas du temps de la scène, pour un récit qu'il faut presser ; 1 d'ordinaire. */ allure?(): number;
};
/** Le doigt sur la scène. `force` : avancée du geste, de 0 à 1. `x0`, `y0` : où il s'est posé. */
export type Visee = { x: number; y: number; force: number; x0: number; y0: number };
/** Une scène montée. Chaque univers rend le même objet, quel que soit son décor. */
export type Volume<M> = {
  set(m: M): void; /** Raconte les faits de la manche, puis montre `next`. */ play(faits: Fait[], next: M): Promise<void>; resize(w: number, h: number): void; destroy(): void; phase(p: Phase): void;
  /** Suit le doigt ; rend le point accroché, ou null. `null` : on lâche. */ vise(v: Visee | null): number | null;
  /** Part de l'écran couverte par la question, en bas ou à droite : l'action reste visible à côté.
   * `panneau`, `largeur` : part couverte par les commandes pendant le choix ; la caméra remonte juste ce qu'il faut pour qu'aucun point ne soit dessous. */
  cadre(bas: number, droite: number, panneau?: number, largeur?: number): void;
  /** Entrée en scène, pendant le décompte. */ entree(): Promise<void>; niveau(): Niveau;
};
