import type { BatailleView, ElitesView, ExamenView, IleView, ProfesseurView, SurvivantView, TraitreView, TraqueView, CasiersView } from "@p2/pedagogy/client";
import type { universFr } from "@/i18n/univers";
import type { MatchView } from "@/server/univers/service";

type T = (typeof universFr)["f"];
type Ev = MatchView["log"][number]["events"][number];

/** Le nom d'un siège ; le sien est suivi de « toi », sinon le joueur ne sait pas qu'on parle de lui. */
export const nameOf = (v: MatchView, t: T, i?: number): string => { const s = i === undefined ? undefined : v.seats[i]; return s ? (i === v.me ? `${s.short} (${t.play.you.toLowerCase()})` : s.short) : ""; };

/** Le récit des neuf derniers modes, fait par fait. `null` : la scène le montre assez. */
export function tellNeuf(v: MatchView, x: Ev, t: T): string | null {
  const n = t.neuf, e = n.ev, name = (i?: number) => nameOf(v, t, i), a = name(x.s), b = name(x.o), k = x.t ?? 0, q = x.n ?? 0, own = x.s === v.me && v.me !== null, team = (i: number) => t.lobby.team[i]!.toLowerCase();
  // une erreur ne lance rien et ne retire rien : c'est écrit tel quel
  if (x.k === "rate") return own ? e.missOwn : e.miss(a);
  switch (v.mode) {
    case "la-traque": switch (x.k) {
      case "ecoute": return e.ecoute(a, n.place[k]!, q); case "marche": return own ? e.marche(a, n.place[k]!) : null; case "vu": return e.vu(a, n.place[k]!); case "froid": return e.froid(a); case "trace": return e.trace(a, n.place[x.o ?? 0]!, q);
      case "filet": return e.filet(a); case "filet-vide": return e["filet-vide"](a); case "bond": return e.bond(n.place[x.o ?? 0]!, q); case "fuite": return e.fuite(n.place[x.o ?? 0]!); case "pris": return e.pris; case "matin": return e.matin;
    } return null;
    case "protection-du-professeur": switch (x.k) {
      case "barre": return e.barre(a, n.lane[k]!); case "the": return e.the(a); case "pret": return e.pret(a); case "salve": return e.salve(n.lane[k]!, q); case "tir": return e.tir(a, n.lane[k]!); case "casse": return e.casse(a); case "bute": return e.bute(n.lane[k]!); case "mord": return e.mord(n.lane[k]!, q); case "vague": return e.vague(q); case "efface": return e.efface; case "copie": return e.copie;
    } return null;
    case "operation-ile": switch (x.k) {
      case "sac": return e.sac(a, n.tool[x.x ?? ""]!); case "sac-plein": return e["sac-plein"](a, n.tool[x.x ?? ""]!); case "depart": return e.depart; case "cache": return e.cache(a, n.tool[x.x ?? ""]!); case "vivres": return e.vivres(a); case "pas": return e.pas(a); case "outil": return e.outil(a, n.tool[x.x ?? ""]!, q === 1);
      case "cordees": return e.cordees; case "effort": return q >= 100 ? null : e.effort(q); case "tempete": return e.tempete; case "etape": return e.etape(n.leg[x.x ?? ""]!); case "allume": return e.allume; case "plus-de-vivres": return e["plus-de-vivres"];
    } return null;
    case "examen-impossible": switch (x.k) {
      case "souffle": return e.souffle(a, b); case "cases": return e.cases(a, k + 1, q); case "partie": return e.partie(k + 1); case "relit": return e.relit(a, k + 1); case "change": return e.change(k + 1, q + 1); case "cloche": return e.note(q);
    } return null;
    case "eleve-traitre": switch (x.k) {
      case "sabote": return e.sabote; case "atelier": return e.atelier(n.shop[k]!, q, x.o ?? 0); case "vu-poser": return e["vu-poser"](b); case "rien-vu": return e["rien-vu"]; case "voix": return e.voix(a, b); case "demasque": return e.demasque(a); case "innocent": return e.innocent(a, q); case "partage": return e.partage; case "assemblee": return e.assemblee; case "envol": return e.envol; case "cloue": return e.cloue(q);
    } return null;
    case "dernier-survivant": switch (x.k) {
      case "tache": return e.tache(a, q); case "immobile": return e.immobile(a); case "chute": return e.chute(a); case "cape": return e.cape(a); case "cape-tombe": return e["cape-tombe"](a); case "tient": return e.tient(a); case "encre": return e.encre(a, b); case "souffle": return e.souffle(a, b); case "dernier": return e.dernier(a); case "gong": return e.gong; case "tous-tombes": return e["tous-tombes"]; case "resserre": return e.resserre;
    } return null;
    case "conseil-des-elites": {
      const c = n.champion[(v.world as ElitesView).champions[k]?.code ?? "basalte"]![0]; if (!own && v.me !== null && !["battu", "sommet"].includes(x.k)) return null;
      switch (x.k) { case "patience": return e.patience(a); case "contre": return e.contre(a, c, q); case "botte": return e.botte(a, c, q); case "copie": return e.copie2(a, c); case "pare": return e.pare(a, c); case "champion": return e.championMarque(c, a, q); case "repousse": return e.repousse(a, c); case "battu": return e.battu(a, c); case "sommet": return e.sommet(a); } return null;
    }
    case "vol-des-notes": switch (x.k) {
      case "cadenas": return e.cadenas; case "bloque": return e.bloque(a, b); case "vole": return e.vole(a, b, q); case "trop-tard": return e["trop-tard"](a); case "ecrit": return e.ecrit(a, q); case "sonnerie": return e.sonnerie;
    } return null;
    case "bataille-generale": switch (x.k) {
      case "pousse": return e.pousse(a, n.floor[k]!); case "tient": return e.tenu(a, n.floor[k]!); case "rallie": return e.rallie(a, n.floor[k]!); case "bloc": return e.bloc(n.floor[k]!); case "ligne": return e.ligne(team(x.o ?? 0), n.floor[k]!); case "pris": return e.etage(team(x.o ?? 0), n.floor[k]!); case "rouvert": return e.rouvert(n.floor[k]!); case "deferlante": return e.deferlante(team(k)); case "cloche": return e.cloche; case "matieres": return e.matieres;
    } return null;
    default: return null;
  }
}
/** Dans une grande partie, les gestes de chacun s'effacent devant ce qui change la partie. */
export const MINOR_NEUF = ["marche", "froid", "tir", "pas", "cases", "relit", "voix", "tache", "tient", "encre", "souffle", "vole", "trop-tard", "ecrit", "bloque", "pousse", "rallie", "pret"] as const;

