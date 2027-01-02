import type { sceaux } from "@p2/pedagogy/client";
import type { AcademieText } from "@/i18n/univers-academie";
import type { MatchView } from "@/server/univers/service";

type Ev = MatchView["log"][number]["events"][number];
/** Remplit une phrase à trous. */
const dire = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? ""));
const MINEURS = new Set(["frappe", "sceau-brise", "lit", "lit-rate", "frappe-juste", "frappe-avalee", "elan", "appui", "faux-pas", "touche", "duel-vide", "noeud", "blesse", "souffle", "souffle-rate", "retour", "technique", "technique-ratee", "prix", "garde", "debout", "frapper", "puiser", "rate", "manque", "dresse", "bouscule", "prend", "trop-tard", "purifie", "purifie-rate", "rend", "mord", "rente", "saigne", "tient", "serie-rompue", "charge-gardee", "suit", "devance", "pari-rate", "glisse", "coud", "barre", "veille", "vacille", "absent", "melee", "pare", "egalite", "conditions", "conditions-ratees", "survit", "chute", "encaisse", "mission", "territoire", "defense", "mosaique", "piege", "barriere", "franchit", "emporte", "loi-refusee", "eclaire", "recoit", "arrache", "noue", "ruban", "lent", "vif", "ferme", "faiblesse-vaincue", "ancre", "guette", "trace", "rien", "cherche", "appelle"]);

/** Une réponse ratée : elle ne change rien, et se dit en premier à celui qui l'a donnée. */
const MANQUES = new Set(["sceau-brise", "lit-rate", "faux-pas", "rate", "souffle-rate", "technique-ratee", "ouverture-ratee", "bouscule", "manque", "purifie-rate", "serie-rompue", "charge-gardee", "coupe-ratee", "glisse", "vacille", "conditions-ratees", "chute"]);

/** Ce que `t` ou `x` désigne, selon le mode. */
function cible(v: MatchView, x: Ev, t: AcademieText): string {
  const k = x.t ?? 0;
  switch (v.mode) {
    case "exorcisme": return x.k === "signe" ? t.signs[x.n ?? 0]!.toLowerCase() : t.seals[k]!;
    case "tournoi-des-ecoles": return t.schools[k] ?? "";
    case "missions-d-exorcisme": return t.act.places[k] ?? "";
    case "combat-des-fleaux": return t.act.jobs[(v.world as sceaux.CombatView).foes[k]?.job ?? ""]?.[0] ?? "";
    case "la-nuit-des-breches": return t.act.districts[k] ?? "";
    case "entrainement-des-exorcistes": return (v.world as sceaux.EntrainementView).spots[k]?.topic ?? "";
    case "chasse-aux-fleaux": return clairiere(k);
    case "les-vingt-fragments": return t.seals[k] ?? "";
    case "la-loi-des-barrieres": return t.loi.colonies[(v.world as sceaux.BarrieresView).zones[k]?.code ?? ""]?.[1] ?? "";
    default: return "";
  }
}
/** Le nom court d'une clairière : sa ligne, puis sa colonne. */
export const clairiere = (k: number) => `${"ABCD"[Math.floor(k / 5)] ?? ""}${(k % 5) + 1}`;
/** Un événement, son lieu s'il en a un, et ce qu'il change. */
export const alerte = (t: AcademieText, k: string, ou: string) => { const e = t.loi.evenements[k]; return e ? `${e[0]}${k === "maree" || k === "offrande" ? `, ${ou}` : ""}. ${e[1]}` : ""; };
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. L'élève y est nommé avec « (toi) ». */
export function narrate(v: MatchView, events: Ev[], t: AcademieText): string[] {
  const name = (i?: number) => (i === undefined ? "" : `${v.seats[i]?.short ?? ""}${i === v.me ? ` (${t.play.you.toLowerCase()})` : ""}`), said = t.ev[v.mode] ?? {};
  const mien = (x: Ev) => (x.k === "retenue" ? 1 : v.me !== null && x.s === v.me && MANQUES.has(x.k) ? 0 : 2), all = [...events].sort((a, b) => mien(a) - mien(b)).flatMap((x) => { const s = x.k === "retenue" ? t.held : said[x.k]; if (!s) return []; const w = x.k === "nomme" ? (t.act.foret.beasts[Number(x.x)] ?? "") : (x.x ?? ""); return [{ x, l: dire(s, { a: name(x.s), b: name(x.o), n: x.n ?? 0, t: cible(v, x, t), x: (v.mode === "la-loi-des-barrieres" ? (x.k === "evenement" ? alerte(t, w, cible(v, x, t)) : (t.loi.lois[w]?.[0] ?? w)) : t.act.techs[w]?.[0] ?? t.act.laws[w]?.[0] ?? t.act.relics[w]?.[0] ?? t.act.forms[w] ?? (w === "frappe" ? t.act.simple : w)).replace(/^\S/, (c) => (x.k === "evenement" ? c : c.toLowerCase())) }).replace(/^\S/, (c) => c.toUpperCase()) }]; });
  if (all.length <= 9) return all.map((r) => r.l);
  // à beaucoup, dix fois « X frappe » n'apprend rien : on garde ce qui change la partie, puis le joueur
  return all.filter((r) => !MINEURS.has(r.x.k) || r.x.s === v.me || r.x.o === v.me).slice(0, 12).map((r) => r.l);
}

