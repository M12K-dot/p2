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

/** Taille du plateau : large sur ordinateur, resserrée sur téléphone pour que les étapes restent grandes à l'écran. */
export type Stage = { w: number; h: number; ground: number };
export const WIDE: Stage = { w: 720, h: 236, ground: 174 };
export const NARROW: Stage = { w: 400, h: 184, ground: 130 };
export const stageFor = (cssWidth: number): Stage => (cssWidth > 0 && cssWidth < 560 ? NARROW : WIDE);

/** Ligne de base des étapes. Le mont grimpe d'une étape à l'autre, les autres décors restent à plat. */
export const stepY = (scene: SceneKind, i: number, n: number, ground = WIDE.ground): number => (scene === "mont" && n > 1 ? Math.round(ground - (ground * 0.38 * i) / (n - 1)) : ground);

/** Traits du masque d'un boss, tirés de son nom : chaque classe a le sien, toujours le même. */
export function bossLook(name: string): { crown: number; ears: number; mouth: number; scars: number } {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  // le boss du chapitre « second degré » garde sa bouche en Δ
  return { crown: h % 3, ears: (h >>> 5) % 3, mouth: /discriminant/i.test(name) ? 0 : 1 + ((h >>> 9) % 3), scars: (h >>> 13) % 3 };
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
  if (!won) return { title: en ? "Game lost" : "Partie perdue", note: en ? "Read the summary below: it says what to review." : "Lis le bilan sous la scène : il dit quoi revoir." };
  if (s.boss) return { title: en ? "Boss defeated!" : "Boss vaincu !", note: s.boss.name };
  return { title: en ? "Victory!" : "Victoire !", note: null };
}
