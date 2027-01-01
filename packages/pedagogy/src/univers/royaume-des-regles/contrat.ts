/**
 * Le Contrat. On ne se bat pas avant d'avoir signé.
 *
 * Deux joueurs face à face. À chaque acte, chacun propose une clause, sans voir celle de l'autre. Puis on
 * signe, ou l'on raye la clause d'en face : une seule rature pour toute la partie. Le duel se joue alors
 * sous les clauses restantes, qui valent pour les deux. Écrire la bonne condition compte autant que répondre.
 */
import { RuleError, clamp, clone, drawTopics, field, levelOf, type Topic } from "../moteur";
import { bilan, mode, nombre, oui, parmi, sujet, tables, z, type Base, type Coup, type Sujet } from "./commun";
import { CLAUSES, type Clause } from "./listes";

const Rules = z.object({ actes: z.int().min(1).max(5).default(3), shortActes: z.int().min(1).max(3).default(2), duels: z.int().min(2).max(5).default(3), shortDuels: z.int().min(1).max(4).default(2), facile: z.int().min(1).max(10).default(2), dur: z.int().min(1).max(12).default(3), ratures: z.int().min(0).max(3).default(1) });
type R = z.infer<typeof Rules>;
type Table = { j: [number, number | null]; clauses: { c: Clause; de: 0 | 1; rayee: boolean }[]; suite: [number, number]; reussi: number };
export type ContratState = Base & { r: R; duels: number; topics: Topic[]; tables: Table[]; offres: Clause[][]; ratures: number[]; pts: number[] };
export type ContratChoice = { clause: Clause } | { signe: boolean } | { t: number; dur: boolean };
export type ContratView = {
  phase: "proposer" | "signer" | "duel"; acte: number; actes: number; duel: number; duels: number; offres: Clause[]; sujets: Sujet[]; ratures: number; mine: 0 | 1 | null;
  moi: number; lui: number | null; clauses: { c: Clause; de: 0 | 1; rayee: boolean }[]; pts: number[]; tables: { a: number; b: number | null }[]; /** Ce que vaut une question simple, puis une dure. */ valeurs: [number, number];
};
const pas = (s: ContratState) => (s.round - 1) % (2 + s.duels), acte = (s: ContratState) => Math.floor((s.round - 1) / (2 + s.duels)), phase = (s: ContratState) => (pas(s) === 0 ? "proposer" : pas(s) === 1 ? "signer" : "duel");
const tableDe = (s: ContratState, i: number) => { const k = s.tables.findIndex((t) => t.j.includes(i)); return { t: s.tables[k]!, c: (s.tables[k]!.j[0] === i ? 0 : 1) as 0 | 1 }; };
const sujetsDe = (s: ContratState) => [0, 1, 2].map((k) => s.topics[(acte(s) * 3 + pas(s) * 2 + k) % s.topics.length]!);
const vaut = (t: Table, c: Clause) => t.clauses.some((x) => x.c === c && !x.rayee);

