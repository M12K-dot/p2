/**
 * Les cinq façons de mieux retenir, côté calcul : quelle leçon proposer, quand
 * une carte revient, ce que l'élève a déjà écrit. Fonctions pures, sauf la
 * mémoire de l'appareil (un rangement par compte, comme les cartes).
 */
import { calendarDays, daysUntil, type Boxes, type FlashCard } from "./leitner";

export const WAYS = ["tester", "espacer", "melanger", "expliquer", "chemin"] as const;
export type Way = (typeof WAYS)[number];
export const isWay = (v: string): v is Way => (WAYS as readonly string[]).includes(v);
export const WAY_ICON = { tester: "test", espacer: "rythme", melanger: "contraste", expliquer: "phrase", chemin: "image" } as const satisfies Record<Way, string>;

export type WayTip = { kind: string; label: string; text: string };
/** Une leçon du carnet : une compétence, ses cartes, et ce que l'élève en sait déjà. */
export type WayLesson = { id: string; name: string; chapter: string; slug: string; tips: WayTip[]; cards: FlashCard[]; due: boolean; mastery: number | null; lesson?: { href: string; title: string; open: boolean } | null };

/** Cartes qu'on peut retrouver devant une feuille blanche : ni erreur à corriger, ni exemple chiffré à deviner. */
export const sheetCards = (cards: readonly FlashCard[]) => cards.filter((c) => c.kind !== "p" && c.kind !== "e");
/** Ce qu'on raconte en une minute : ce que ça veut dire, quand s'en servir, l'erreur à éviter, puis les cartes à revoir. */
export function talkCards(cards: readonly FlashCard[], rest: (left: FlashCard[], n: number) => FlashCard[], n: number): FlashCard[] {
  const lead = (["s", "q", "p"] as const).flatMap((k) => cards.find((c) => c.kind === k) ?? []).slice(0, n), more = rest(cards.filter((c) => !c.kind), n - lead.length);
  return [...lead.filter((c) => c.kind === "s"), ...more, ...lead.filter((c) => c.kind !== "s")];
}

/** Dans quel ordre proposer les leçons : à revoir, puis déjà travaillées (la plus fragile d'abord), puis le programme. */
export function ranked<T extends Pick<WayLesson, "due" | "mastery">>(lessons: readonly T[]): T[] {
  const rank = (l: T) => (l.due ? 0 : l.mastery !== null ? 1 : 2);
  return lessons.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l) - rank(b.l) || (a.l.mastery ?? 0) - (b.l.mastery ?? 0) || a.i - b.i).map((x) => x.l);
}

/** Trois leçons à alterner : les premières proposées, de chapitres différents tant que c'est possible. */
export function mixPick<T extends Pick<WayLesson, "id" | "slug" | "due" | "mastery">>(lessons: readonly T[], n = 3): T[] {
  const all = ranked(lessons), out: T[] = [];
  for (const l of all) if (out.length < n && !out.some((o) => o.slug === l.slug)) out.push(l);
  for (const l of all) if (out.length < n && !out.includes(l)) out.push(l);
  return out;
}
/** Ordre des exercices : jamais deux fois la même leçon de suite, et pas toujours dans le même ordre. */
export const alternate = (k: number, total: number): number[] => Array.from({ length: total }, (_, i) => (k < 3 ? i % Math.max(1, k) : (i + Math.floor(i / k)) % k));

export type LessonPlan = { id: string; seen: number; next: number; today: FlashCard[]; days: Map<number, number> };
/** Le calendrier d'une leçon : les cartes du jour, et combien reviennent chaque jour. Null tant qu'elle n'y est pas. */
export function planOf(l: Pick<WayLesson, "id" | "cards">, boxes: Boxes, now: number): LessonPlan | null {
  const days = new Map<number, number>(), today: FlashCard[] = [];
  let seen = 0;
  for (const c of l.cards) {
    const d = daysUntil(boxes[c.id], now);
    if (d === null) continue;
    seen++; days.set(d, (days.get(d) ?? 0) + 1);
    if (d === 0) today.push(c);
  }
  return seen ? { id: l.id, seen, next: Math.min(...days.keys()), today, days } : null;
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’']/g, "'").replace(/−/g, "-").replace(/\s+/g, " ").trim();
/**
 * La réponse d'une carte figure-t-elle dans la feuille ? Sert à précocher, jamais
 * à noter : l'élève garde le dernier mot. Une réponse trop courte (« 5 », « ×2 »)
 * se trouverait partout, on ne dit alors rien.
 */
export function foundIn(sheet: string, answer: string): boolean {
  const s = plain(sheet).replace(/ /g, ""), a = plain(answer).replace(/ /g, "");
  if (a.length < 4) return false;
  for (let at = s.indexOf(a); at >= 0; at = s.indexOf(a, at + 1)) {
    const before = s[at - 1] ?? "", after = s[at + a.length] ?? "";
    if (!(/\d/.test(a[0]!) && /[\d.,]/.test(before)) && !(/\d/.test(a.at(-1)!) && /\d/.test(after))) return true;
  }
  return false;
}

// ───────── mémoire de l'appareil ─────────

export type WayLog = { done: Partial<Record<Way, { n: number; at: number }>>; sheets: Record<string, { ok: number; n: number }>; places: string[] };
export const PLACES = 5, PLACE_MAX = 32;
const EMPTY: WayLog = { done: {}, sheets: {}, places: [] };
const key = (userId: string) => `p2.memo.ways.v1.${userId}`;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function readLog(userId: string): WayLog {
  try {
    const v = rec(JSON.parse(localStorage.getItem(key(userId)) ?? "{}"));
    const good = (x: unknown, a: string, b: string) => Number.isFinite(rec(x)[a]) && Number.isFinite(rec(x)[b]);
    return {
      done: Object.fromEntries(Object.entries(rec(v.done)).filter(([k, x]) => isWay(k) && good(x, "n", "at"))) as WayLog["done"],
      sheets: Object.fromEntries(Object.entries(rec(v.sheets)).filter(([, x]) => good(x, "ok", "n"))) as WayLog["sheets"],
      places: Array.isArray(v.places) ? v.places.slice(0, PLACES).map((p) => (typeof p === "string" ? p.slice(0, PLACE_MAX) : "")) : [],
    };
  } catch { return EMPTY; }
}
export function writeLog(userId: string, change: (l: WayLog) => WayLog): WayLog {
  const next = change(readLog(userId));
  try { localStorage.setItem(key(userId), JSON.stringify(next)); } catch { /* mémoire bloquée : l'activité marche quand même */ }
  return next;
}
export const markDone = (userId: string, way: Way, now = Date.now()) => writeLog(userId, (l) => ({ ...l, done: { ...l.done, [way]: { n: (l.done[way]?.n ?? 0) + 1, at: now } } }));
/** Jours écoulés depuis une date, comptés en jours de calendrier. */
export const daysAgo = (at: number, now: number) => Math.max(0, calendarDays(at, now));

/** Mélange (Fisher et Yates), à n'appeler que dans un geste de l'élève : le serveur et le navigateur ne tireraient pas pareil. */
export function shuffled<T>(xs: readonly T[], random: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}
