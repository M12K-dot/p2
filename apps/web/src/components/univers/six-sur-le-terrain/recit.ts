import { EQUIPES, VILLES } from "@p2/game/src/six-sur-le-terrain/noms";
import type { SixTexte } from "@/i18n/six";
import type { MatchView } from "@/server/univers/service";
import type { AveugleView, ChampionnatView, CoachView, CombinaisonView, MatieresView, PasseView, ReceptionView, RemonteeView, RemplacementView, RivaliteView, RolesView, RondeView, SynchroView } from "./vues";

type Fait = MatchView["log"][number]["events"][number];
const maj = (x: string) => `${x[0]?.toUpperCase() ?? ""}${x.slice(1)}`;
/** Les faits qui parlent d'une équipe et non d'une personne : `t` est son numéro. */
const EQUIPE = new Set(["la-rotation/point", "la-rotation/tourne", "le-match-de-rivalite/manche", "la-combinaison/echo"]);
/** L'équipe de celui qui regarde ; un spectateur suit la première. */
export const monCamp = (v: MatchView): 0 | 1 => (v.me === null ? 0 : v.seats[v.me]!.team === 1 ? 1 : 0);
export const nomEquipe = (v: MatchView, t: number, g: SixTexte): string => (v.mode === "le-match-de-rivalite" && v.world ? EQUIPES[g.colon === ": " ? "en" : "fr"][(v.world as RivaliteView).nom[t as 0 | 1]] ?? "" : g.camps[t === monCamp(v) ? 0 : 1]!);
/** Le nom d'un sujet : son chapitre, sinon sa matière. */
export const nomSujet = (v: MatchView, s: { topic: string; subject: string }) => s.topic || v.subjects[s.subject] || s.subject;
export const nomZone = (v: MatchView, k: number): string => { const z = (v.world as MatieresView).zones[k]; return z ? z.label || v.subjects[z.subject] || z.subject : ""; };

/** Ce dont parle un fait : un poste, une hauteur, un geste, une matière, une zone, un couloir, un jeu, une étape. */
function sujetDe(v: MatchView, x: Fait, g: SixTexte): string {
  const t = x.t ?? 0, c = g.c;
  switch (v.mode) {
    case "les-six-roles": return c.postes[t] ?? "";
    case "la-passe-decisive": return c.hauteursBas[x.n ?? 0] ?? "";
    case "la-combinaison": return c.gestesBas[t] ?? "";
    case "le-match-multidisciplinaire": return nomZone(v, t);
    case "le-service-decisif": return c.zone(t + 1);
    case "le-blocage": return x.x ? v.subjects[x.x] ?? x.x : "";
    case "la-synchronisation": return c.vagues[t] ?? "";
    case "le-coach": return c.couloirs[t] ?? "";
    case "le-match-de-rivalite": return c.jeuxBas[t] ?? "";
    case "le-championnat-national": return (x.k.startsWith("etape") ? c.etapesC : c.couloirs)[t] ?? "";
    default: return "";
  }
}
/** L'échange en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. Ce qui me touche vient en tête. */
export function raconter(v: MatchView, faits: readonly Fait[], g: SixTexte): string[] {
  const dits = g.faits[v.mode] ?? {}, nom = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), camp = monCamp(v);
  const l = faits.flatMap((x) => {
    if (x.k === "retenue") return v.me === null ? [] : [{ moi: true, t: g.retenue }];
    const p = dits[x.k]; if (!p) return [];
    const equipe = EQUIPE.has(`${v.mode}/${x.k}`), moi = equipe ? v.me !== null && x.t === camp : x.s !== undefined && x.s === v.me, sur = !equipe && x.o !== undefined && x.o === v.me && x.s !== x.o && typeof p !== "string" && p[2] !== undefined, texte = typeof p === "string" ? p : moi ? p[0] : sur ? p[2]! : p[1]; if (!texte) return [];
    // la poussée se dit toujours « les miens », puis « les autres »
    const tourne = x.k === "poussee" && camp === 1, n = (tourne ? x.o : x.n) ?? 0, o = (tourne ? x.n : x.o) ?? 0, c = sujetDe(v, x, g), signes = v.mode === "le-passe-aveugle" && x.k === "signe";
    const mots: Record<string, string> = { a: nom(x.s), b: nom(x.o), c, C: maj(c), n: signes ? g.c.nSignes(n) : String(n), o: String(o), t: String((x.t ?? 0) + (x.k === "entre" ? 1 : 0)), e: nomEquipe(v, x.t ?? 0, g), v: VILLES[x.t ?? 0] ?? "" };
    return [{ moi: moi || sur, t: texte.replace(/\{(\w)\}/g, (_, k: string) => mots[k] ?? "") }];
  });
  // à beaucoup, on garde ce qui me touche, puis les premières lignes
  return [...new Set([...l.filter((x) => x.moi), ...l.filter((x) => !x.moi)].map((x) => x.t))].slice(0, 12);
}

