import { cites as C } from "@p2/pedagogy/client";
import { ARGUMENT, BIEN, EVENEMENT, GENRE, JAUGE, METIER, MOTIF, OBSTACLE, PROJET, SPEC, TACHE, TRAVAIL, TROUPE, type Nom } from "@p2/game/src/cites-libres/icones";
import { nomPlace } from "@p2/game/src/cites-libres/plan";
import type { CitesT } from "@/i18n/cites";
import type { MatchView } from "@/server/univers/service";
import type { Draft, Val } from "./choix";

/** Ce que montre la scène, dit en mots : le nom de chaque choix, et où en est la partie. Rien ici ne décide. */
type V = Pick<MatchView, "mode" | "world" | "subjects">;
export type Dit = { t: string; note?: string; icone?: Nom };
/** Nombre de colonnes de la grille d'un mode, pour nommer ses places comme la scène. */
export const COLONNES: Record<string, number> = { "la-conquete-des-territoires": 4, "la-construction-de-ville": 4, "la-grande-menace": C.LARGE, "le-monde-vivant": C.L5 };
export const place = (v: Pick<MatchView, "mode">, i: number) => nomPlace(i, COLONNES[v.mode] ?? 4);
const signe = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
export const matiere = (v: V, x: C.Sujet | undefined) => (x ? v.subjects[x.subject] ?? x.subject : "");
/** Talents d'un métier, écrits. */
const talents = (p: CitesT, metier: number, branche: number | null) => C.talents(metier, branche).flatMap((n, k) => (n ? [`${p.mots.talents[k]} ${p.nombre(n)}`] : [])).join(", ");
const effets = (p: CitesT, loi: number) => C.LOIS[loi]!.flatMap((n, j) => (n ? [`${p.mots.jauges[j]} ${signe(n)}`] : [])).join(", ");
const liste = (p: CitesT, noms: readonly string[], n: readonly number[]) => n.flatMap((x, i) => (x ? [`${noms[i]} ${x}`] : [])).join(", ") || p.etat.rien;

