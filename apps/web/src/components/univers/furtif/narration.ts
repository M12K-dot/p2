import type { CampsView, CibleView, ClassesView, DefensesView, InfiltrationView, MissionView } from "@p2/pedagogy/client";
import type { universFr } from "@/i18n/univers";
import type { MatchView } from "@/server/univers/service";
import { MINOR_NEUF, hudNeuf, tellNeuf } from "./recit-neuf";

type T = (typeof universFr)["f"];
type Ev = MatchView["log"][number]["events"][number];
/** 1,4 en français, 1.4 en anglais. */
const dec = (t: T, n: number) => (t.colon.startsWith(":") ? String(n) : String(n).replace(".", ","));
const TEAM = (t: T, i: number) => t.lobby.team[i]!.toLowerCase();

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: T): string[] {
  const e = t.ev, name = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), part = (i?: number) => { const w = v.world as CibleView; return t.act.parts[w.points[i ?? 0]?.part ?? ""] ?? ""; };
  const shield = (i?: number) => { const w = v.world as DefensesView; return v.subjects[w.shields[i ?? 0]?.subject ?? ""] ?? ""; };
  const line = (x: Ev): string | null => {
    const a = name(x.s), b = name(x.o), n = x.n ?? 0, k = x.t ?? 0;
    if (x.k === "retenue") return e.retenue;
    switch (v.mode) {
      case "la-cible": switch (x.k) {
        case "touche": return e.touche(a, part(k), n); case "rate": return e.rate(a); case "riposte": return e.riposte(a); case "a-terre": return e["a-terre"](a); case "retour": return e.retour(a); case "abri": return e.abri(a); case "abri-rate": return e["abri-rate"](a);
        case "groupe": return e.groupe(part(k), n); case "brise": return e.brise(a, part(k)); case "ressort": return e.ressort; case "colere": return e.colere; case "fin": return e.fin(a);
      } return null;
      case "les-defenses": switch (x.k) {
        case "perce": return e.perce(a, shield(k), n); case "ricochet": return e.ricochet(a); case "observe": return e.observe(a); case "observe-rate": return e["observe-rate"](a); case "eclat": return e.eclat(a, shield(k)); case "coeur-ouvert": return e["coeur-ouvert"]; case "coeur": return e.coeur(a, n); case "coeur-rate": return e["coeur-rate"](a);
      } return null;
      case "classe-contre-classe": switch (x.k) {
        case "synchro": return e.synchro(TEAM(t, k)); case "assaut": return e.assaut(a); case "bouclier": return e.bouclier(a); case "rate": return e.rateClasse(a); case "renvoi": return e.renvoi(TEAM(t, k), n); case "mur": return e.mur(TEAM(t, k), n); case "drapeau": return e.drapeau(TEAM(t, k), x.x ?? ""); case "drapeau-nul": return e["drapeau-nul"](x.x ?? "");
      } return null;
      case "les-deux-camps": switch (x.k) {
        case "camps-choisis": return e["camps-choisis"]; case "agent-double": return e["agent-double"]; case "observe": return e.observeCamp(b, t.camps[k]!); case "observe-rate": return e["observe-rate"](a); case "demasque": return e.demasque(a, t.camps[k]!); case "rallie-rate": return e["rallie-rate"]; case "resiste": return e.resiste(b); case "rallie": return e.rallie(a, b, t.camps[k]!); case "ralliement": return e.ralliement(t.camps[k]!); case "balance": return e.balance(t.camps[n > 0 ? 1 : 0]!, dec(t, Math.abs(n))); case "masques": return e.masques;
      } return null;
      case "la-mission-secrete": switch (x.k) {
        case "bruit": return e.bruit(a, t.rooms[k]!); case "trace": return e.trace(t.rooms[k]!); case "croise": return e.croise(n); case "mission-avance": return e["mission-avance"]; case "mission-faite": return e["mission-faite"]; case "conseil": return e.conseil; case "perce-a-jour": return e["perce-a-jour"](a, b, (t.missions[x.x ?? ""] ?? "").toLowerCase()); case "fausse-piste": return e["fausse-piste"](a, b);
      } return null;
      case "infiltration": switch (x.k) {
        case "leurre": return e.leurre; case "bruit": return e.bruitSeul(a); case "cache": return e.cache(a); case "cache-rate": return e["cache-rate"](a); case "crochete": return e.crochete(a); case "avance": return e.avance(a); case "indice": return e.indice(a); case "dossier": return e.dossier(a); case "repere": return e.repere(a); case "alerte": return e.alerte(n, (v.world as InfiltrationView).alertMax); case "sorti": return e.sorti; case "lumieres": return e.lumieres; case "aube": return e.aube;
      } return null;
      default: return tellNeuf(v, x, t);
    }
  };
  // dans une grande classe, dix fois « X attaque » n'apprend rien : on garde ce qui change la partie, puis le joueur
  const all = events.map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 9) return all.map((r) => r.l);
  const minor = new Set(["touche", "rate", "assaut", "bouclier", "abri", "abri-rate", "perce", "ricochet", "trace", "observe", "observe-rate", ...MINOR_NEUF]);
  return all.filter((r) => !minor.has(r.x.k) || r.x.s === v.me).slice(0, 12).map((r) => r.l);
}

/** Une ligne d'état par mode, sous le décor. */
export function hud(v: MatchView, t: T): string[] {
  const h = t.hud;
  switch (v.mode) {
    case "la-cible": { const w = v.world as CibleView; return [`${h.hp} ${w.hp}/${w.max}`, ...(v.me === null ? [] : [`${h.cover} ${w.agents[v.me]!.cover}`])]; }
    case "les-defenses": { const w = v.world as DefensesView; return w.core ? [h.core] : [`${h.shields} ${w.shields.filter((s) => s.owner !== null).length}/${w.shields.length}`, ...(v.me === null ? [] : [`${w.agents[v.me]!.points} ${t.end.points}`])]; }
    case "classe-contre-classe": { const w = v.world as ClassesView; return [`${t.lobby.team[0]} ${w.sides[0]!.wall}`, `${t.lobby.team[1]} ${w.sides[1]!.wall}`]; }
    case "les-deux-camps": { const w = v.world as CampsView, g = Math.abs(w.gauge); return w.phase === "camp" ? [] : [g ? `${t.camps[w.gauge > 0 ? 1 : 0]} +${dec(t, g)}` : `${h.gauge} 0`]; }
    case "la-mission-secrete": { const w = v.world as MissionView; return [...(w.council ? [h.council] : []), ...(v.me === null ? [] : [`${w.agents[v.me]!.points} ${t.end.points}`])]; }
    case "infiltration": { const w = v.world as InfiltrationView; return [`${h.alert} ${w.alert}/${w.alertMax}`, w.carrier === null ? h.find : w.carrier === v.me ? h.carrierMe : h.carrier(v.seats[w.carrier]!.short), `${h.clues} ${w.clues.filter((c) => c.by !== null).length}/${w.clues.length}`]; }
    default: return hudNeuf(v, t);
  }
}