type Case = { nom: string; n: string; sous?: string };
/** Le grand tableau de score : à gauche les miens, à droite les autres, ou l'objectif quand il n'y a personne en face. */
export function tableau(v: MatchView, g: SixTexte): readonly [Case, Case] | null {
  const t = g.tableau; if (!v.world) return null; const m = monCamp(v), deux = (s: readonly number[], a = t.nous, b = t.eux): readonly [Case, Case] => [{ nom: v.me === null ? g.camps[0]! : a, n: String(s[m]) }, { nom: v.me === null ? g.camps[1]! : b, n: String(s[1 - m]) }];
  switch (v.mode) {
    case "la-passe-decisive": { const w = v.world as PasseView, k = w.mienne ?? 0, p = w.paires[k]!.points; return [{ nom: t.paire, n: String(p) }, { nom: t.classement, n: t.rang(1 + w.paires.filter((x) => x.points > p).length) }]; }
    case "le-passe-aveugle": { const w = v.world as AveugleView; return [{ nom: t.paire, n: String(w.paires[w.mienne ?? 0]!.points) }, { nom: t.but, n: String(w.but) }]; }
    case "la-synchronisation": { const w = v.world as SynchroView; return [{ nom: t.hauteur, n: String(w.hauteur) }, { nom: t.but, n: String(w.but) }]; }
    case "la-remontee": { const w = v.world as RemonteeView; return [{ nom: t.nous, n: String(w.nous) }, { nom: t.favoris, n: String(w.eux) }]; }
    case "le-match-de-rivalite": { const w = v.world as RivaliteView, k = (q: number) => "●".repeat(w.manches.filter((x) => x.gagnant === q).length), [a, b] = deux(w.points); return [{ ...a, nom: nomEquipe(v, m, g), sous: k(m) }, { ...b, nom: nomEquipe(v, 1 - m, g), sous: k(1 - m) }]; }
    case "le-championnat-national": { const w = v.world as ChampionnatView, ville = (k: number | null) => (k === null ? "" : VILLES[w.equipes[k]!.ville] ?? ""); if (w.mienne === null) return null; return [{ nom: ville(w.mienne), n: String(w.points[0]) }, { nom: ville(w.contre), n: String(w.points[1]) }]; }
    default: return deux((v.world as { score: [number, number] }).score);
  }
}
/** Une ligne d'état par mode, au milieu du tableau de score. */
export function etat(v: MatchView, g: SixTexte): string[] {
  const h = g.hud, me = v.me; if (!v.world) return [];
  switch (v.mode) {
    case "les-six-roles": { const w = v.world as RolesView; return w.mien === null ? [] : [g.c.postesN[w.mien]!]; }
    case "la-passe-decisive": return (v.world as PasseView).rythme ? [h.rythme] : [];
    case "la-combinaison": return me === null ? [] : [h.suite((v.world as CombinaisonView).chaine.length)];
    case "le-match-multidisciplinaire": { const w = v.world as MatieresView; return w.mienne === null ? [] : [nomZone(v, w.mienne)]; }
    case "le-remplacement": { const w = v.world as RemplacementView; return [...(w.fort ? [h.fort] : []), ...(me === null ? [] : [h.changements(w.reste)])]; }
    case "la-reception": { const n = (v.world as ReceptionView).balles.filter((b) => b.cote === monCamp(v)).length; return me === null ? [] : [h.dernier(n)]; }
    case "la-synchronisation": { const w = v.world as SynchroView; return w.bonus ? [h.cadence(w.bonus)] : []; }
    case "le-passe-aveugle": return [(v.world as AveugleView).phase === "signes" ? h.signes : h.frappes];
    case "le-coach": { const w = v.world as CoachView; return w.role === null ? [] : w.role === "coach" ? [h.banc] : w.relais > 0 ? [h.relais(w.relais)] : [h.terrain]; }
    case "la-rotation": return [h.enjeu((v.world as RondeView).enjeu)];
    case "la-remontee": return [h.elan((v.world as RemonteeView).elan)];
    case "le-match-de-rivalite": { const w = v.world as RivaliteView; return [g.tableau.manche(w.manche), h.coup(w.coup, w.coups)]; }
    case "le-championnat-national": { const w = v.world as ChampionnatView; return [g.tableau.etapes[w.etape]!, h.coup(w.coup, w.coups), ...(me === null || v.variant === "sans-elan" ? [] : [h.elans(w.elans)])]; }
    default: return [];
  }
}