/** Le nom d'une valeur possible, et ce qu'il faut savoir avant de la choisir. */
export function dire(v: V, cle: string, val: Val, d: Draft, p: CitesT): Dit {
  const M = p.mots, a = p.act, n = Number(val);
  switch (cle) {
    case "spec": return { t: M.specs[n]!, note: liste(p, M.metiers, C.CHARTES[n]!), icone: SPEC[n]! };
    case "motif": return { t: p.guilde.motifs[n]!, icone: MOTIF[n]! };
    case "v": { const x = (v.world as C.GuildeView).table[n]!, w = v.world as C.GuildeView; return { t: M.metiers[x.metier]!, note: `${C.manque(w)[x.metier] ? a.utile : a.inutile}, ${a.part(x.part)}`, icone: METIER[x.metier]! }; }
    case "act": return { t: p.acts[val]!, icone: ({ proposer: "passage", rompre: "rompre", recevoir: "recevoir", produire: "produire", echanger: "echanger", livrer: "livrer", paravent: "paravent", harpon: "harpon", rallumer: "lanterne" } as Record<string, Nom>)[val]! };
    case "genre": { const w = v.world as C.DiplomatieView, b = w.mine === null ? null : w.besoin[w.mine]; return { t: M.genres[n]!, note: `${p.genres[n]}${b ? ` ${a.rapporte(b[n]!)}` : ""}`, icone: GENRE[n]! }; }
    case "a": {
      if (v.mode === "le-conseil-des-guildes") { const w = v.world as C.ConseilView, e = typeof d.e === "number" ? d.e : null, s = w.soutien[n]; return { t: M.guilde(w.ens[n]!), note: [e === null ? null : `${a.aime(w.gout[n]![e]!)}, ${a.avance(Math.round(w.conviction[n]![e]! * 10) / 10, w.max)}`, s === null || s === undefined ? a.hesite : a.soutient(M.evenements[w.evs[s]!]!)].filter(Boolean).join(", "), icone: MOTIF[w.ens[n]!.motif]! }; }
      const w = v.world as C.DiplomatieView, b = w.besoin[n]; return { t: M.guilde(w.ens[n]!), note: [`${w.scores[n]}`, b ? liste(p, M.genres, b) : "?"].join(p.colon), icone: MOTIF[w.ens[n]!.motif]! };
    }
    case "figure": return { t: M.figures[n]!, note: `${M.jauges[C.domaine(n)]} +${(v.world as C.GouvernementView).lead}`, icone: JAUGE[C.domaine(n)]! };
    case "loi": return { t: M.lois[n]!, note: effets(p, n), icone: "loi" };
    case "bien": case "donne": case "prend": {
      const t = { t: M.biens[n]!, icone: BIEN[n]! };
      if (v.mode === "le-marche-mondial") { const w = v.world as C.MarcheView, here = w.mine === null ? 0 : w.port[w.mine]!, to = typeof d.vers === "number" ? d.vers : null; return { ...t, ...(to === null ? {} : { note: a.achat(w.prix[here]![n]!, w.prix[to]![n]!) }) }; }
      const w = v.world as C.EconomieView, mine = w.mine === null ? 0 : w.stock[w.mine]![n]!; return { ...t, note: cle === "prend" ? p.etat.halle(String(w.halle[n])).replace(/\.$/, "") : a.avance(mine, w.store) };
    }
    case "c": { const w = v.world as C.EconomieView, q = w.commandes[n]!; return { t: liste(p, M.biens, q.besoin), note: a.prix(q.prix), icone: "livrer" }; }
    case "pont": { const w = v.world as C.GuerresView; return { t: a.pont(n + 1), note: matiere(v, w.sujets[n]) }; }
    case "troupe": return { t: M.troupes[n]!, note: p.troupes[n]!, icone: TROUPE[n]! };
    case "t": {
      if (v.mode === "les-saisons-du-monde") { const w = v.world as C.SaisonsView, me = w.mine ?? 0, c = C.CYCLE[w.saison]!, r = C.rendement(w, w.saison, n, w.pousses[me]!, w.materiaux[me]!); return { t: M.travaux[n]!, note: c.ferme === n ? a.ferme : [r.points ? a.gagne(r.points) : `+${r.n}`, c.double === n ? a.double : ""].filter(Boolean).join(", "), icone: TRAVAIL[n]! }; }
      const w = v.world as C.MissionsView, x = w.taches[n]!; return { t: M.taches[x.genre]!, note: `${Math.round((x.fait / x.besoin) * 100)} %`, icone: TACHE[x.genre]! };
    }
    case "plan": { const w = v.world as C.ConstructionView; return { t: M.batiments[w.plans[n]!]!, note: matiere(v, w.sujets[n]), icone: "chantier" }; }
    case "e": { const w = v.world as C.ConseilView, e = w.evs[n]!; return { t: M.evenements[e]!, note: a.avance(w.soutien.filter((x) => x === n).length, w.agree), icone: EVENEMENT[e]! }; }
    case "vers": { const w = v.world as C.MarcheView; return { t: M.guilde(w.ens[n]!), note: matiere(v, w.sujets[n]), icone: MOTIF[w.ens[n]!.motif]! }; }
    case "lots": return { t: a.caisses(n), icone: "caisse" };
    case "metier": return { t: M.metiers[n]!, note: `${talents(p, n, null)}${(v.world as C.MetiersView).conseil === n ? `, ${a.manque}` : ""}`, icone: METIER[n]! };
    case "branche": { const w = v.world as C.MetiersView, m = w.mine === null ? 0 : w.metier[w.mine] ?? 0; return { t: M.branches[m]![n]!, note: talents(p, m, n), icone: METIER[m]! }; }
    case "o": { const w = v.world as C.MetiersView, x = w.obstacles[n]!; return { t: M.obstacles[x.genre]!, note: x.besoin.flatMap((b, k) => (b ? [`${M.talents[k]} ${Math.round(Math.min(1, x.fait[k]! / b) * 100)} %`] : [])).join(", "), icone: OBSTACLE[x.genre]! }; }
    case "nouvelle": return { t: M.nouvelles[n]!, note: p.nouvelles[n]!, icone: (["voix", "vue", "porte"] as const)[n]! };
    case "q": { const w = v.world as C.RevolutionView, q = w.quartiers[n]!; return { t: a.quartier(n + 1), note: `${a.goutDe(M.args[q.gout]!)}, ${Math.round(Math.min(1, q.voix / q.but) * 100)} %, ${matiere(v, w.sujets[n])}`, icone: ARGUMENT[q.gout]! }; }
    case "arg": return { t: M.args[n]!, icone: ARGUMENT[n]! };
    case "p": { const w = v.world as C.VivantView; return { t: M.projets[n]!, note: matiere(v, w.sujets[n]), icone: PROJET[n]! }; }
    case "force": return { t: v.mode === "la-conquete-des-territoires" ? a.forces[n - 1]! : a.deux[n - 1]! };
    case "at": {
      const t = place(v, n);
      switch (v.mode) {
        case "la-conquete-des-territoires": { const w = v.world as C.ConqueteView, o = w.a[n]!; return { t, note: [o < 0 ? a.libre : o === w.mine ? a.tienne : a.chez(M.guilde(w.ens[o]!)), a.vaut(w.valeur[n]!), matiere(v, w.sujets[n])].join(", ") }; }
        case "la-construction-de-ville": { const x = (v.world as C.ConstructionView).sol[n]!; return { t, note: x.b < 0 ? a.vide : `${M.batiments[x.b]}, ${a.etage(x.etages)}` }; }
        case "la-grande-menace": { const w = v.world as C.MenaceView; return { t, note: `${w.brume[n] ? a.brume : a.eclairee}, ${matiere(v, w.sujets[n])}` }; }
        default: return { t };
      }
    }
    default: return { t: String(val) };
  }
}

