/**
 * Le Code secret (enquête). Un message intercepté : chaque lettre est devenue un nombre.
 *
 * Six CLÉS, une par matière, rendent chacune quelques lettres. À tout moment on peut DÉCHIFFRER :
 * écrire le message entier. Plus on le devine tôt, plus il rapporte ; trois erreurs, et le papier
 * s'efface. Les messages ne sont écrits qu'ici : le navigateur ne reçoit que des nombres et les
 * lettres déjà rendues.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { KEYS } from "./affaire";

const MESSAGES: readonly { fr: string; en: string }[] = [
  { fr: "LE RENDEZ VOUS EST SOUS LE PONT A MINUIT", en: "THE MEETING IS UNDER THE BRIDGE AT MIDNIGHT" }, { fr: "LA CLE DORT DANS LA BOITE DU VIOLON", en: "THE KEY SLEEPS INSIDE THE VIOLIN CASE" },
  { fr: "SUIVEZ LE CHAT IL CONNAIT LE CHEMIN", en: "FOLLOW THE CAT IT KNOWS THE WAY" }, { fr: "LE MASQUE EST CACHE DERRIERE LE RIDEAU ROUGE", en: "THE MASK IS HIDDEN BEHIND THE RED CURTAIN" },
  { fr: "NE CROYEZ PAS LA PENDULE DE LA GARE", en: "DO NOT TRUST THE CLOCK AT THE STATION" }, { fr: "LA CLOCHE SONNERA TROIS FOIS AVANT LE DEPART", en: "THE BELL WILL RING THREE TIMES BEFORE WE LEAVE" },
  { fr: "LE GARDIEN DU PHARE A GARDE LA CARTE", en: "THE LIGHTHOUSE KEEPER HAS KEPT THE MAP" }, { fr: "BRULEZ CE MOT APRES AVOIR TOUT RETENU", en: "BURN THIS NOTE ONCE YOU KNOW IT BY HEART" },
  { fr: "LE BATEAU PART QUAND LA BRUME SE LEVE", en: "THE BOAT LEAVES WHEN THE FOG LIFTS" }, { fr: "TROIS LANTERNES VERTES VEULENT DIRE DANGER", en: "THREE GREEN LANTERNS MEAN DANGER" },
  { fr: "LE LIVRE BLEU CONTIENT UNE PAGE BLANCHE", en: "THE BLUE BOOK HOLDS ONE BLANK PAGE" }, { fr: "DEMANDEZ LE MENU DU JEUDI AU MARCHE", en: "ASK FOR THE THURSDAY MENU AT THE MARKET" },
];
export const CodeRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(10).default(8), tries: z.int().min(1).max(5).default(3), keyShort: z.int().min(4).max(6).default(5),
  solved: z.int().min(0).max(100).default(30), left: z.int().min(0).max(30).default(8), key: z.int().min(0).max(20).default(3),
});
type R = z.infer<typeof CodeRules>;
type Lang = "fr" | "en";
type Sheet = { text: string; code: Record<string, number>; of: Record<string, number> };
type Desk = { keys: boolean[]; tries: number; done: number | null; out: boolean; right: number; wrong: string[] };
export type CodeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; keys: number; sheets: Record<Lang, Sheet>; topics: Topic[]; desks: Desk[]; over: boolean };
export type CodeChoice = { key: number } | { solve: string };
/** Un signe du message : son nombre et, s'il est rendu, sa lettre. null : un espace. */
export type Sign = { n: number; c: string | null } | null;
export type CodeView = {
  round: number; rounds: number; last: boolean; glued: boolean; signs: Record<Lang, Sign[]>; keys: { topic: string; subject: string; open: boolean; /** Signes que cette clé rendrait. */ gives: Record<Lang, number> }[];
  tries: number; max: number; wrong: string[]; closed: boolean; agents: { keys: number; closed: boolean; out: boolean }[]; plain: Record<Lang, string> | null;
};
/** Majuscules sans accents ni espaces : on juge les lettres, pas la frappe. */
export const plainOf = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");

function cipher(text: string, keys: number, r: Rng): Sheet {
  const letters = [...new Set(text.replace(/ /g, ""))], count = (c: string) => [...text].filter((x) => x === c).length, numbers = r.shuffle(Array.from({ length: 26 }, (_, i) => i + 1));
  // les lettres fréquentes sont partagées entre les clés : aucune ne donne tout d'un coup
  const sorted = r.shuffle(letters).sort((a, b) => count(b) - count(a)), order = r.shuffle(Array.from({ length: keys }, (_, i) => i));
  return { text, code: Object.fromEntries(letters.map((c, i) => [c, numbers[i]!])), of: Object.fromEntries(sorted.map((c, i) => [c, order[(Math.floor(i / keys) % 2 ? keys - 1 - (i % keys) : i % keys)]!])) };
}

