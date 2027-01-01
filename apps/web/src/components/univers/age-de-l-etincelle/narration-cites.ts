import type { CatastropheView, CivilisationView, CommerceView, ConseilView, IndustrieView, MarcheView } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";
import { dec, type Ev, type T } from "./narration";

export const projet = (w: ConseilView, k: number, t: T) => { const p = w.projects[k]!; return t.forum.project(t.forum.needs[p.need]!, t.forum.ways[p.way]!); };
/** Le récit et l'état du port, du conseil, de la ville, de la vallée et de la halle. */
export function lineCites(v: MatchView, x: Ev, a: string, t: T): string | null {
  const n = x.n ?? 0, k = x.t ?? 0, o = x.o ?? 0, b = v.seats[o]?.short ?? "";
  switch (v.mode) {
    case "le-commerce-des-civilisations": { const e = t.port.ev, g = t.port.goods; switch (x.k) {
      case "produit": return e.produit(a, g[k]!, n); case "produit-rate": return e["produit-rate"](a); case "echange": return e.echange(a, b, g[k]!, g[n]!); case "comptoir": return e.comptoir(a, g[k]!, g[n]!); case "sans-preneur": return e["sans-preneur"](a); case "offre-ratee": return e["offre-ratee"](a); case "etage": return e.etage(a, k, n); case "batit-rate": return e["batit-rate"](a);
    } return null; }
    case "le-conseil-scientifique": { const e = t.forum.ev, w = v.world as ConseilView, p = t.forum.pillars[k]!; switch (x.k) {
      case "projet": return e.projet(t.forum.project(t.forum.needs[k]!, t.forum.ways[n]!)); case "argument": return e.argument(a, p); case "bafouille": return e.bafouille(a); case "reponse": return e.reponse(a, p); case "doute": return e.doute(a, p, low(projet(w, o, t))); case "doute-rate": return e["doute-rate"](a); case "vote": return e.vote(a, low(projet(w, o, t))); case "retenu": return e.retenu(low(projet(w, o, t)));
    } return null; }
    case "la-catastrophe": { const e = t.town.ev, p = t.town.places[k]!; switch (x.k) {
      case "protege": return e.protege(a, p); case "repare": return e.repare(a, p); case "abrite": return e.abrite(a, p); case "geste-rate": return e["geste-rate"](a); case "frappe": return e.frappe[x.x ?? ""] ?? null; case "tient": return e.tient(p); case "fend": return e.fend(p, dec(t, n)); case "tombe": return e.tombe(p, dec(t, n));
    } return null; }
    case "l-industrialisation": { const e = t.mill.ev; switch (x.k) {
      case "doux": return e.doux(a, dec(t, n)); case "fort": return e.fort(a, dec(t, n)); case "arret": return e.arret(a); case "plante": return e.plante(a); case "plant-rate": return e["plant-rate"](a); case "filtre": return e.filtre(a); case "filtre-rate": return e["filtre-rate"](a); case "epuise": return e.epuise[k]!; case "repousse": return e.repousse(n); case "alerte": return e.alerte[k]!;
    } return null; }
    case "le-marche-des-inventions": { const e = t.hall.ev, f = t.hall.fields[k]!; switch (x.k) {
      case "etude": return e.etude(a, f); case "etude-ratee": return e["etude-ratee"](a); case "plan": return e.plan(a, f); case "auteur": return e.auteur(a, f, n); case "achat": return e.achat(a, f); case "achat-rate": return e["achat-rate"](a); case "vente": return e.vente(a, f, n); case "invendu": return e.invendu(a); case "droits": return e.droits(a, n); case "cours": return e.cours;
    } return null; }
    case "la-civilisation-ultime": { const e = t.city.ev, q = t.city.quarters[k]!; switch (x.k) {
      case "recolte": return e.recolte(a, t.city.stock[k]!, dec(t, n)); case "geste-rate": return e["geste-rate"](a); case "soigne": return e.soigne(a); case "batit": return e.batit(a, q, dec(t, n)); case "chantier-rate": return e["chantier-rate"](a); case "manque": return e.manque; case "etage": return e.etage(q, n); case "repas": return e.repas(dec(t, n)); case "faim": return e.faim(dec(t, n)); case "evenement": return e.evenement[x.x ?? ""] ?? null;
    } return null; }
    default: return null;
  }
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
export const MINOR_CITES = ["produit", "produit-rate", "comptoir", "sans-preneur", "offre-ratee", "batit-rate", "argument", "bafouille", "doute-rate", "vote", "protege", "repare", "abrite", "geste-rate", "doux", "fort", "arret", "plante", "plant-rate", "filtre", "filtre-rate", "etude", "etude-ratee", "achat", "achat-rate", "vente", "invendu", "droits", "soigne", "batit", "chantier-rate", "repas"];
export function hudCites(v: MatchView, t: T): string[] {
  const me = v.me;
  switch (v.mode) {
    case "le-commerce-des-civilisations": { const w = v.world as CommerceView, x = me === null ? null : w.traders[me]!; return x ? [t.port.points(x.points), t.port.stage(x.stage)] : []; }
    case "le-conseil-scientifique": { const w = v.world as ConseilView; return [t.forum.phases[w.phase]!, ...(w.mine === null ? [] : [t.forum.solid(dec(t, w.projects[w.mine]!.solid))])]; }
    case "la-catastrophe": { const w = v.world as CatastropheView; return [t.town.hearts(dec(t, Math.max(0, w.limit - w.lost)), w.limit)]; }
    case "l-industrialisation": { const w = v.world as IndustrieView; return [t.mill.goods(Math.round(w.made), Math.round(w.quota)), t.mill.forest(Math.round(w.forest)), t.mill.river(Math.round(w.river))]; }
    case "le-marche-des-inventions": { const w = v.world as MarcheView; return w.mine ? [t.hall.tokens(w.mine.tokens), t.hall.plans(w.mine.plan.filter(Boolean).length)] : []; }
    case "la-civilisation-ultime": { const w = v.world as CivilisationView; return [t.city.hud(dec(t, w.done), dec(t, w.goal)), t.city.spirit(dec(t, w.spirit), w.spiritMax)]; }
    default: return [];
  }
}
