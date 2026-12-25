/**
 * Ce que la scène affiche, sans Phaser : testable en Node.
 * La scène ne décide de rien ; elle traduit cet état en dessin et en animations.
 */

export const SCENES = ["portes", "loupe", "paires", "forge", "marche", "pirogue", "mont", "tambours", "cartes", "danse", "griot", "atelier", "quete", "boss"] as const;
export type SceneKind = (typeof SCENES)[number];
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
  /** Langue des textes de la scène (français par défaut). */
  lang?: "fr" | "en";
};

export type VisualEvent =
  | { kind: "round"; mark: RoundMark; damage: number; lifeLost: boolean }
  | { kind: "end"; won: boolean };

/** Les craies et l'ardoise (mêmes valeurs que les jetons de design du site). */
export const C = { ardoise: 0x1f2b28, ardoise2: 0x2c3a36, blanche: 0xf3f5f0, jaune: 0xf6d55c, verte: 0x9ddbb0, rose: 0xf2a3ac, bleue: 0x8fc7ee } as const;

export const markOf = (score: number, lifeLost: boolean): RoundMark => (lifeLost ? "ko" : score >= 1 ? "ok" : "partial");
export const markColor = (m: RoundMark | undefined) => (m === "ok" ? C.verte : m === "partial" ? C.jaune : m === "ko" ? C.rose : C.blanche);

/** Positions des manches, réparties sur la droite graduée. */
export function stepPositions(n: number, width: number, margin = 28): number[] {
  if (n <= 0) return [];
  if (n === 1) return [width / 2];
  const span = width - margin * 2;
  return Array.from({ length: n }, (_, i) => Math.round(margin + (span * i) / (n - 1)));
}

/** Taille du tableau, à côté de la figure de la leçon : plus large sur ordinateur. `ground` : hauteur de la droite graduée. */
export type Stage = { w: number; h: number; ground: number };
export const WIDE: Stage = { w: 480, h: 168, ground: 104 };
export const NARROW: Stage = { w: 236, h: 124, ground: 78 };
export const stageFor = (cssWidth: number): Stage => (cssWidth > 0 && cssWidth < 340 ? NARROW : WIDE);

/** Nombre d'étapes à dessiner : pour un boss, les manches jouées + la courante, au moins les manches de base. */
export const visibleSteps = (s: VisualState) => (s.boss ? Math.max(s.totalRounds, s.marks.length + (s.status === "IN_PROGRESS" ? 1 : 0)) : s.totalRounds);

/** La vie d'un boss comptée en bâtons, par paquets de cinq : combien restent debout sur `n`. Il en reste au moins un tant qu'il tient. */
export function sticks(hp: number, maxHp: number, n = 20): number {
  if (hp <= 0 || maxHp <= 0) return 0;
  return Math.min(n, Math.max(1, Math.round((hp / maxHp) * n)));
}

/** Texte lisible par un lecteur d'écran : la scène est décorative, ce résumé ne l'est pas. */
export function describe(s: VisualState): string {
  const en = s.lang === "en", parts = [/[?!.…]$/.test(s.title) ? s.title : `${s.title}.`], ok = s.marks.filter((m) => m !== "ko").length;
  if (en) {
    if (s.boss) parts.push(`${s.boss.name}: ${s.boss.hp} health points out of ${s.boss.maxHp}${s.boss.phase ? `, phase "${s.boss.phase}"` : ""}.`);
    parts.push(`Hearts: ${s.lives} out of ${s.maxLives}.`, `Rounds won: ${ok} out of ${s.marks.length} played${s.boss ? "" : ` (${s.totalRounds} in total)`}.`);
    if (s.status === "WON") parts.push("Game won.");
    if (s.status === "LOST") parts.push("Game lost.");
    return parts.join(" ");
  }
  if (s.boss) parts.push(`${s.boss.name} : ${s.boss.hp} points de vie sur ${s.boss.maxHp}${s.boss.phase ? `, phase « ${s.boss.phase} »` : ""}.`);
  parts.push(`Vies : ${s.lives} sur ${s.maxLives}.`);
  parts.push(`Manches réussies : ${ok} sur ${s.marks.length} jouées${s.boss ? "" : ` (${s.totalRounds} au total)`}.`);
  if (s.status === "WON") parts.push("Partie gagnée.");
  if (s.status === "LOST") parts.push("Partie perdue.");
  return parts.join(" ");
}

/** Mots affichés dans la scène à la fin d'une partie. */
export function endText(s: VisualState, won: boolean): { title: string; note: string | null } {
  const en = s.lang === "en";
  if (!won) return { title: en ? "Game lost" : "Partie perdue", note: en ? "Read the summary below." : "Lis le bilan plus bas." };
  if (s.boss) return { title: en ? "Boss defeated!" : "Boss vaincu !", note: s.boss.name };
  return { title: en ? "Victory!" : "Victoire !", note: null };
}
