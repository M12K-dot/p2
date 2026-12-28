import type { ChaineView, GrandeInventionView, RevolutionView } from "@p2/pedagogy/client";
import type { MatchView } from "@/server/univers/service";
import { dec, type Ev, type T } from "./narration";
import { MINOR_CITES, hudCites, lineCites } from "./narration-cites";

/** Le récit et l'état des modes à partir du septième. */
export function lineSuite(v: MatchView, x: Ev, a: string, t: T): string | null {
  const n = x.n ?? 0, k = x.t ?? 0;
  switch (v.mode) {
    case "la-revolution-scientifique": { const e = t.revo.ev, d = t.revo.found[k]!; switch (x.k) {
      case "enseigne": return e.enseigne(a); case "enseigne-rate": return e["enseigne-rate"](a); case "decouvre": return e.decouvre(a, d, n); case "avance": return e.avance(a, d); case "tatonne": return e.tatonne(a, d); case "impasse": return e.impasse(a); case "premier": return e.premier(a, d);
    } return null; }
    case "la-grande-invention": { const e = t.inv.ev, p = t.inv.pieces[(v.world as GrandeInventionView).pieces[k]?.key ?? ""] ?? ""; switch (x.k) {
      case "facon": return e.facon(a, p); case "precision": return e.precision(a, p); case "aide": return e.aide(a, p); case "loupe": return e.loupe(a); case "raye": return e.raye(a, p); case "use": return e.use(p); case "marche": return e.marche(dec(t, n)); case "tient": return e.tient(p); case "casse": return e.casse(p);
    } return null; }
    case "la-chaine-de-production": { const e = t.line.ev, p = t.line.posts[k]!; switch (x.k) {
      case "passe": return e.passe(a, p, dec(t, n)); case "attend": return e.plein(p); case "grain": return e.grain(a, p); case "grippe": return e.grippe(p); case "regle": return e.regle(a, p); case "regle-rate": return e["regle-rate"](a); case "livre": return e.livre(dec(t, n)); case "acompte": return e.acompte; case "retard": return e.retard;
    } return null; }
    default: return lineCites(v, x, a, t);
  }
}
export const MINOR_SUITE = ["enseigne-rate", "tatonne", "impasse", "facon", "precision", "aide", "loupe", "raye", "passe", "grain", "regle", "regle-rate", ...MINOR_CITES];
export function hudSuite(v: MatchView, t: T): string[] {
  switch (v.mode) {
    case "la-revolution-scientifique": { const w = v.world as RevolutionView; if (v.me === null || !w.mine) return []; return [t.revo.count(w.mine.known.filter(Boolean).length), t.revo.points(w.minds[v.me]!.points)]; }
    case "la-grande-invention": { const w = v.world as GrandeInventionView; return [t.inv.machines[w.machine]!, t.inv.hudTest(w.wait), t.inv.hudWeak(dec(t, w.pieces[w.weak]!.quality), dec(t, w.effort))]; }
    case "la-chaine-de-production": { const w = v.world as ChaineView; return [t.line.hud(dec(t, w.made), dec(t, w.goal)), ...(w.deadline === null ? [] : [t.line.due(w.deadline)])]; }
    default: return hudCites(v, t);
  }
}
