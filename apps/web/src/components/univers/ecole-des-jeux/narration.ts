import { ecole } from "@p2/pedagogy/client";
import { mets, nombre, type EcoleTextes } from "@/i18n/ecole";
import type { MatchView } from "@/server/univers/service";

type Ev = MatchView["log"][number]["events"][number];
/** Préfixe des phrases propres à un mode. */
const COURT: Record<string, string> = { "la-table-des-engagements": "table", "le-bluff": "bluff", "la-main-secrete": "main", "le-jeu-des-mensonges": "mensonges", "la-roue-des-contraintes": "roue", "les-encheres": "encheres", "la-bataille-des-alliances": "alliances", "la-reine-du-jeu": "reine" };
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const un = (t: EcoleTextes) => (n: number) => (t.locale === "fr" ? n < 2 : n === 1);
/** « 3 cauris », « 1 cauri ». */
export const pl = (t: EcoleTextes, phrase: string, n: number) => nombre(phrase, n, un(t));
/** Le mot d'un fait : carte vraie, figure, contrainte, lot, loi… selon ce que le moteur a nommé. */
function mot(v: MatchView, e: Ev, t: EcoleTextes): string {
  const m = t.mots, x = e.x ?? "", low = (k: string) => (m[k] ?? "").toLowerCase();
  switch (e.k) {
    case "engage": return t.a.niveaux[Number(x) - 1]?.toLowerCase() ?? "";
    case "emporte": return x ? `(${low(`fig-${x}`)})` : "";
    case "loi": return m[`loi-${x}`] ?? ""; case "affronte": return m[`membre-${x}`] ?? ""; case "partage": return low(`partage-${x}`);
    case "chute": case "echoue": case "tient": case "trop-tard": return low(`con-${x}`);
    case "invendu": return low(`lot-${x}`); case "adjuge": return low(v.mode === "la-reine-du-jeu" ? `prix-${x}` : `lot-${x}`);
    case "objectif": case "objectif-rate": return t.objectifs[x]?.[0].toLowerCase() ?? "";
    case "trouve": return low(`cran-${e.n ?? 0}`); case "code": return [...x].map((c) => m[`cran-${c}`]).join(", "); case "d-posture": return low(`pos-${ecole.POSTURES[Number(x)] ?? "garde"}`);
    default: return m[x] ?? x;
  }
}
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function raconter(v: MatchView, events: Ev[], t: EcoleTextes): string[] {
  const pre = COURT[v.mode], name = (i?: number) => (i === undefined ? "" : `${v.seats[i]?.short ?? ""}${i === v.me ? ` (${t.palmares.moi})` : ""}`), rev = v.mode === "la-revolution", membre = v.mode === "le-defi-du-conseil" ? (v.world as ecole.DefiView | null) : null;
  const line = (e: Ev): string | null => {
    const key = e.k === "transmet" && e.o === undefined ? "transmetTous" : e.k, phrase = t.ev[`${pre}/${key}`] ?? t.ev[key]; if (!phrase) return null;
    // en solo au Défi du Conseil, le côté d'en face est un membre du conseil
    const a = e.s === undefined && e.k.startsWith("d-") ? t.mots[`membre-${membre?.moi?.jeu ?? membre?.carnet?.jeu ?? "couronne"}`]! : name(e.s), n = e.k === "prend" ? (e.n ?? 0) + 1 : e.n ?? 0;
    const ban = rev ? (e.k === "rejoint" || e.k === "change-de-camp" || e.k === "rente" ? e.t : e.n) : e.t;
    const trous = { a, b: name(e.o), n, x: mot(v, e, t), l: rev ? t.mots[`lieu-${e.t ?? 0}`]! : (e.t ?? 0) + 1, c: rev ? t.mots[`ban-${ban ?? 0}`]! : t.mots[`camp-${e.t ?? 0}`]! };
    return majuscule(mets(phrase.includes("(") ? pl(t, phrase, n) : phrase, { ...trous }).replace(/ +/g, " ").trim());
  };
  // à beaucoup, dix fois la même ligne n'apprend rien : on garde ce qui change la partie, puis ce qui touche le joueur
  const all = events.map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 9) return all.map((r) => r.l);
  const minor = new Set(["annonce", "interroge", "confiance", "tranquille", "accuse-a-tort", "trompe", "suit", "scelle", "sceau-rate", "projet-reussi", "projet-rate", "rembourse", "prestige", "perd-prestige", "defie", "defi-rate", "resiste", "soutient", "rejoint", "repousse", "defend", "attaque", "verifie", "temoigne", "denonce", "eclaire", "chute", "echoue", "trop-tard", "marque", "gagne", "seul", "seul-rate", "main-vide", "objectif", "objectif-rate", "transmet", "rien", "fouille", "securise", "monte", "perd", "economise", "honneur", "affronte", "avantage", "d-annonce", "d-offre", "d-argument", "d-posture", "d-rien", "d-certifie"]);
  if (v.mode === "la-roue-des-contraintes") minor.add("tient");
  return all.filter((r) => !minor.has(r.x.k) || r.x.s === v.me || r.x.o === v.me).slice(0, 14).map((r) => r.l);
}

