/**
 * Ce que la scène affiche, sans Phaser : testable en Node.
 * La scène ne décide de rien ; elle traduit cet état en dessin et en animations.
 */

export type SceneKind = "portes" | "loupe" | "paires" | "forge" | "boss";
export type RoundMark = "ok" | "partial" | "ko";

export type VisualState = {
  scene: SceneKind;
  title: string;
  roundIndex: number;
  totalRounds: number;
  lives: number;
  maxLives: number;
  marks: RoundMark[];
  boss: { name: string; hp: number; maxHp: number; phase: string } | null;
  status: "IN_PROGRESS" | "WON" | "LOST" | "ABANDONED";
};

export type VisualEvent =
  | { kind: "round"; mark: RoundMark; damage: number; lifeLost: boolean }
  | { kind: "end"; won: boolean };

/** Palette Ndop (mêmes valeurs que les jetons de design du site). */
export const C = {
  ndop950: 0x0a0d26, ndop900: 0x10153a, ndop800: 0x18204f, ndop700: 0x212a6b, ndop500: 0x3a48a8, ndop300: 0x8592d9, ndop100: 0xd9ddf5,
  laterite500: 0xd4622d, laterite300: 0xf0a27a, laterite700: 0x923b17,
  soleil400: 0xf9c937, soleil300: 0xffdc66, soleil700: 0x8f6a00,
  kola500: 0x22874d, kola100: 0xcdebd7,
  piment500: 0xcc2f2f, piment700: 0x8f1d1d,
  craie: 0xfbf7ef, craie2: 0xf3ecdf, encre: 0x141625, trait: 0xe2dacb,
} as const;

export const markOf = (score: number, lifeLost: boolean): RoundMark => (lifeLost ? "ko" : score >= 1 ? "ok" : "partial");
export const markColor = (m: RoundMark | undefined) => (m === "ok" ? C.kola500 : m === "partial" ? C.soleil400 : m === "ko" ? C.piment500 : C.ndop700);

/** Positions des étapes (portes, copies, plateaux…) réparties sur la largeur. */
export function stepPositions(n: number, width: number, margin = 56): number[] {
  if (n <= 0) return [];
  if (n === 1) return [width / 2];
  const span = width - margin * 2;
  return Array.from({ length: n }, (_, i) => Math.round(margin + (span * i) / (n - 1)));
}

/** Nombre d'étapes à dessiner : pour un boss, les manches jouées + la courante, au moins les manches de base. */
export const visibleSteps = (s: VisualState) => (s.boss ? Math.max(s.totalRounds, s.marks.length + (s.status === "IN_PROGRESS" ? 1 : 0)) : s.totalRounds);

/** Couleur du boss selon sa phase : il « s'échauffe » quand ses PV baissent. */
export function bossTint(hp: number, maxHp: number): number {
  const r = maxHp > 0 ? hp / maxHp : 0;
  if (r > 0.6) return C.ndop500;
  if (r > 0.25) return C.laterite500;
  return C.piment500;
}

/** Texte lisible par un lecteur d'écran : la scène est décorative, ce résumé ne l'est pas. */
export function describe(s: VisualState): string {
  const parts = [`${s.title}.`];
  if (s.boss) parts.push(`${s.boss.name} : ${s.boss.hp} points de vie sur ${s.boss.maxHp}${s.boss.phase ? `, phase « ${s.boss.phase} »` : ""}.`);
  parts.push(`Vies : ${s.lives} sur ${s.maxLives}.`);
  const ok = s.marks.filter((m) => m !== "ko").length;
  parts.push(`Manches réussies : ${ok} sur ${s.marks.length} jouées${s.boss ? "" : ` (${s.totalRounds} au total)`}.`);
  if (s.status === "WON") parts.push("Partie gagnée.");
  if (s.status === "LOST") parts.push("Partie perdue.");
  return parts.join(" ");
}
