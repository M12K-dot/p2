import type { EcritView, EliminatoiresView, ForetView, GuetView, LivraisonView, ParcheminsView, PiegesView, PromotionView, RelaisView, StrategieView, TournoiView, VoileView } from "@p2/pedagogy/client";
import type { Epreuves } from "@/i18n/trois-epreuves";
import type { MatchView } from "@/server/univers/service";
import { MOI } from "@/i18n/trois-epreuves-moi";
import { TRIOS } from "./art";

type Ev = MatchView["log"][number]["events"][number];
/** Ce qui se passe chez les autres et que tout le monde a intérêt à savoir. */
const LOUD = new Set(["tour", "affame", "double", "moitie", "accepte", "refuse", "vol", "monte", "redescend", "unisson", "arrive", "sortie", "alerte", "livre", "brisee", "clair", "aveugle", "recu", "arrete", "vainqueur"]);

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: readonly Ev[], t: Epreuves, sub: (code: string) => string): string[] {
  const e = t.ev, trio = TRIOS.has(v.mode), me = v.me, mine = me === null ? -1 : Math.floor(me / 3), name = (i?: number) => (i === undefined || i < 0 ? "" : i === me ? MOI : v.seats[i]?.short ?? ""), team = (k?: number) => (k === undefined ? "" : t.words.team(k + 1)), camp = (k: number) => t.lobby.camp[k] ?? "";
  const thing = (i?: number) => t.act.things[(v.world as VoileView).things[i ?? 0]?.kind ?? ""] ?? "", field = (i?: number) => { const c = (v.world as TournoiView).fields[i ?? 0]?.subject; return c ? sub(c) : "?"; };
  const near = (x: Ev): boolean => {
    if (me === null) return true;
    if (trio) { const k = x.s !== undefined ? Math.floor(x.s / 3) : x.t; return (x.s === undefined && x.t === undefined) || k === mine || x.t === mine || (v.mode === "parchemins-sacres" && x.o === mine) || LOUD.has(x.k); }
    if (v.mode === "eliminatoires" || v.mode === "tournoi-final") return x.s === me || x.o === me || (x.s === undefined && x.o === undefined) || (LOUD.has(x.k) && events.length < 30);
    if (v.mode === "test-de-strategie") return x.s === undefined || x.s === me;
    if (v.mode === "la-grande-promotion") return x.s === undefined || x.s === me || x.o === me;
    return true;
  };
  const line = (x: Ev): string | null => {
    const a = name(x.s), b = name(x.o), n = x.n ?? 0, T = team(x.t ?? (x.s === undefined ? undefined : Math.floor(x.s / 3)));
    if (x.k === "attente") return e.attente(v.mode === "test-de-strategie" ? camp(x.t ?? 0) : T);
    switch (v.mode) {
      case "examen-ecrit": switch (x.k) { case "juste": return e.juste(a, n); case "doublon": return e.doublon(a); case "souffle": return e.souffleE(a); case "tache": return e.tache(a); case "surpris": return e.surpris(a); case "dix-juste": return e.dixJuste(a); case "accepte": return e.accepte(T); case "refuse": return e.refuse(T); case "double": return e.double(T); case "moitie": return e.moitie(T); } return null;
      case "foret-de-la-mort": switch (x.k) { case "tourne": return e.tourne(T); case "cueille": return e.cueille(a); case "guide": return e.guide(a); case "marche": return e.marche(T); case "attaque": return e.attaque(T, n); case "evite": return e.evite(T); case "tour": return e.tour(T); case "affame": return e.affame(T); case "nuit": return e.nuit; } return null;
      case "parchemins-sacres": { const O = x.o === (v.world as ParcheminsView).teams.length ? e.wardens : team(x.o); switch (x.k) { case "epie": return e.epie(a, T); case "epie-rate": return e["epie-rate"](a); case "synchro": return e.synchro3(T); case "vol-rate": return e["vol-rate"](T, O); case "repousse": return e.repousse(T, O); case "vide": return e.vide(T, O); case "vol": return e.vol(T, O); case "prend": return e.prend(T, x.x === "soleil" ? t.act.sun : t.act.moon); case "redescend": return e.redescend(T); case "monte": return e.monte(T); case "tour": return e.tourP(T); } return null; }
      case "eliminatoires": switch (x.k) { case "geste-rate": return e["geste-rate"](a); case "maitre-rate": return e["maitre-rate"]; case "geste": return e.geste(a, t.act.gestures[x.x ?? ""] ?? "", n); case "maitre": return e.maitreG(t.act.gestures[x.x ?? ""] ?? "", n); case "vainqueur": return e.vainqueur(a, b); case "maitre-gagne": return e["maitre-gagne"](b); case "nul": return e.nul(a, b); case "recu": return e.recu(a); case "arrete": return e.arrete(a); case "tirage": return e.tirage(n); } return null;
      case "tournoi-final": switch (x.k) { case "prep-rate": return e["prep-rate"]; case "entraine": return e.entraine(field(x.t)); case "observe": return e.observe; case "souffle": return e.souffleT(a); case "gong": return e.gong; case "assaut-rate": return e["assaut-rate"](a); case "maitre-rate": return e["maitre-rate"]; case "assaut": return e.assaut(a, field(x.t), n, x.x === "garde"); case "maitre": return e.maitreT(field(x.t), n); case "vainqueur": return e.vainqueur(a, b); case "maitre-gagne": return e["maitre-gagne"](b); case "tableau": return e.tableau(n); } return null;
      case "equipes-de-trois": switch (x.k) { case "relais": return e.relais(a, n); case "rattrape": return e.rattrape(a, b); case "tombe": return e.tombe(a); case "place": return e.place(a); case "unisson": return e.unisson(T, n); case "frappe": return e.frappe(a); case "synchro": return e.synchroR(T, String((x.x ?? "").split(",").filter(Boolean).length), n); case "silence": return e.silence(T); case "etape": return e.etape(n); } return null;
      case "champ-des-pieges": switch (x.k) { case "suit": return e.suit(a); case "glisse": return e.glisse(a); case "desamorce": return e.desamorce(a); case "passe": return e.passe(a); case "effondre": return e.effondre(a); case "sorti": return e.sorti(a); case "hesite": return e.hesite(a); case "arrive": return e.arriveP(a); case "recule": return e.recule(a); case "brume-tombe": return e["brume-tombe"]; } return null;
      case "mission-d-infiltration": switch (x.k) { case "guette": return e.guette(a); case "copie": return e.copie(a); case "copie-ratee": return e["copie-ratee"](a); case "rampe": return e.rampe(a); case "marche": return e.marcheG(a); case "court": return e.court(a); case "immobile": return e.immobile(a); case "bruit": return e.bruit(a); case "vu": return e.vu(a); case "rapporte": return e.rapporte(a, n); case "alerte": return e.alerte(T); case "sortie": return e.sortie(T); case "jour": return e.jour; } return null;
      case "test-de-strategie": switch (x.k) { case "chef": return e.chef(a, (x.t ?? 0) + 1); case "chef-bloque": return e["chef-bloque"](a, (x.t ?? 0) + 1); case "colline": return e.colline(camp(x.t ?? 0), (x.o ?? 0) + 1, n); case "colline-nulle": return e["colline-nulle"]((x.o ?? 0) + 1); } return null;
      case "mission-de-livraison": switch (x.k) { case "ouvre": return e.ouvre(a); case "sauve": return e.sauve(a); case "tampon": return e.tampon(a); case "fele": return e.fele(a, n); case "heurte": return e.heurte(a, n); case "brisee": return e.brisee(T); case "cale": return e.cale(a); case "porte": return e.porte(a); case "avance": return e.avance(T, n); case "arret": return e.arret(T); case "livre": return e.livre(T, n); case "soir": return e.soir; } return null;
      case "voile-d-illusion": switch (x.k) { case "vacille": return e.vacille(a, thing(x.t)); case "solide": return e.solide(a, thing(x.t)); case "trouble": return e.trouble(a, thing(x.t)); case "dechire": return e.dechire(a); case "clair": return e.clair(T); case "erreur": return e.erreur(a, thing(x.t)); case "aveugle": return e.aveugle(T); case "resiste": return e.resiste(a); case "nuit-tombe": return e["nuit-tombe"]; } return null;
      case "la-grande-promotion": switch (x.k) { case "sure": return e.sure(a); case "audace": return e.audace(a); case "entraide": return e.entraide(a, b); case "trebuche": return e.trebuche(a); case "releve": return e.releve(a, b); case "avis": return e.avis(n); } return null;
    }
    return null;
  };
  return events.filter(near).flatMap((x) => { const l = line(x); return l ? [l.includes(MOI) ? t.you(l) : l] : []; }).slice(0, 14);
}