/** Une ligne d'état, sous le nom du mode. */
export function etat(v: MatchView, t: EcoleTextes): string[] {
  const h = t.hud, me = v.me, w = v.world as never; if (!v.world) return [];
  const f = (k: string, n: number) => pl(t, h[k]!, n);
  switch (v.mode) {
    case "la-table-des-engagements": { const x = w as ecole.TableView; return x.camps.map((c, i) => `${t.mots[`camp-${i}`]} ${c.bourse}`); }
    case "le-bluff": { const x = w as ecole.BluffView; return me === null ? [] : [f("bourse", x.bourses[me]!)]; }
    case "la-main-secrete": { const x = w as ecole.MainView; return [f("pot", x.pot), ...(me === null ? [] : [f("bourse", x.bourses[me]!)])]; }
    case "le-systeme-des-dettes": { const x = w as ecole.DettesView; return [...(me === null ? [] : [f("bourse", x.joueurs[me]!.bourse), f("dette", x.joueurs[me]!.dette)]), `${t.mots.objectif} ${x.objectif}`]; }
    case "le-conseil-des-eleves": { const x = w as ecole.ConseilView; return [t.mots[`phase-${x.phase}`]!, ...(me === null ? [] : [f("rang", x.joueurs[me]!.rang + 1), f("prestige", x.joueurs[me]!.prestige)])]; }
    case "la-revolution": { const x = w as ecole.RevolutionView; return [...(x.ma === null ? [] : [majuscule(t.mots[`ban-${x.ma}`]!)]), ...(me === null ? [] : [f("pouvoir", x.joueurs[me]!.pouvoir)])]; }
    case "le-jeu-des-mensonges": { const x = w as ecole.MensongesView; return me === null ? [] : [f("score", x.score[me]!)]; }
    case "la-roue-des-contraintes": { const x = w as ecole.RoueView; return me === null ? [] : [f("score", x.joueurs[me]!.score), f("energie", x.joueurs[me]!.energie)]; }
    case "les-encheres": { const x = w as ecole.EncheresView; return me === null ? [] : [f("score", x.joueurs[me]!.score), f("budget", x.joueurs[me]!.budget)]; }
    case "le-match-a-handicap": { const x = w as ecole.HandicapView; return x.total.map((n, i) => `${t.mots[`camp-${i}`]} ${n}`); }
    case "la-bataille-des-alliances": { const x = w as ecole.AlliancesView; return [mets(h.oeuvre!, { a: x.oeuvre, b: x.but }), ...(me === null ? [] : [f("score", x.joueurs[me]!.points)])]; }
    case "le-jeu-a-information-cachee": { const x = w as ecole.CacheeView; return me === null ? [] : [f("score", x.joueurs[me]!.score), f("indices", x.joueurs[me]!.indices)]; }
    case "double-ou-rien": { const x = w as ecole.DoubleView; return me === null ? [] : [f("coffre", x.joueurs[me]!.coffre)]; }
    case "le-defi-du-conseil": { const x = w as ecole.DefiView; return me === null ? [] : [f("score", x.joueurs[me]!.score), f("victoires", x.joueurs[me]!.victoires)]; }
    case "la-reine-du-jeu": { const x = w as ecole.ReineView; return [t.mots[`etape-${x.phase}`]!, ...(me === null ? [] : [f("score", x.joueurs[me]!.score)])]; }
    default: return [];
  }
}
/** Les derniers mouvements de la bourse de partie, quand le mode en tient une. */
export const releveDe = (v: MatchView): { r: number; n: number; x: string }[] => (v.world as { releve?: { r: number; n: number; x: string }[] } | null)?.releve ?? [];
export const varianteDe = (t: EcoleTextes, mode: string, variant: string): [string, string] => t.variantes[`${mode}/${variant}`] ?? t.variantes[variant] ?? [variant, ""];
export const regleDe = (t: EcoleTextes, mode: string, key: string) => t.regles[`${mode}/${key}`] ?? t.regles[key] ?? key;
