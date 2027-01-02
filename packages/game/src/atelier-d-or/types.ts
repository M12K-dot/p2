import type { Look } from "./gens";

/** Ce que la page donne à la scène. La scène montre et rend ce qu'on a touché ; elle ne décide de rien. */
export type AtelierSeat = { i: number; short: string; look: Look; me: boolean; ready: boolean };
export type AtelierEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
/** Mots de la scène, par clé. `{n}` : un nombre. */
export type AtelierMots = Readonly<Record<string, string>>;
export type AtelierModel = { mode: string; world: unknown; seats: AtelierSeat[]; me: number | null; can: boolean; pick: Record<string, unknown> | null; subjects: Record<string, string>; mots: AtelierMots };
export type AtelierSound = "pose" | "soude" | "sonne" | "rate" | "frappe" | "papier" | "verre" | "rideau" | "feu" | "goutte" | "foule" | "tourne" | "casse" | "compte" | "gagne" | "perdu" | "or";
export type AtelierOptions = { reduced: boolean; onPick(part: Record<string, unknown>): void; sound(n: AtelierSound): void };
export type AtelierHandle = { set(m: AtelierModel): void; /** Raconte la manche, puis montre `next`. */ play(events: AtelierEvent[], next: AtelierModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };
