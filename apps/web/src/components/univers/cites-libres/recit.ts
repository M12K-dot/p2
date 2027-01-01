import { cites as C } from "@p2/pedagogy/client";
import type { CitesModel } from "@p2/game/src/cites-libres/types";
import type { CitesT } from "@/i18n/cites";
import type { MatchView } from "@/server/univers/service";
import { place } from "./lecture";

type Ev = MatchView["log"][number]["events"][number];
export const sieges = (v: MatchView): CitesModel["seats"] => v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready }));
/** La couleur de guilde d'un siège, celle que montre la scène. */
export function campDe(v: Pick<MatchView, "mode" | "world">, seat: number): number | undefined { const w = v.world as { ens?: C.Enseigne[]; camp?: number[]; team?: number[] } | null, k = (w?.camp ?? w?.team)?.[seat]; return k === undefined ? undefined : w?.ens?.[k]?.teinte; }
/** Modes où tout le monde gagne ensemble, ou en camp. */
export const EQUIPE = new Set(["la-guilde", "la-conquete-des-territoires", "la-diplomatie", "le-gouvernement", "les-guerres-de-guildes", "les-missions-collectives", "la-construction-de-ville", "le-conseil-des-guildes", "la-grande-menace", "les-classes-de-personnages", "la-revolution", "le-monde-vivant"]);
/** Ce qui change peu la partie : on l'abrège quand il y a beaucoup de monde. */
const MINCE = new Set(["rate", "expedition", "discours", "pierre", "autre-plan", "produit", "troc", "halle-vide", "livre", "bulletin", "charge", "convainc", "voyage", "harpon", "paravent", "etincelle", "metier", "talent", "tache", "touche-juste", "parle", "seme", "recolte", "batit", "projet", "offre", "pont-nul", "seche", "reverdit", "ami"]);

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. Les noms des choses viennent de la vue d'avant. */
export function narrate(v: MatchView, events: Ev[], p: CitesT, avant: Pick<MatchView, "mode" | "world"> = v): string[] {
  const e = p.ev, M = p.mots, me = v.me, w = avant.world as Record<string, unknown>, ens = ((w?.ens ?? []) as C.Enseigne[]), g = (i?: number) => (ens[i ?? 0] ? M.guilde(ens[i ?? 0]!) : "?"), who = (i?: number): string | null => (i === undefined || i === me ? null : v.seats[i]?.short ?? "?");
  const line = (x: Ev): string | null => {
    const a = who(x.s), n = x.n ?? 0, t = x.t ?? 0, o = x.o ?? 0, P = () => place(avant, t);
    switch (x.k) {
      case "rate": return e.rate(a); case "retenue": return e.retenue;
      case "expedition": return e.expedition(a, P(), n); case "ile-prise": case "ile-basculee": return e.ile(g(o), P()); case "semaine": return e.semaine;
      case "discours": return e.discours(a, M.evenements[o]!, g(t)); case "rallie": return e.rallie(g(t), M.evenements[o]!); case "adopte": return e.adopte(M.evenements[o]!);
      case "pierre": return e.pierre(a, M.batiments[n]!); case "autre-plan": return e.autre(a); case "etage": return e.etage(M.batiments[o]!, n); case "charme": return e.charme(n);
      case "denonce": return e.denonce(g(o), g(t)); case "traite": return e.traite(g(o), g(t), M.genres[n]!); case "offre": return e.offre(g(o), g(t), M.genres[n]!); case "reception": return e.reception(g(o), n); case "revenu": return e.revenu(g(o), n); case "terme": return e.terme(g(o), g(t), n); case "rupture": return e.rupture(g(t), n);
      case "produit": return e.produit(a, n, M.biens[t]!.toLowerCase()); case "halle-vide": return e.vide(a); case "troc": return e.troc(a, M.biens[o]!.toLowerCase(), M.biens[t]!.toLowerCase()); case "livre": return e.livre(a, n);
      case "elue": return e.elue(M.figures[n]!); case "bulletin": return e.bulletin(a, M.lois[n]!); case "loi": return e.loi(M.lois[n]!); case "loi-sortie": return e.sortie(M.lois[n]!); case "jauge-monte": return e.monte(M.jauges[t]!, n); case "jauge-baisse": return e.baisse(M.jauges[t]!, n); case "pas-siege": return e.siege; case "besoin": return e.besoin(M.jauges[t]!.toLowerCase(), n);
      case "charge": return e.charge(a, M.troupes[n]!.toLowerCase(), t + 1); case "pont": return e.pont(g(o), t + 1); case "pont-nul": return e.nul(t + 1); case "porte": return e.porte(g(o), t + 1);
      case "charte": return e.charte(M.specs[n]!); case "convainc": { const q = (w as unknown as C.GuildeView).table?.[t]; return q ? e.convainc(a, M.metiers[q.metier]!.toLowerCase()) : null; } case "recrue": return e.recrue(M.metiers[n]!.toLowerCase()); case "recrue-hors": return e.hors(M.metiers[n]!); case "ami": return e.ami; case "depart": return e.depart(M.metiers[n]!.toLowerCase()); case "fondee": return e.fondee;
      case "arrivage": return e.arrivage(g(t), M.biens[o]!.toLowerCase(), n); case "penurie": return e.penurie(g(t), M.biens[o]!.toLowerCase(), n);
      case "voyage": return x.o === undefined ? e.voyages(a, n) : e.voyage(a, M.biens[o]!.toLowerCase(), g(t), n);
      case "harpon": return e.harpon(a); case "paravent": return e.paravent(a, P()); case "etincelle": return e.etincelle(a, P()); case "rallumee": return e.rallumee(P()); case "blesse": return e.blesse; case "tenu": return e.tenu(P()); case "noyee": return e.noyee(P()); case "gronde": return e.gronde; case "chasse": return e.chasse;
      case "metier": return e.metier(a, M.metiers[n]!.toLowerCase()); case "evolue": return e.evolue(a, M.branches[n]![t]!.toLowerCase()); case "talent": { const q = (w as unknown as C.MetiersView).obstacles?.[t]; return q ? e.talent(a, M.obstacles[q.genre]!.toLowerCase()) : null; } case "franchi": return e.franchi(M.obstacles[n]!.toLowerCase());
      case "tache": case "tache-finie": { const q = (w as unknown as C.MissionsView).taches?.[t]; return q ? (x.k === "tache" ? e.tache(a, M.taches[q.genre]!.toLowerCase()) : e.finie(M.taches[q.genre]!.toLowerCase())) : null; } case "elan": return e.elan; case "etape": return e.etape(n);
      case "nouvelle-loi": return e.nouvelle(M.nouvelles[n]!.toLowerCase()); case "gene": return e.gene(M.genes[n]!.toLowerCase()); case "touche-juste": case "parle": return e.argument(a, M.args[n]!.toLowerCase(), x.k === "touche-juste"); case "convaincu": return e.convaincu(t + 1); case "loi-tombe": return e.tombe(M.genes[n]!); case "girouette": return e.girouette;
      case "seme": return e.seme(a, n); case "recolte": return e.recolte(a, n); case "batit": return e.batit(a, n); case "saison": return e.saison(M.saisons[n]!);
      case "projet": return e.projet(a, M.projets[n]!.toLowerCase(), P()); case "fait": return e.fait(M.projets[n]!.toLowerCase(), P()); case "vent": return e.souffle; case "seche": return e.seche(P()); case "reverdit": return e.reverdit(P()); case "monde-attend": return e.attend; case "tient": return e.tient;
      default: return null;
    }
  };
  // son propre raté d'abord, comme dans la scène
  const rang = (x: Ev) => (x.k === "retenue" || (x.k === "rate" && x.s === me) ? 2 : x.s === me && me !== null ? 1 : 0), all = [...events].sort((x, y) => rang(y) - rang(x)).map((x) => ({ x, l: line(x) })).filter((q): q is { x: Ev; l: string } => !!q.l);
  return [...new Set((all.length <= 9 ? all : all.filter((q) => !MINCE.has(q.x.k) || (q.x.s === me && me !== null)).slice(0, 12)).map((q) => q.l))];
}
/** Une ligne d'état dans l'en-tête. */
export function hud(v: MatchView, p: CitesT): string[] {
  const w = v.world as { scores?: number[]; mine: number | null } | null; if (!w) return [];
  switch (v.mode) { case "les-missions-collectives": { const x = v.world as C.MissionsView; return [`${x.etape} / ${x.etapes}`]; } case "la-construction-de-ville": { const x = v.world as C.ConstructionView; return [`${x.charme} / ${x.but}`]; } case "les-classes-de-personnages": { const x = v.world as C.MetiersView; return [`${x.pas} / ${x.but}`]; } default: return w.scores && w.mine !== null && w.scores[w.mine] !== undefined ? [p.pts(w.scores[w.mine]!)] : []; }
}
