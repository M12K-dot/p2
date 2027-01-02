import { atelier } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";

/** Le choix en cours. Il peut être à moitié fait ; `complete` dit quand il peut partir. */
export type Draft = Record<string, unknown>;
export const num = (x: unknown): number | null => (typeof x === "number" ? x : null);
export const list = (x: unknown): (number | null)[] => (Array.isArray(x) ? (x as (number | null)[]) : []);
type W = {
  defi: atelier.DefiView; panier: atelier.PanierView; jury: atelier.JuryView; duel: atelier.DuelView; commande: atelier.CommandeView; pression: atelier.PressionView; chef: atelier.ChefView; mystere: atelier.MystereView; recette: atelier.RecetteView;
  innovation: atelier.InnovationView; marche: atelier.MarcheView; consigne: atelier.ConsigneView; specialites: atelier.SpecialitesView; championnat: atelier.ChampionnatView; grand: atelier.GrandDuelView;
};
export type Cle = keyof W;
export const CLE: Record<string, Cle> = { "le-defi-de-creation": "defi", "le-panier-impose": "panier", "le-jury": "jury", "le-duel-de-production": "duel", "la-commande-impossible": "commande", "la-production-sous-pression": "pression", "le-chef-d-equipe": "chef", "le-produit-mystere": "mystere", "la-recette-secrete": "recette", "l-innovation": "innovation", "le-marche-des-creations": "marche", "le-changement-de-consigne": "consigne", "la-bataille-des-specialites": "specialites", "le-championnat-des-createurs": "championnat", "le-grand-duel-d-or": "grand" };
export const monde = <K extends Cle>(v: MatchView, _k: K) => v.world as W[K];

/** Pièces revenues au chef, dans l'ordre où le serveur attend son avis. */
export const revenues = (w: atelier.ChefView) => w.taches.flatMap((t, i) => (t.etat === "livree" ? [i] : []));
/** Tâches que le chef peut donner : les libres, et celles qu'il renvoie. */
export const donnables = (w: atelier.ChefView, d: Draft) => { const back = revenues(w), va = Array.isArray(d.valide) ? (d.valide as (boolean | null)[]) : []; return w.taches.flatMap((t, i) => (t.etat === "libre" || (t.etat === "livree" && va[back.indexOf(i)] === false) ? [i] : [])); };
/** Une tâche à chacun, d'abord dans sa matière. */
export function partage(w: atelier.ChefView, d: Draft): number[] {
  const free = donnables(w, d), out = w.fortes.map(() => -1);
  w.fortes.forEach((f, i) => { const k = free.findIndex((t) => w.taches[t]!.subject === f); if (k >= 0) out[i] = free.splice(k, 1)[0]!; });
  return out.map((x) => (x >= 0 || !free.length ? x : free.shift()!));
}

/** Point de départ d'une manche : ce qui était posé reste posé. */
export function fresh(v: MatchView, old: Draft = {}): Draft {
  if (!v.world) return {};
  switch (CLE[v.mode]) {
    case "defi": { const w = monde(v, "defi"); if (w.phase === "forme") return {}; const vide = w.cases.findIndex((c) => !c); return { ...(vide >= 0 ? { case: vide } : {}), fil: old.fil === true }; }
    case "jury": return { notes: [null, null, null] };
    case "chef": { const w = monde(v, "chef"); return w.phase === "chef" ? { valide: revenues(w).map(() => null), taches: w.fortes.map(() => -1) } : {}; }
    case "recette": { const w = monde(v, "recette"), g = w.gouts.at(-1); return { ordre: g ? [...g.ordre] : w.etapes.map((_, i) => i), doses: g ? [...g.doses] : w.etapes.map(() => 2) }; }
    case "consigne": { const w = monde(v, "consigne"), vide = w.vitrail.findIndex((c) => !c); return vide >= 0 ? { case: vide } : {}; }
    case "championnat": { const w = monde(v, "championnat"); return { cases: w.mienne ? [...w.mienne.cases] : w.plan.cases.map(() => null), au: 0 }; }
    default: return {};
  }
}