/** Où en est la partie, en quelques phrases : tout ce que la scène montre et qui change le choix. */
export function etat(v: V, p: CitesT): string[] {
  const e = p.etat, M = p.mots; if (!v.world) return [];
  switch (v.mode) {
    case "la-guilde": { const w = v.world as C.GuildeView; if (w.spec === null) return [e.vote]; const m = C.manque(w); return [m.some(Boolean) ? e.manque(liste(p, M.metiers, m)) : e.pleine]; }
    case "la-conquete-des-territoires": { const w = v.world as C.ConqueteView; return [e.semaine(w.jour, w.days), ...(w.mine === null ? [] : [e.iles(w.scores[w.mine]!)])]; }
    case "la-diplomatie": {
      const w = v.world as C.DiplomatieView, me = w.mine; if (me === null) return []; const mine = w.traites.filter((t) => t.a === me || t.b === me), other = (t: C.Traite) => M.guilde(w.ens[t.a === me ? t.b : t.a]!);
      return [e.besoins(liste(p, M.genres, w.besoin[me]!)), ...(mine.length ? mine.map((t) => (t.rompu === null ? e.traite(other(t), M.genres[t.genre]!, t.fin - w.round + 1) : e.rompu(other(t), t.fin - w.round + 1))) : [e.aucunTraite]), ...w.offres.filter((o) => o.a === me).map((o) => e.offre(M.guilde(w.ens[o.de]!), M.genres[o.genre]!))];
    }
    case "le-gouvernement": { const w = v.world as C.GouvernementView, b = (x: { j: number; n: number }[]) => x.map((q) => `${M.jauges[q.j]} ${q.n}`).join(", "); return [...(w.candidats.length ? [e.vote] : []), `${w.jauges.map((n, j) => e.jauge(M.jauges[j]!, n, w.floor)).join(", ")}.`, ...(w.besoins[0]?.length ? [e.aVenir(b(w.besoins[0]))] : []), ...(w.besoins[1]?.length ? [e.puis(b(w.besoins[1]))] : []), ...(w.lois.length ? [e.lois(w.lois.map((l) => M.lois[l]).join(", "))] : [])]; }
    case "l-economie-du-monde": { const w = v.world as C.EconomieView; return [...(w.mine === null ? [] : [e.stock(liste(p, M.biens, w.stock[w.mine]!)), e.points(w.scores[w.mine]!)]), e.halle(liste(p, M.biens, w.halle))]; }
    case "les-guerres-de-guildes": { const w = v.world as C.GuerresView; return [...w.pont.map((x, k) => e.pont(k + 1, x ? M.guilde(w.ens[x > 0 ? 0 : 1]!) : null, Math.round(Math.abs(x) * 10) / 10)), ...w.rafales.filter((r) => r.round >= w.round).map((r) => e.rafale(r.pont + 1, r.round - w.round))]; }
    case "les-missions-collectives": { const w = v.world as C.MissionsView; return [e.etape(w.etape, w.etapes)]; }
    case "la-construction-de-ville": { const w = v.world as C.ConstructionView; return [e.charme(w.charme, w.but)]; }
    case "le-conseil-des-guildes": { const w = v.world as C.ConseilView; return w.evs.map((x, k) => e.accord(M.evenements[x]!, w.soutien.filter((s) => s === k).length, w.agree)); }
    case "le-marche-mondial": { const w = v.world as C.MarcheView; return [...(w.mine === null ? [] : [e.ici(M.guilde(w.ens[w.port[w.mine]!]!)), e.points(w.scores[w.mine]!)]), ...w.avis.map((x) => e.avis(M.guilde(w.ens[x.port]!), M.biens[x.bien]!, x.n))]; }
    case "la-grande-menace": { const w = v.world as C.MenaceView; return [e.chemin(w.chemin.map(([x, y], k) => (k === 0 && w.gronde ? `${place(v, x)} + ${place(v, y)}` : place(v, x))).join(", ")), e.vie(Math.round((w.vie / w.max) * 100)), e.perdues(w.brume.filter(Boolean).length, w.lost)]; }
    case "les-classes-de-personnages": { const w = v.world as C.MetiersView, m = w.mine === null ? null : w.metier[w.mine] ?? null; return [...(w.round === 1 ? [e.vote] : [e.lanternes(w.pas, w.but)]), ...(m === null || w.round === 1 ? [] : [e.talents(talents(p, m, w.branche[w.mine!] ?? null))])]; }
    case "les-saisons-du-monde": { const w = v.world as C.SaisonsView, c = C.CYCLE[w.saison]!, me = w.mine, next = w.ordre.slice(w.rang + 1).filter((x) => x >= 0).map((x) => M.saisons[x]!); return [e.saison(M.saisons[w.saison]!, M.travaux[c.double]!.toLowerCase(), M.travaux[c.ferme]!.toLowerCase()), ...(next.length ? [e.suite(next.slice(0, 3).join(", "))] : []), ...(me === null ? [] : [e.reserves(w.pousses[me]!, w.materiaux[me]!, w.maisons[me]!), e.points(w.scores[me]!)])]; }
    case "la-revolution": { const w = v.world as C.RevolutionView; if (w.vote) return [e.vote]; return [e.loi(`${M.genes[w.gene]}. ${p.lois[w.gene]!.replace(/\.$/, "")}`), e.quartiers(w.convaincus, w.quota), e.tourne(w.tourne)]; }
    case "le-monde-vivant": { const w = v.world as C.VivantView; return [e.but(w.compte.map((n, k) => `${e.buts[k]} ${n}/${w.but[k]}`).join(", ")), ...(w.tient ? [e.tient] : []), e.vent(w.vent)]; }
    default: return [];
  }
}
/** Les scores à montrer : par guilde, ou par joueur. `null` : le mode se gagne tous ensemble. */
export function tableau(v: Pick<MatchView, "mode" | "world">): { par: "guilde" | "joueur"; ens: C.Enseigne[]; camp: number[] | null; scores: number[]; mine: number | null } | null {
  const w = v.world as { ens?: C.Enseigne[]; camp?: number[]; team?: number[]; scores?: number[]; mine: number | null } | null; if (!w?.scores) return null;
  return v.mode === "le-marche-mondial" || !w.ens ? { par: "joueur", ens: [], camp: null, scores: w.scores, mine: w.mine } : { par: "guilde", ens: w.ens, camp: w.camp ?? w.team ?? null, scores: w.scores, mine: w.mine };
}
