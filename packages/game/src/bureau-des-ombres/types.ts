import type { Look } from "./gens";

/** Ce que la page donne à la scène. La scène montre et rend ce qu'on a touché ; elle ne décide de rien. */
export type OmbreSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type OmbreEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type OmbreWords = { you: string; min: string; yes: string; no: string; names: readonly string[]; places: readonly string[]; hours: readonly string[]; traits: readonly string[]; sides: readonly [string, string]; roles: Readonly<Record<string, string>>; agencies: readonly [string, string]; spots: readonly string[]; /** Fait, opinion, rumeur, à vérifier. */ natures: readonly string[]; /** Réponse ratée ; camp qui attend une bonne réponse. */ missed: string; held: string; lang: "fr" | "en" };
export type OmbreModel = { mode: string; world: unknown; seats: OmbreSeat[]; me: number | null; can: boolean; pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; words: OmbreWords };
export type OmbreSound = "store" | "papier" | "punaise" | "pas" | "lampe" | "juste" | "faux" | "marteau" | "murmure" | "tonnerre" | "machine" | "cloche" | "victoire" | "defaite" | "compte" | "fil";
export type OmbreOptions = { reduced: boolean; onPick(choice: unknown): void; sound(n: OmbreSound): void };
export type OmbreHandle = { set(m: OmbreModel): void; /** Raconte la manche, puis montre `next`. */ play(events: OmbreEvent[], next: OmbreModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
