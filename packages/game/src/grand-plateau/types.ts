import type { Look } from "./gens";

/** Ce que la page donne à la scène. La scène montre et rend ce qu'on a touché ; elle ne décide de rien. */
export type PlateauSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type PlateauEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type PlateauWords = {
  you: string; /** Les quatre pierres. */ stones: readonly string[]; /** Réponse ratée ; camp qui attend une bonne réponse. */ missed: string; held: string; clash: string; beaten: string; empty: string; next: string; hidden: string; summit: string; master: string;
  hesitates: string; seen: string; joined: string; treaty: string; cut: string; tide: string; bridge: string; chain: string; last: string; lang: "fr" | "en";
};
/** `stage` : l'étape en cours, au championnat. */
export type PlateauModel = { mode: string; world: unknown; seats: PlateauSeat[]; me: number | null; can: boolean; pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; words: PlateauWords; stage?: { at: number; of: number; total: number[]; name: string } };
export type PlateauSound = "pierre" | "touche" | "sable" | "juste" | "faux" | "capture" | "eboulis" | "gong" | "corde" | "eau" | "gemme" | "rouage" | "compte" | "victoire" | "defaite";
export type PlateauOptions = { reduced: boolean; onPick(choice: unknown): void; sound(n: PlateauSound): void };
export type PlateauHandle = { set(m: PlateauModel): void; /** Raconte la manche, puis montre `next`. */ play(events: PlateauEvent[], next: PlateauModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
