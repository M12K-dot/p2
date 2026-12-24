/**
 * Révision espacée des cartes mémo (méthode de Leitner), rangée sur l'appareil,
 * un rangement par compte. Une carte sue passe à la boîte suivante et revient
 * plus tard ; une carte ratée repart de la première.
 */
export type FlashCard = { id: string; skill: string; q: string; a: string };
export type Boxes = Record<string, { b: number; at: number }>;
/** Jours d'attente avant de revoir une carte, par boîte. */
export const BOXES = [0, 1, 3, 7, 21] as const;
const DAY = 86_400_000, MAX = 2000;
const key = (userId: string) => `p2.memo.v1.${userId}`;

export function readBoxes(userId: string): Boxes {
  try {
    const v = JSON.parse(localStorage.getItem(key(userId)) ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v as Boxes).filter(([, x]) => Number.isInteger(x?.b) && x.b >= 0 && x.b < BOXES.length && Number.isFinite(x.at)));
  } catch { return {}; }
}
export function writeBoxes(userId: string, b: Boxes) {
  const kept = Object.entries(b).sort((x, y) => y[1].at - x[1].at).slice(0, MAX);
  try { localStorage.setItem(key(userId), JSON.stringify(Object.fromEntries(kept))); } catch { /* mémoire pleine ou bloquée : la séance continue sans rangement */ }
}
export const isDue = (x: { b: number; at: number } | undefined, now: number) => !x || now - x.at >= BOXES[x.b]! * DAY - DAY / 4;
/** Cartes à voir : d'abord celles déjà commencées, puis les nouvelles ; on alterne les compétences. */
export function dueCards(cards: FlashCard[], boxes: Boxes, now: number): FlashCard[] {
  const due = cards.filter((c) => isDue(boxes[c.id], now));
  return [...mixed(due.filter((c) => boxes[c.id])), ...mixed(due.filter((c) => !boxes[c.id]))];
}
/** Mélange par compétence : une carte de chacune, puis la deuxième de chacune… */
export function mixed(cards: FlashCard[]): FlashCard[] {
  const by = new Map<string, FlashCard[]>();
  for (const c of cards) by.set(c.skill, [...(by.get(c.skill) ?? []), c]);
  const rows = [...by.values()], out: FlashCard[] = [];
  for (let i = 0; out.length < cards.length; i++) for (const r of rows) if (r[i]) out.push(r[i]!);
  return out;
}
export const moveCard = (boxes: Boxes, id: string, known: boolean, now: number): Boxes => ({ ...boxes, [id]: { b: known ? Math.min(BOXES.length - 1, (boxes[id]?.b ?? 0) + 1) : 0, at: now } });
export const boxesOf = (cards: FlashCard[], boxes: Boxes): number[] => BOXES.map((_, i) => cards.filter((c) => (boxes[c.id]?.b ?? 0) === i).length);
