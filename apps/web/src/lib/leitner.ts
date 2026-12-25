/**
 * Révision espacée des cartes mémo (méthode de Leitner), rangée sur l'appareil,
 * un rangement par compte. Une carte sue passe à la boîte suivante et revient
 * plus tard ; une carte ratée repart de la première.
 */
export type FlashCard = {
  id: string; skill: string; q: string; a: string;
  /** Consigne quand la question ne dit pas quoi faire (« Simplifie »). */
  ask?: string | null;
  /** Ancien identifiant, lié à la place dans le paquet : sert à reprendre les révisions déjà faites. */
  old?: string;
  /** Une technique de la compétence, montrée quand la carte est ratée. */
  tip?: string;
  /** Nature d'une carte de fond (sens, emploi, erreur, exemple, fait) et son nom affiché. */
  kind?: "s" | "q" | "p" | "e" | "f"; label?: string;
  /** Pourquoi c'est la réponse : une phrase montrée au verso. */
  why?: string;
  /** Réponse courte, qu'on peut proposer parmi d'autres ou faire écrire. */
  short?: boolean;
  /** Compétence de la carte, pour retrouver sa leçon. */
  of?: string;
};
export type Boxes = Record<string, { b: number; at: number }>;
/** Jours d'attente avant de revoir une carte, par boîte. */
export const BOXES = [0, 1, 3, 7, 21] as const;
const DAY = 86_400_000, MAX = 2000;
const midnight = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Jours de calendrier entre deux moments (l'heure ne compte pas). */
export const calendarDays = (from: number, to: number) => Math.round((midnight(to) - midnight(from)) / DAY);
/** Dans combien de jours une carte déjà vue revient (0 = aujourd'hui ou en retard) ; null si elle n'a jamais été vue. */
export const daysUntil = (x: { b: number; at: number } | undefined, now: number): number | null => (x ? Math.max(0, BOXES[x.b]! - calendarDays(x.at, now)) : null);
const key = (userId: string) => `p2.memo.v1.${userId}`;

export function readBoxes(userId: string): Boxes {
  try {
    const v = JSON.parse(localStorage.getItem(key(userId)) ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v as Boxes).filter(([, x]) => Number.isInteger(x?.b) && x.b >= 0 && x.b < BOXES.length && Number.isFinite(x.at)));
  } catch { return {}; }
}
/** Rend faux si l'appareil refuse d'enregistrer. */
export function writeBoxes(userId: string, b: Boxes): boolean {
  const kept = Object.entries(b).sort((x, y) => y[1].at - x[1].at).slice(0, MAX);
  try { localStorage.setItem(key(userId), JSON.stringify(Object.fromEntries(kept))); return true; } catch { return false; /* mémoire pleine ou bloquée : la séance continue sans rangement */ }
}
/** « Revient demain » veut dire demain, matin compris : on compte en jours, pas en heures. */
export const isDue = (x: { b: number; at: number } | undefined, now: number) => !daysUntil(x, now);
/** Cartes à voir : d'abord celles déjà commencées, puis les nouvelles ; on alterne les compétences. */
export function dueCards(cards: FlashCard[], boxes: Boxes, now: number): FlashCard[] {
  const due = cards.filter((c) => isDue(boxes[c.id], now));
  return [...mixed(due.filter((c) => boxes[c.id])), ...mixed(due.filter((c) => !boxes[c.id]))];
}
/**
 * Le paquet de la séance : chaque compétence commence à un autre endroit de ses
 * cartes, sinon la première séance ne montrerait que des définitions.
 */
export const staggered = (skills: readonly { cards: FlashCard[] }[]): FlashCard[] =>
  skills.flatMap(({ cards }, i) => { const at = ((i % 3) * Math.ceil(cards.length / 3)) % Math.max(1, cards.length); return [...cards.slice(at), ...cards.slice(0, at)]; });