/** Les deux ou trois chiffres qui comptent, sous le nom du mode. */
export function hud(v: MatchView, t: Epreuves): string[] {
  const h = t.hud, k = Math.floor((v.me ?? 0) / 3), c = t.colon;
  switch (v.mode) {
    case "examen-ecrit": { const w = v.world as EcritView; return [`${h.points}${c}${w.teams[k]!.points}`, `${h.bar}${c}${w.bar}`]; }
    case "foret-de-la-mort": { const w = v.world as ForetView; return [`${h.food}${c}${w.teams[k]!.food}`]; }
    case "eliminatoires": { const w = v.world as EliminatoiresView; return [`${h.draw} ${w.draw}/${w.draws}`, ...(w.me ? [h.record(w.me.wins, w.me.losses)] : [])]; }
    case "tournoi-final": { const w = v.world as TournoiView; return [`${h.stage} ${w.stage}/${w.stages}`]; }
    case "equipes-de-trois": { const w = v.world as RelaisView; return [`${h.leg} ${w.leg}/${w.legs}`, `${h.drive}${c}${w.teams[k]!.drive}`]; }
    case "champ-des-pieges": { const w = v.world as PiegesView, a = v.me === null ? null : w.agents[v.me]!; return a ? [`${h.breath}${c}${a.breath}`] : []; }
    case "mission-d-infiltration": { const w = v.world as GuetView, x = w.teams[k]!; return [`${h.calm}${c}${x.calm}/${w.calmMax}`, `${h.maps}${c}${x.brought}/${w.need}`]; }
    case "test-de-strategie": { const w = v.world as StrategieView, m = w.mine ?? 0; return [`${h.score}${c}${w.score[m]} - ${w.score[1 - m]}`]; }
    case "mission-de-livraison": { const w = v.world as LivraisonView; return [`${h.state}${c}${w.teams[k]!.state}/100`]; }
    case "voile-d-illusion": { const w = v.world as VoileView; return [`${h.scene} ${w.scene}/${w.scenes}`, `${h.sights}${c}${w.sights}`]; }
    case "la-grande-promotion": { const w = v.world as PromotionView; return [`${h.trial} ${w.trial}/3`]; }
    default: return [];
  }
}
