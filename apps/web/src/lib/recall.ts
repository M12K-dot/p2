/**
 * Les façons d'interroger une carte. Une carte neuve se retourne, puis revient
 * sous une autre forme : choisir, écrire, remonter de la réponse à la question,
 * dire si une affirmation est vraie. Une phrase à redire avec ses mots (le sens,
 * l'emploi, l'erreur à trouver) reste toujours une carte à retourner.
 */
import { shuffled } from "./memo-ways";
import type { FlashCard } from "./leitner";

export type AskWay = "carte" | "choix" | "ecrire" | "envers" | "vrai";
export type Quiz = { way: "carte" } | { way: "choix" | "envers"; options: string[]; good: string } | { way: "ecrire" } | { way: "vrai"; shown: string; good: boolean };

/** Plus la carte est solide, plus on demande d'effort : reconnaître, puis produire. */
const BY_BOX: readonly (readonly AskWay[])[] = [["carte", "choix", "vrai"], ["choix", "ecrire", "carte"], ["ecrire", "envers", "carte"]];

const UNIT = "(?:cm|mm|km|m|kg|g|mg|t|L|mL|F|h|min|s|cm²|m²|cm³|m³|°|%)";
const TYPED = new RegExp(`^(?:x = )?[−-]?\\d[\\d ]*(?:[.,/]\\d[\\d,]*)?(?: ?${UNIT})?$`);
/** Une réponse qui s'écrit sans peine sur un téléphone : un nombre, une fraction, un mot. */
export const typable = (a: string) => (TYPED.test(a) && a.length <= 14) || /^\p{L}{3,14}$/u.test(a);

const base = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/^x=/, "").replace(/\.$/, "");
const bare = (s: string) => s.replace(new RegExp(`(?<=\\d)(?:${UNIT.slice(3, -1).toLowerCase()})$`), "");
/** Les deux lectures d'une virgule : séparateur de milliers en anglais, décimale en français. */
const readings = (s: string) => { const b = base(s); return [b.replace(/,(?=\d{3}(?!\d))/g, ""), b.replace(/,/g, ".")]; };
/** Ce que l'élève a écrit est-il la réponse, espaces, unité et accents mis à part ? */
export function sameAnswer(typed: string, answer: string): boolean {
  if (!typed.trim()) return false;
  const t = readings(typed), a = readings(answer);
  return t.some((x) => a.includes(x) || (/^-?[\d./]+$/.test(x) && a.some((y) => bare(y) === x)));
}

/** Prépare la question d'une carte. `turn` fait tourner les façons, `box` règle l'effort (null : jamais vue), `back` : elle vient d'être ratée. */
export function quizOf(card: FlashCard, peers: readonly FlashCard[], { box, turn, back, random = Math.random }: { box: number | null; turn: number; back: boolean; random?: () => number }): Quiz {
  if (back || !card.short) return { way: "carte" };
  // les leurres viennent de la même compétence : ce sont les confusions utiles, et chacun n'est juste que pour SA question
  const others = peers.filter((p) => p.short && p.id !== card.id && p.skill === card.skill && p.a !== card.a && p.q !== card.q);
  const can: Record<AskWay, boolean> = { carte: true, choix: others.length >= 3, envers: others.length >= 3, vrai: others.length >= 1, ecrire: typable(card.a) };
  const ways = BY_BOX[Math.min(box ?? 0, BY_BOX.length - 1)]!.filter((w) => can[w]), way = ways[turn % ways.length]!;
  if (way === "choix" || way === "envers") {
    const k = way === "choix" ? "a" : "q";
    return { way, good: card[k], options: shuffled([card[k], ...shuffled(others, random).slice(0, 3).map((o) => o[k])], random) };
  }
  if (way === "vrai") { const good = random() < 0.5; return { way, good, shown: good ? card.a : shuffled(others, random)[0]!.a }; }
  return { way };
}