/** L'état de la partie, sur la ligne du haut. */
export function hudNeuf(v: MatchView, t: T): string[] {
  const n = t.neuf, h = n.hud, me = v.me;
  switch (v.mode) {
    case "la-traque": { const w = v.world as TraqueView; return [`${h.wheels} ${w.wheels}/${w.need}`, h.zone(w.zone.length)]; }
    case "protection-du-professeur": { const w = v.world as ProfesseurView; return [`${h.hearts} ${w.hearts}/${w.max}`, `${h.tea} ${w.tea}`]; }
    case "operation-ile": { const w = v.world as IleView; return [w.packing ? h.packing : h.leg(w.at + 1, w.legs.length), `${h.food} ${Math.floor(w.food)}`]; }
    case "examen-impossible": { const w = v.world as ExamenView; return [`${h.note} ${w.note}/20`, ...(w.blank ? [h.blank(w.blank)] : [])]; }
    case "eleve-traitre": { const w = v.world as TraitreView; return [`${h.pieces} ${w.total}/${w.need}`, ...(w.vote ? [h.vote] : [])]; }
    case "dernier-survivant": { const w = v.world as SurvivantView; return [...(me === null || w.agents[me]!.out !== null ? [] : [`${h.lives} ${w.agents[me]!.lives}`]), h.left(w.left)]; }
    case "conseil-des-elites": { const w = v.world as ElitesView, m = w.me; return !m ? [] : m.done ? [h.topped] : [h.champion(m.at + 1, w.champions.length), h.duel(m.mine, w.champions[m.at]!.goal, m.his, w.goal)]; }
    case "vol-des-notes": { const w = v.world as CasiersView; return me === null ? [] : [`${h.locker} ${w.agents[me]!.total}`]; }
    case "bataille-generale": { const w = v.world as BatailleView; return [`${h.fronts} ${w.held[w.team ?? 0]}/${w.sweep}`]; }
    default: return [];
  }
}
