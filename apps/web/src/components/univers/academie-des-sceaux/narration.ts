import type { sceaux } from "@p2/pedagogy/client";
import type { AcademieText } from "@/i18n/univers-academie";
import type { MatchView } from "@/server/univers/service";

type Ev = MatchView["log"][number]["events"][number];
/** Remplit une phrase à trous. */
const dire = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k: string) => String(v[k] ?? ""));
const MINEURS = new Set(["frappe", "sceau-brise", "lit", "lit-rate", "frappe-juste", "frappe-avalee", "elan", "appui", "faux-pas", "touche", "duel-vide", "noeud", "blesse", "souffle", "souffle-rate", "retour", "technique", "technique-ratee", "prix", "garde", "debout", "frapper", "puiser", "rate", "manque", "dresse", "bouscule"]);

/** Ce que `t` ou `x` désigne, selon le mode. */
function cible(v: MatchView, x: Ev, t: AcademieText): string {
  const k = x.t ?? 0;
  switch (v.mode) {
    case "exorcisme": return x.k === "signe" ? t.signs[x.n ?? 0]!.toLowerCase() : t.seals[k]!;
    case "tournoi-des-ecoles": return t.schools[k] ?? "";
    case "missions-d-exorcisme": return t.act.places[k] ?? "";
    case "combat-des-fleaux": return t.act.jobs[(v.world as sceaux.CombatView).foes[k]?.job ?? ""]?.[0] ?? "";
    default: return "";
  }
}
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: AcademieText): string[] {
  const name = (i?: number) => (i === undefined ? "" : (v.seats[i]?.short ?? "")), said = t.ev[v.mode] ?? {};
  const all = events.flatMap((x) => { const s = said[x.k]; if (!s) return []; const w = x.x ?? ""; return [{ x, l: dire(s, { a: name(x.s), b: name(x.o), n: x.n ?? 0, t: cible(v, x, t), x: (t.act.techs[w]?.[0] ?? t.act.laws[w]?.[0] ?? (w === "frappe" ? t.act.simple : w)).toLowerCase() }).replace(/^\S/, (c) => c.toUpperCase()) }]; });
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
    default: return [];
  }
}