export const code: Engine<CodeState, CodeChoice, CodeView, R> = {
  rules: CodeRules, variants: ["classique", "sans-espaces"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), keys = o.short ? o.rules.keyShort : KEYS, m = r.pick(MESSAGES);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, keys, sheets: { fr: cipher(m.fr, keys, r), en: cipher(m.en, keys, r) }, topics: drawTopics(o.topics, keys, r), desks: o.seats.map(() => ({ keys: Array.from({ length: keys }, () => false), tries: o.rules.tries, done: null, out: false, right: 0, wrong: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.done === null && !s.desks[i]!.out,
  check(s, i, raw) {
    const text = field(raw, "solve");
    if (typeof text === "string" || s.round >= s.rounds) { if (typeof text !== "string" || text.length > 120 || plainOf(text).length < 3) throw new RuleError("invalide"); return { solve: text.trim() }; }
    const key = asIndex(field(raw, "key"), s.keys);
    if (s.desks[i]!.keys[key]) throw new RuleError("deja-ouverte");
    return { key };
  },
  demand: (s, i, c) => ("key" in c ? { topic: s.topics[c.key]!.id, difficulty: s.desks[i]!.keys.filter(Boolean).length >= 3 ? levelOf(s.base + 1) : s.base } : null),
  bot(s, i, r) {
    const me = s.desks[i]!, shut = me.keys.map((k, n) => (k ? -1 : n)).filter((n) => n >= 0), share = 1 - shut.length / s.keys;
    if (!shut.length || s.round >= s.rounds || (share >= 0.6 && r.next() < 0.45)) return { solve: r.next() < share ** 1.5 ? s.sheets.fr.text : "JE NE SAIS PAS" };
    return { key: r.pick(shut) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice; if (!c) continue;
      if ("solve" in c) {
        if ([s.sheets.fr, s.sheets.en].some((x) => plainOf(x.text) === plainOf(c.solve))) { me.done = s.round; ev.push({ k: "code-casse", s: m.seat }); continue; }
        me.tries--; me.wrong.push(c.solve.slice(0, 60)); ev.push({ k: "code-rate", s: m.seat, n: me.tries, to: [m.seat] }); if (me.tries <= 0) { me.out = true; ev.push({ k: "encre-effacee", s: m.seat }); }
        continue;
      }
      if (!hit(m)) { ev.push({ k: "cle-coincee", s: m.seat, t: c.key, to: [m.seat] }); continue; }
      me.keys[c.key] = true; me.right++; ev.push({ k: "cle", s: m.seat, t: c.key, to: [m.seat] });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.done !== null || d.out)) { s.over = true; ev.push({ k: "message-lu" }); return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!, all = s.over || (me?.done ?? null) !== null, glued = s.variant === "sans-espaces" && !all;
    const signs = (x: Sheet): Sign[] => [...x.text].filter((c) => !glued || c !== " ").map((c) => (c === " " ? null : { n: x.code[c]!, c: all || me?.keys[x.of[c]!] ? c : null })), gives = (x: Sheet, k: number) => [...x.text].filter((c) => c !== " " && x.of[c] === k).length;
    return {
      round: s.round, rounds: s.rounds, last: s.round >= s.rounds, glued, signs: { fr: signs(s.sheets.fr), en: signs(s.sheets.en) }, keys: s.topics.map((t, k) => ({ topic: t.label, subject: t.subject, open: !!me?.keys[k], gives: { fr: gives(s.sheets.fr, k), en: gives(s.sheets.en, k) } })),
      tries: me?.tries ?? s.r.tries, max: s.r.tries, wrong: [...(me?.wrong ?? [])], closed: me ? me.done !== null || me.out : false, agents: s.desks.map((d) => ({ keys: d.keys.filter(Boolean).length, closed: d.done !== null, out: d.out })), plain: s.over ? { fr: s.sheets.fr.text, en: s.sheets.en.text } : null,
    };
  },
};
function end(s: CodeState): Outcome {
  const won = s.desks.map((d) => d.done !== null), shut = s.desks.map((d) => d.keys.filter((k) => !k).length), pts = s.desks.map((d, i) => d.right * s.r.key + (won[i] ? s.r.solved + shut[i]! * s.r.left : 0)), ranks = ranked(pts);
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "message-dechiffre" : "message-perdu", results: s.desks.map((d, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: pts[i]!, stars: (won[i] ? clamp(1 + Number(shut[i]! >= 1) + Number(shut[i]! >= 2 && d.tries === s.r.tries), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