/** Une ligne d'état par mode, dans l'en-tête. */
export function hud(v: MatchView, t: AcademieText): string[] {
  const h = t.hud, me = v.me;
  if (!v.world) return [];
  switch (v.mode) {
    case "exorcisme": { const w = v.world as sceaux.ExorcismeView; return [h.plague(w.at + 1, w.total), h.circle(w.circle, w.circleMax)]; }
    case "tournoi-des-ecoles": { const w = v.world as sceaux.TournoiView; return [`${t.schools[0]} ${w.phase === "duel" ? w.laurels[0] + w.duelsWon[0] : w.laurels[0]}`, `${t.schools[1]} ${w.phase === "duel" ? w.laurels[1] + w.duelsWon[1] : w.laurels[1]}`]; }
    case "missions-d-exorcisme": { const w = v.world as sceaux.MissionsView; return [h.calm(w.calm, w.calmMax), h.cleared(Math.min(w.cleared, w.quota), w.quota), ...(me === null ? [] : [h.breath(w.agents[me]!.breath, w.agents[me]!.breathMax)])]; }
    case "techniques-maudites": { const w = v.world as sceaux.TechniquesView; return me === null ? [] : [h.life(w.agents[me]!.life, w.lifeMax), h.points(w.agents[me]!.points)]; }
    case "domaine-absolu": { const w = v.world as sceaux.DomaineView; return me === null ? [] : [h.hold(w.agents[me]!.hold, w.holdMax), h.points(w.agents[me]!.points)]; }
    case "combat-des-fleaux": { const w = v.world as sceaux.CombatView; return [h.circle(w.circle, w.circleMax)]; }
    case "reliques-maudites": { const w = v.world as sceaux.ReliquesView; return me === null ? [] : [h.load(w.load, w.loadMax), h.points(w.agents[me]!.points)]; }
    case "eclair-noir": { const w = v.world as sceaux.EclairView; return me === null ? [] : [h.streak(w.agents[me]!.streak, w.need), h.points(w.agents[me]!.points)]; }
    case "transfiguration": { const w = v.world as sceaux.TransfigurationView; return [...(w.total > 1 ? [h.plague(w.at + 1, w.total)] : []), h.circle(w.circle, w.circleMax)]; }
    case "la-nuit-des-breches": { const w = v.world as sceaux.BrechesView; return [h.lost(w.lost, w.lostMax)]; }
    case "echange-entre-ecoles": { const w = v.world as sceaux.EchangeView, c = w.crew === null ? null : w.crews[w.crew]!; return c ? [h.rope(c.points), ...(c.knots ? [t.act.pont.knots(c.knots)] : [])] : []; }
    case "entrainement-des-exorcistes": { const w = v.world as sceaux.EntrainementView; return me === null ? [] : [h.spots(w.agents[me]!.shut, w.total), h.points(w.agents[me]!.points)]; }
    case "chasse-aux-fleaux": { const w = v.world as sceaux.ChasseView; return [h.beasts(w.caught, w.goal)]; }
    case "les-vingt-fragments": { const w = v.world as sceaux.FragmentsView; return w.phase === "combat" ? [h.ringer(w.hp, w.max), h.circle(w.circle, w.circleMax)] : [h.frags(w.total, 20)]; }
    case "la-loi-des-barrieres": { const w = v.world as sceaux.BarrieresView; return w.moi ? [h.points(w.moi.points), t.loi.colonies[w.zones[w.moi.colonie]!.code]![1]] : []; }
    default: return [];
  }
}
