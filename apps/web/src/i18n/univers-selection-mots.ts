/** Petits accords des textes de La Sélection, partagés par ses fichiers. */
export const s = (n: number, many = "s", one = "") => (n > 1 ? many : one);
export const pl = (n: number, many = "s", one = "") => (n === 1 ? one : many);
export type L = readonly string[];
/** Un fait à raconter. `me` : c'est le joueur qui agit ; `b` : la personne visée ; `c` : son camp ou sa matière. */
export type Told = { a: string; me: boolean; b: string; bme: boolean; n: number; t: number; c: string };
export type Say = (e: Told) => string;
/** « Tu rates » ou « Kaëda rate ». */
export const fr = (e: Told, he: string, you: string) => (e.me ? `Tu ${you}` : `${e.a} ${he}`), en = (e: Told, he: string, you: string) => (e.me ? `You ${you}` : `${e.a} ${he}`);
export const to = (e: Told) => (e.bme ? "toi" : e.b), too = (e: Told) => (e.bme ? "you" : e.b);
/** Élision : « d'Ashinda », « de Kaëda ». */
export const de = (n: string) => (/^[aeiouyhéèêëîïôû]/i.test(n) ? `d'${n}` : `de ${n}`);
export type ModeText = { short: string; brief: string; steps: L; win: string; lose: string };
