import { royaume, type CampsView, type ClassesView } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Le choix en cours. Il peut être incomplet : `complete` dit quand il peut partir. */
export type Draft = Record<string, unknown> | null;
export const TOURNOI = "le-grand-tournoi-des-jeux";
export const num = (x: unknown): number | null => (typeof x === "number" ? x : null);

/** Au Grand tournoi, l'épreuve en cours se joue comme le jeu dont elle vient : même vue, mêmes choix. */
export function epreuveDe(v: MatchView): MatchView {
  if (v.mode !== TOURNOI || !v.world) return v;
  const w = v.world as royaume.TournoiView, [universe, mode] = w.jeu.split("/") as [string, string];
  return { ...v, universe, mode, world: w.monde, teams: w.teams, variant: "classique", round: w.manche.round, rounds: w.manche.rounds, seats: v.seats.map((s) => ({ ...s, team: w.team[s.i] ?? 0 })) };
}
const LOI = { c: null, f: null, n: null };
const autre = (loi: readonly number[], a: number) => (loi[a]! + 1) % royaume.POSITIONS;

/** Point de départ d'une manche : les réglages ordinaires, et ce que le joueur préférait déjà. */
export function fresh(vue: MatchView, old: Draft = null): Draft {
  const v = epreuveDe(vue); if (!v.world) return null;
  switch (v.mode) {
    case "le-jeu-inconnu": return { p: num(old?.p) ?? 0 };
    case "le-contrat": return (v.world as royaume.ContratView).phase === "duel" ? { dur: old?.dur === true } : null;
    case "le-pari-intellectuel": { const w = v.world as royaume.PariView; return w.annonce ? { mise: Math.min(3, w.maxMise) } : null; }
    case "le-createur-de-jeu": return (v.world as royaume.CreateurView).phase === "composer" ? { niveau: 1, piege: "simple", part: 2 } : null;
    case "la-partie-a-handicap": return { a: num(old?.a) ?? 0 };
    case "le-marche-des-regles": return (v.world as royaume.MarcheView).marche ? null : { dur: old?.dur === true };
    case "la-double-verite": return { jure: false };
    case "le-defi-du-maitre-du-jeu": { const w = v.world as royaume.MaitreView; return w.arbitrage ? { pari: Math.round((v.seats.length - 1) * 0.6) } : { dur: old?.dur === true }; }
    case "classe-contre-classe": { const only = (v.world as ClassesView).only; return only ? { act: only } : null; }
    case "les-deux-camps": return (v.world as CampsView).phase === "final" ? { act: "peser" } : null;
    default: return null;
  }
}
/** Ce que la scène ou le carnet a touché, ajouté au choix en cours. */
export function merge(vue: MatchView, old: Draft, touch: unknown): Draft {
  const v = epreuveDe(vue), c = touch as Record<string, unknown>;
  switch (v.mode) {
    case "le-jeu-inconnu": case "la-double-verite": case "la-realite-inversee": return { ...old, ...c };
    case "le-contrat": case "le-marche-des-regles": return "t" in c || "dur" in c ? { ...old, ...c } : c;
    case "le-pari-intellectuel": return "t" in c ? c : { ...old, ...c };
    case "le-createur-de-jeu": { if ("defi" in c || "voix" in c) return c; const d = { ...old, ...c } as { niveau: number; piege: royaume.Piege; part: number }; return { ...d, part: Math.max(1, Math.min(royaume.budget(d.niveau, d.piege) - 1, d.part)) }; }
    case "la-partie-a-handicap": { const d: Record<string, unknown> = { ...old, ...c }; if (d.charge === null) delete d.charge; if (d.charge === "brouillard") d.t = (v.world as royaume.HandicapView).impose; return d; }
    case "le-defi-du-maitre-du-jeu": { const w = v.world as royaume.MaitreView, d: Record<string, unknown> = { ...old, ...c }; if (num(c.article) !== null && c.position === undefined) d.position = autre(w.loi, c.article as number); return d; }
    case "les-deux-camps": return "on" in c && !("act" in c) ? { act: old?.act === "rallier" ? "rallier" : (v.world as CampsView).agents[c.on as number]?.camp === null ? "observer" : "rallier", on: c.on } : c;
    default: return c;
  }
}
/** Le choix peut-il partir ? Le serveur revérifie tout. */
export function complete(vue: MatchView, d: Draft): boolean {
  const v = epreuveDe(vue); if (!d || !v.world) return false;
  const t = num(d.t) !== null;
  switch (v.mode) {
    case "le-jeu-inconnu": { const w = v.world as royaume.InconnuView, at = num(d.at); return at !== null && num(d.p) !== null && w.cases[at] !== d.p; }
    case "la-regle-cachee": { const w = v.world as royaume.CacheeView, l = d.dire as royaume.Loi | undefined; return l ? royaume.conditions(l) === w.conditions && !w.faux.some((f) => royaume.memeLoi(f, l)) : num(d.carte) !== null; }
    case "le-contrat": return typeof d.clause === "string" || typeof d.signe === "boolean" || t;
    case "le-pari-intellectuel": return (v.world as royaume.PariView).annonce ? num(d.dit) !== null && num(d.mise) !== null : t;
    case "le-createur-de-jeu": return (v.world as royaume.CreateurView).phase === "composer" ? t : num(d.defi) !== null || num(d.voix) !== null;
    case "le-jeu-inverse": return num(d.q) !== null;
    case "la-partie-a-handicap": return t && num(d.a) !== null && (typeof d.charge === "string" || v.me === null || !(v.world as royaume.HandicapView).tete.includes(v.me));
    case "le-jeu-des-alliances": { const w = v.world as royaume.AlliancesView; return w.finale ? Array.isArray(d.allies) && d.allies.length === w.allies : num(d.aide) !== null || d.soi === true; }
    case "le-marche-des-regles": return (v.world as royaume.MarcheView).marche ? "achat" in d : t;
    case "la-double-verite": return num(d.porte) !== null;
    case "le-jeu-a-information-incomplete": return num(d.demande) !== null || num(d.tranche) !== null;
    case "le-defi-du-maitre-du-jeu": return (v.world as royaume.MaitreView).arbitrage ? num(d.article) !== null && num(d.position) !== null && num(d.pari) !== null : t;
    case "la-realite-inversee": return num(d.suite) !== null && typeof d.vrai === "boolean";
    case "le-jeu-sans-hasard": return num(d.trou) !== null;
    case "les-deux-camps": return d.act === "observer" || d.act === "rallier" ? num(d.on) !== null : true;
    default: return true;
  }
}
/** La loi en construction de La Règle cachée, un trait changé. */
export const loiAvec = (d: Draft, k: "c" | "f" | "n", x: number | null): Draft => ({ dire: { ...((d?.dire as royaume.Loi | undefined) ?? LOI), [k]: x } });
export const LOI_VIDE: Draft = { dire: { ...LOI } };
