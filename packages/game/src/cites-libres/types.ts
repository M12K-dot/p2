import type { Look, cites } from "@p2/pedagogy/client";

/** Ce que la page donne à la scène, et ce qu'elle en reçoit. Rien de secret ici : la scène ne voit que la vue du joueur. */
export type CitesSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type CitesEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type CitesSound = "pas" | "bois" | "pierre" | "cloche" | "pieces" | "vent" | "souffle" | "tonnerre" | "feuille" | "vole" | "bravo" | "rate" | "vote" | "chute" | "porte";
/** Les mots écrits dans le décor. Ils viennent des textes de la page, dans la langue de l'élève. */
export type Mots = {
  toi: string; rate: string; retenue: string; personne: string; manche: string; reste: string; but: string; libre: string; part: (n: number) => string; dans: (n: number) => string; gagne: (n: number) => string;
  biens: readonly string[]; jauges: readonly string[]; metiers: readonly string[]; talents: readonly string[]; batiments: readonly string[]; evenements: readonly string[]; figures: readonly string[]; troupes: readonly string[]; taches: readonly string[]; obstacles: readonly string[]; saisons: readonly string[]; travaux: readonly string[]; projets: readonly string[]; genres: readonly string[]; args: readonly string[]; specs: readonly string[]; lois: readonly string[]; genes: readonly string[]; nouvelles: readonly string[]; branches: readonly (readonly [string, string])[];
  prix: string; halle: (n: number, m: number) => string; commande: string; harpon: string; grondeur: string; charme: string; chute: string; elan: string; attend: string; tient: string; semaine: string; vent: string; pont: string; neuf: string; fondee: string; chassee: string; guilde: (e: cites.Enseigne) => string;
};
export type Geste = Record<string, number | string>;
export type CitesModel = { mode: string; world: unknown; seats: CitesSeat[]; me: number | null; /** L'élève peut choisir maintenant. */ can: boolean; pick: Geste | null; /** Ce que ses coéquipiers ont choisi. */ picks: { seat: number; choice: unknown }[]; /** Nom court de chaque matière. */ subjects: Record<string, string>; mots: Mots };
export type CitesOptions = { reduced: boolean; onPick: (g: Geste) => void; sound: (n: CitesSound) => void };
export type CitesHandle = { set(m: CitesModel): void; play(events: CitesEvent[], next: CitesModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