/** Les points de ce tour de duel, clauses comprises. */
function compter(s: ContratState, t: Table, coups: (Coup<{ t: number; dur: boolean }> | null)[]): number[] {
  const tot = t.j.map((i) => (i === null ? 0 : s.pts[i]!)), last = pas(s) === 1 + s.duels, both = !!coups[0] && !!coups[1];
  return coups.map((x, k) => {
    if (!x) return 0; let p = vaut(t, "sobre") ? s.r.facile : x.c.dur ? s.r.dur + (vaut(t, "ardu") ? 2 : 0) : s.r.facile;
    if (vaut(t, "sans-indice") && x.net) p += 1; if (vaut(t, "elan") && t.suite[k as 0 | 1] >= 1) p += 2; if (vaut(t, "accord") && both) p += 2;
    if (vaut(t, "premier-seul") && t.reussi === 0 && !both) p += 3; if (vaut(t, "remontee") && tot[k]! < tot[1 - k]!) p *= 2; if (vaut(t, "dernier-mot") && last) p *= 2;
    return p;
  });
}
export const contrat = mode<ContratState, ContratChoice, ContratView, R>({
  rules: Rules, variants: ["classique", "aveugle"], seats: { min: 2, max: 40, fill: 2 }, teams: 2,
  setup(o, r, b) {
    const duels = o.short ? o.rules.shortDuels : o.rules.duels, actes = o.short ? o.rules.shortActes : o.rules.actes;
    return { ...b, r: o.rules, duels, rounds: actes * (2 + duels), topics: drawTopics(o.topics, Math.max(6, Math.min(12, o.topics.length)), r), tables: tables(o.seats).map((j) => ({ j, clauses: [], suite: [0, 0], reussi: 0 })), offres: o.seats.map(() => r.shuffle(CLAUSES).slice(0, 3)), ratures: o.seats.map(() => o.rules.ratures), pts: o.seats.map(() => 0) };
  },
  quiz: (s) => phase(s) === "duel",
  check(s, i, raw) {
    if (phase(s) === "proposer") return { clause: parmi(raw, "clause", s.offres[i]!) };
    if (phase(s) === "signer") { const signe = oui(raw, "signe"), { t, c } = tableDe(s, i); if (!signe && (!s.ratures[i] || !t.clauses.some((x) => x.de !== c))) throw new RuleError("plus-de-rature"); return { signe }; }
    if (field(raw, "dur") !== undefined && typeof field(raw, "dur") !== "boolean") throw new RuleError("invalide"); return { t: nombre(raw, "t", 0, 2), dur: field(raw, "dur") === true };
  },
  demand: (s, _i, c) => ("t" in c ? { topic: sujetsDe(s)[c.t]!.id, difficulty: levelOf(s.base + Number(c.dur)) } : null),
  bot(s, i, r) {
    const { t, c } = tableDe(s, i), foe = t.j[1 - c]!, me = s.pts[i]!, him = foe === null ? 0 : s.pts[foe]!, fort = s.ia[i]! > 0.7;
    if (phase(s) === "proposer") { const want: Clause[] = me < him ? ["remontee", "dernier-mot"] : fort ? ["ardu", "elan", "sans-indice"] : ["accord", "sobre"]; return { clause: s.offres[i]!.find((x) => want.includes(x)) ?? r.pick(s.offres[i]!) }; }
    if (phase(s) === "signer") { const x = t.clauses.find((y) => y.de !== c); return { signe: !(s.ratures[i]! > 0 && x && ((x.c === "remontee" && him < me) || r.next() < 0.18)) }; }
    return { t: r.int(0, 2), dur: r.next() < (vaut(t, "ardu") ? 0.75 : vaut(t, "sobre") ? 0 : s.ia[i]! - 0.25) };
  },
  play(s, coups, r, ev, last) {
    const by = new Map(coups.map((x) => [x.seat, x]));
    for (const t of s.tables) {
      if (phase(s) === "proposer") {
        t.clauses = []; t.suite = [0, 0]; t.reussi = 0;
        // une même clause proposée des deux côtés n'est écrite qu'une fois
        t.j.forEach((i, k) => { const c = i === null ? undefined : (by.get(i)?.c as { clause: Clause } | undefined)?.clause; if (c && !t.clauses.some((x) => x.c === c)) { t.clauses.push({ c, de: k as 0 | 1, rayee: false }); ev.push({ k: "clause", s: i!, x: c, to: s.variant === "aveugle" ? [i!] : t.j.filter((x): x is number => x !== null) }); } });
      } else if (phase(s) === "signer") {
        t.j.forEach((i, k) => { if (i === null) return; const c = by.get(i)?.c as { signe: boolean } | undefined; if (c?.signe !== false) return; s.ratures[i]!--; for (const x of t.clauses) if (x.de !== k) { x.rayee = true; ev.push({ k: "rature", s: i, x: x.c, to: t.j.filter((y): y is number => y !== null) }); } });
        ev.push({ k: "signe", to: t.j.filter((y): y is number => y !== null) });
      } else {
        const two = t.j.map((i) => (i === null ? null : (by.get(i) as Coup<{ t: number; dur: boolean }> | undefined) ?? null)), pts = compter(s, t, two);
        t.j.forEach((i, k) => { if (i === null) return; if (two[k]) { t.reussi++; t.suite[k as 0 | 1]++; s.pts[i]! += pts[k]!; ev.push({ k: "marque", s: i, n: pts[k]!, to: t.j.filter((y): y is number => y !== null) }); } else t.suite[k as 0 | 1] = 0; });
      }
    }
    if (phase(s) === "duel" && pas(s) === 1 + s.duels) s.offres = s.offres.map(() => r.shuffle(CLAUSES).slice(0, 3));
    if (!last) return null;
    const won = (i: number) => { const { t, c } = tableDe(s, i), foe = t.j[1 - c]!; return s.pts[i]! > 0 && (foe === null || s.pts[i]! > s.pts[foe]!); }, draw = s.tables.every((t) => t.j[1] !== null && s.pts[t.j[0]] === s.pts[t.j[1]]);
    return bilan(s, { reason: draw ? "egalite" : "contrat-rempli", won, scores: s.pts });
  },
  view(s, i) {
    const { t, c } = tableDe(s, i ?? s.tables[0]!.j[0]), hide = s.variant === "aveugle" && phase(s) !== "duel" && !s.over;
    return {
      phase: phase(s), acte: acte(s) + 1, actes: s.rounds / (2 + s.duels), duel: clamp(pas(s) - 1, 0, s.duels), duels: s.duels, offres: i === null ? [] : [...s.offres[i]!], sujets: sujetsDe(s).map(sujet), ratures: i === null ? 0 : s.ratures[i]!, mine: i === null ? null : c,
      moi: t.j[c]!, lui: t.j[1 - c] ?? null, clauses: phase(s) === "proposer" && !s.over ? [] : clone(t.clauses).filter((x) => !hide || x.de === c), pts: [...s.pts], tables: s.tables.map((x) => ({ a: x.j[0], b: x.j[1] })), valeurs: [s.r.facile, s.r.dur],
    };
  },
});