/** Mélange par compétence : une carte de chacune, puis la deuxième de chacune… */
export function mixed(cards: FlashCard[]): FlashCard[] {
  const by = new Map<string, FlashCard[]>();
  for (const c of cards) by.set(c.skill, [...(by.get(c.skill) ?? []), c]);
  const rows = [...by.values()], out: FlashCard[] = [];
  for (let i = 0; out.length < cards.length; i++) for (const r of rows) if (r[i]) out.push(r[i]!);
  return out;
}
/**
 * Range une carte après l'essai. Ratée : première boîte. Sue le jour prévu : boîte
 * suivante. Sue en avance (« Revoir quand même ») : elle ne bouge pas, sinon quatre
 * passages le même soir la renverraient dans trois semaines.
 */
export function moveCard(boxes: Boxes, id: string, known: boolean, now: number): Boxes {
  const cur = boxes[id];
  if (!known) return { ...boxes, [id]: { b: 0, at: now } };
  if (cur && !isDue(cur, now)) return boxes;
  return { ...boxes, [id]: { b: Math.min(BOXES.length - 1, (cur?.b ?? 0) + 1), at: now } };
}
/** Réunit deux rangements : pour chaque carte, le plus récent l'emporte (autre onglet, stockage bloqué). */
export function mergeBoxes(a: Boxes, b: Boxes): Boxes {
  const out = { ...a };
  for (const [id, x] of Object.entries(b)) if (!out[id] || x.at >= out[id].at) out[id] = x;
  return out;
}
/** Reprend les révisions rangées sous l'ancien identifiant d'une carte. Rend le même objet s'il n'y a rien à reprendre. */
export function adoptBoxes(boxes: Boxes, cards: readonly FlashCard[]): Boxes {
  const moved = cards.filter((c) => c.old && boxes[c.old]);
  if (!moved.length) return boxes;
  const out = { ...boxes };
  for (const c of moved) { out[c.id] ??= boxes[c.old!]!; delete out[c.old!]; }
  return out;
}
export const boxesOf = (cards: FlashCard[], boxes: Boxes): number[] => BOXES.map((_, i) => cards.filter((c) => (boxes[c.id]?.b ?? 0) === i).length);

// ───────── une séance ─────────

/** Une carte ratée revient deux fois au plus dans la séance, jamais juste après elle-même. */
const RETURNS = 2, GAP = 3;
export type Session = { queue: FlashCard[]; total: number; missed: Record<string, number>; first: number; later: number; left: FlashCard[] };
export const startSession = (cards: readonly FlashCard[]): Session => ({ queue: [...cards], total: cards.length, missed: {}, first: 0, later: 0, left: [] });
export function judgeCard(s: Session, known: boolean): Session {
  const [card, ...rest] = s.queue;
  if (!card) return s;
  const times = s.missed[card.id] ?? 0;
  if (known) return { ...s, queue: rest, first: s.first + (times ? 0 : 1), later: s.later + (times ? 1 : 0) };
  const missed = { ...s.missed, [card.id]: times + 1 };
  if (times >= RETURNS || !rest.length) return { ...s, queue: rest, missed, left: [...s.left, card] };
  return { ...s, queue: [...rest.slice(0, GAP), card, ...rest.slice(GAP)], missed };
}
/** Cartes de la séance réglées, pour la barre d'avancement. */
export const settled = (s: Session) => s.first + s.later + s.left.length;
/** Les cartes d'une séance : celles du jour, sinon les moins solides, en gardant pour la fin celles qu'on vient de voir. */
export function pickCards(cards: readonly FlashCard[], boxes: Boxes, now: number, max: number, recent: ReadonlySet<string> = new Set()): FlashCard[] {
  const due = dueCards([...cards], boxes, now);
  if (due.length) return due.slice(0, max);
  const at = (c: FlashCard) => boxes[c.id]!;
  return mixed([...cards].sort((x, y) => Number(recent.has(x.id)) - Number(recent.has(y.id)) || at(x).b - at(y).b || at(x).at - at(y).at).slice(0, max));
}
