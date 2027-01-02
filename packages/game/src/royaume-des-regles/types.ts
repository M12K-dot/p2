import type { Look } from "@p2/pedagogy/client";

/** Ce que la page donne à la scène. La scène montre et rend ce qu'on a touché ; elle ne décide de rien. */
export type RegleSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type RegleEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
type L = readonly string[];
export type RegleWords = {
  lang: "fr" | "en"; you: string; missed: string; held: string; camps: L; maisons: L; doors: L; royal: string; topic(k: number): string; points(n: number): string;
  clauses: Readonly<Record<string, readonly [string, string]>>; etals: Readonly<Record<string, readonly [string, string]>>; articles: Readonly<Record<string, readonly [string, L]>>;
  mondes: readonly { t: string }[]; dossiers: readonly { q: string; noms: L; d: readonly (readonly [string, string])[] }[]; next: string; queen: string;
  /** Ce qu'attendent les scènes de La Classe Furtive, pour les épreuves qu'elle prête au tournoi. */ furtif: { you: string; unknown: string; exit: string; miss: string; held: string };
};
export type RegleModel = { mode: string; world: unknown; seats: RegleSeat[]; me: number | null; can: boolean; pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; words: RegleWords };
export type RegleSound = "bois" | "pose" | "glisse" | "saut" | "carte" | "porte" | "juste" | "faux" | "sceau" | "encre" | "piece" | "levier" | "flamme" | "graine" | "couronne" | "compte" | "victoire" | "defaite";
export type RegleOptions = { reduced: boolean; onPick(choice: unknown): void; sound(n: RegleSound): void };
export type RegleHandle = { set(m: RegleModel): void; /** Raconte les manches, puis montre `next`. */ play(rounds: RegleEvent[][], next: RegleModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