/** Ce qu'on vient de toucher, sur la scène ou dans le panneau, ajouté au choix. */
export function merge(v: MatchView, d: Draft, part: Draft): Draft {
  switch (CLE[v.mode]) {
    case "jury": { if (!Array.isArray(part.note)) return { ...d, ...part }; const [i, n] = part.note as [number, number], notes = [...list(d.notes)]; notes[i] = n; return { notes }; }
    case "panier": { const w = monde(v, "panier"); if (num(part.piece) !== null && w.pieces[part.piece as number]!.pris !== null) return d; if (num(part.notion) !== null && w.panier[part.notion as number]!.servie) return d; return { ...d, ...part }; }
    case "commande": {
      const w = monde(v, "commande"), x = num(part.pose); if (x === null) return { ...d, ...part };
      const e = w.etagere[x]!.etat; return e === "cassee" ? d : e === "posee" ? { ...d, ote: d.ote === x ? null : x } : { ...d, pose: x };
    }
    case "pression": { const w = monde(v, "pression"), t = num(part.tache); if (t === null) return { ...d, ...part }; return w.taches[t]!.faite ? d : t === d.tache ? d : { tache: t }; }
    case "mystere": { const w = monde(v, "mystere"), g = num(part.gouter), n = num(part.nommer); if (g !== null) return w.bocaux[g] ? d : { gouter: g }; return n !== null && w.faux.includes(n) ? d : part; }
    case "innovation": { const w = monde(v, "innovation"), o = num(part.oeuvre); if (o !== null) return w.mur[o]!.mienne || w.mur[o]!.or || o === d.oeuvre ? d : { oeuvre: o }; if (num(part.change) !== null && part.change !== d.change) return { oeuvre: d.oeuvre, cite: d.cite === part.change ? undefined : d.cite, change: part.change }; return { ...d, ...part }; }
    case "marche": {
      const w = monde(v, "marche"), f = num(part.fait), e = num(part.etal); if (e !== null) return w.etal[e]!.mienne || w.etal[e]!.moi || e === d.etal ? d : { etal: e }; if (f !== null) return f === d.fait ? d : { fait: f, pieges: [] };
      const b = num(part.bonne), g = list(d.pieges); if (b !== null) return { ...d, bonne: d.bonne === b ? undefined : b, pieges: g.filter((x) => x !== b) };
      const p = num(part.piege); if (p !== null) return { ...d, bonne: d.bonne === p ? undefined : d.bonne, pieges: g.includes(p) ? g.filter((x) => x !== p) : [...g, p].slice(-2) }; return { ...d, ...part };
    }
    case "specialites": { const w = monde(v, "specialites"), o = num(part.defie); if (w.phase === "choix") return num(part.champ) !== null ? { champ: part.champ } : d; if (o !== null) return o === v.me || !w.stands[o]!.public ? d : { defie: o }; const { defie: _defie, ...rest } = d; return { ...rest, ...part }; }
    case "chef": { const n = { ...d, ...part }; if (!Array.isArray(n.taches)) return n; const w = monde(v, "chef"), ok = donnables(w, n); return { ...n, taches: list(n.taches).map((t) => (t !== null && ok.includes(t) ? t : -1)) }; }
    case "defi": return monde(v, "defi").phase === "forme" ? { forme: part.forme ?? d.forme } : { ...d, ...part, ...(num(part.case) !== null && part.case !== d.case ? { piece: undefined } : {}) };
    default: return { ...d, ...part };
  }
}

export function complete(v: MatchView, d: Draft): boolean {
  const has = (...k: string[]) => k.every((x) => num(d[x]) !== null);
  if (!v.world) return false;
  switch (CLE[v.mode]) {
    case "defi": return monde(v, "defi").phase === "forme" ? has("forme") : has("case", "piece");
    case "panier": return has("piece", "notion");
    case "jury": return list(d.notes).length === 3 && list(d.notes).every((x) => num(x) !== null);
    case "duel": return monde(v, "duel").phase === "vote" ? has("vote", "motif") : has("carte");
    case "commande": { const w = monde(v, "commande"); return has("pose") && (has("ote") || w.etagere.filter((x) => x.etat === "posee").length < w.places); }
    case "pression": return has("tache", "rep");
    case "chef": { const w = monde(v, "chef"); return w.phase === "travail" ? has("rep") : Array.isArray(d.valide) && d.valide.length === revenues(w).length && d.valide.every((x) => x !== null) && (!donnables(w, d).length || list(d.taches).some((x) => (x ?? -1) >= 0)); }
    case "mystere": return has("gouter") || has("nommer");
    case "recette": { const n = monde(v, "recette").etapes.length; return new Set(list(d.ordre)).size === n && list(d.doses).length === n && list(d.doses).every((x) => x !== null && x >= 1 && x <= atelier.DOSES); }
    case "innovation": return has("oeuvre", "cite", "change", "rep");
    case "marche": return monde(v, "marche").phase === "atelier" ? has("fait", "bonne") && list(d.pieges).length === 2 : has("etal", "rep");
    case "consigne": return has("case", "teinte", "galbe");
    case "specialites": return monde(v, "specialites").phase === "choix" ? has("champ") : has("defie") || has("expose", "arg");
    case "championnat": return list(d.cases).length > 0 && list(d.cases).every((x) => num(x) !== null);
    case "grand": return has("carte") || has("soutien", "motif");
    default: return false;
  }
}

/** Ce qui part au serveur : le choix, sans les repères de l'écran. */
export function outgoing(v: MatchView, d: Draft): Draft {
  const { au: _au, ...rest } = d;
  if (CLE[v.mode] === "commande") return { pose: rest.pose, ote: rest.ote ?? null };
  return JSON.parse(JSON.stringify(rest)) as Draft;
}
