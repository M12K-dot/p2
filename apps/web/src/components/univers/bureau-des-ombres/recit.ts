import { ombres } from "@p2/pedagogy/client";
import type { OmbreModel, OmbreWords } from "@p2/game/src/bureau-des-ombres/types";
import { time, type bureauFr } from "@/i18n/bureau-des-ombres";
import type { Said } from "@/i18n/bureau-des-ombres-suite";
import type { MatchView } from "@/server/univers/service";

export type B = typeof bureauFr;
type Ev = MatchView["log"][number]["events"][number];
export const wordsFor = (b: B): OmbreWords => ({ you: b.play.you, min: b.play.min, yes: b.play.yes.toUpperCase(), no: b.play.no.toUpperCase(), names: b.names, places: b.placesShort, hours: b.hours, traits: b.traits, sides: [b.scale[0]!, b.scale[1]!], roles: b.roles, agencies: [b.agencies[0]!, b.agencies[1]!], spots: b.suite.spots, natures: b.suite.natures, missed: b.suite.missed, held: b.suite.held, lang: b.colon === ": " ? "en" : "fr" });
export const clueText = (b: B, c: { k: string; t: number; v: number }) => b.culprit((c.k === "est" ? b.is : b.isnt)[c.t]![c.v]!);
export const sceneSeats = (v: MatchView): OmbreModel["seats"] => v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready }));

/** Les pâtés de maisons du quartier : colonnes A à E, rangées 1 à 5. */
export const block = (cell: number) => `${"ABCDE"[cell % ombres.BLOCKS]}${Math.floor(cell / ombres.BLOCKS) + 1}`;
/** Personne, lieu, heure ou objet, par son numéro. */
export const optionName = (b: B, q: number, id: number) => [b.names, b.places, b.hours, b.things][q]![id]!;
/** Signalement fixe d'un habitué quand l'affaire n'en donne pas (le même que dans les scènes). */
export const plainLook = (who: number) => [who % 3, (who >> 1) % 3, (who + 1) % 3, (who * 2 + 1) % 3, (who >> 2) % 3];
/** Un lien du Cas impossible, avec les vrais numéros à la place des rangs. */
export const said = (l: ombres.Link, w: ombres.ImpossibleView): Said => { const id = ([q, v]: readonly [number, number]) => [q, q === 0 ? w.who[v]! : w.options[q - 1]![v]!] as const; return { k: l.k, x: id(l.x), y: id(l.y), ...(l.k === "ou" ? { z: id(l.z) } : {}) }; };

/** Le nom d'un siège ; le sien est suivi de « toi », sinon le joueur ne sait pas qu'on parle de lui. */
export const nameOf = (v: MatchView, i: number, b: B) => { const s = v.seats[i]; return s ? (s.me ? `${s.short} (${b.play.you.toLowerCase()})` : s.short) : ""; };
/** Codes des questions au témoin, dans l'ordre du moteur (voir ASKS). */
const ASK_CODES = ombres.ASKS.map((a) => a.code);

/** Les phrases d'une réponse ratée. */
const MISSED = new Set(["piste-froide", "silence", "scelle-tient", "bredouille", "objection", "etude-ratee", "mandat-refuse", "cachet", "sans-reponse", "marge-vide", "pas-ecoute", "tiroir-ferme", "scelles-rates", "fouille-vaine", "cle-coincee", "muet", "leurre-rate", "micro-coupe", "accusation-perdue", "indice-ferme"]);
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], b: B): string[] {
  const e = b.ev, who = (i?: number) => (i === undefined ? "" : nameOf(v, i, b)), n = (x: Ev) => x.n ?? 0, t = (x: Ev) => x.t ?? 0, clue = (x: Ev) => clueText(b, { k: x.x ?? "est", t: t(x), v: n(x) });
  const q = b.suite, y = q.act;
  const suite = (x: Ev, a: string, o: string, g: string): string | null => {
    const step = q.steps[t(x)] ?? "", spot = q.spots[t(x)] ?? "", opt = () => optionName(b, t(x), (v.world as ombres.ConfidentielView).options[t(x)]![n(x)]!), page = () => (v.world as ombres.DossierView).holes[t(x)]!.at + 1;
    switch (x.k) {
      case "declasse": return e.declasse(a, q.asked[t(x)]!, opt()); case "confidence": return e.confidence(a, o, q.asked[t(x)]!, opt()); case "cachet": case "heure-solution": case "marge-vide": case "pas-ecoute": case "tiroir-ferme": case "scelles-rates": case "message-lu": case "leurre-rate": case "heure-rapport": case "micro-coupe": case "accusation-perdue": case "souffle-vide": case "en-retard": case "personne": case "indice-ferme": case "indice-deja": return e[x.k]; case "sans-reponse": return e["sans-reponse"](o); case "rien-de-plus": return e["rien-de-plus"](o); case "solutions": return e.solutions(n(x), t(x));
      case "etape-tient": return e["etape-tient"](step); case "etape-cloche": return e["etape-cloche"](step); case "erreur-trouvee": return e["erreur-trouvee"](step, q.flaws[n(x)]![0].toLowerCase()); case "innocente": return e.innocente(b.names[n(x)]!); case "rapports-corriges": return e["rapports-corriges"](a); case "presque": return e.presque(step); case "mal-vu": return e["mal-vu"](step); case "plus-credible": return e["plus-credible"](a);
      case "page-tient": return e["page-tient"](page()); case "page-casse": return e["page-casse"](page(), y.why[n(x)]!); case "dossier-complet": return e["dossier-complet"](a);
      case "marche": return e.marche(a, q.spotsLong[t(x)]!); case "scelles": return e.scelles(a, spot); case "sous-scelles": return e["sous-scelles"](spot); case "fouille-vaine": return e["fouille-vaine"](a); case "deja-vide": return e["deja-vide"](a); case "preuve": return e.preuve(a, q.proofs[n(x)]!); case "serie": return e.serie(g); case "nouvelle-preuve": return e["nouvelle-preuve"](spot);
      case "code-casse": return e["code-casse"](a); case "code-rate": return e["code-rate"](n(x)); case "encre-effacee": return e["encre-effacee"](a); case "cle-coincee": return e["cle-coincee"](t(x) + 1); case "cle": return e.cle(t(x) + 1);
      case "leurre-pose": return e["leurre-pose"](block(t(x))); case "consulte": return e.consulte(a, o); case "muet": return e.muet(o); case "renseignement": return e.renseignement(o, q.tip(t(x) as 0 | 1, x.x ?? "pas", n(x))); case "designe": return e.designe(a, block(t(x)), o); case "cachette": return e.cachette(block(t(x)), n(x), x.s ?? 0); case "infiltre-demasque": return e["infiltre-demasque"](a); case "infiltre-file": return e["infiltre-file"](a);
      case "bien-classe": return e["bien-classe"](q.lines[t(x)]!, q.natures[n(x)]!); case "mal-classe": return e["mal-classe"](q.lines[t(x)]!, q.natures[n(x)]!.toLowerCase()); case "confiance": return e.confiance(n(x)); case "salle-vide": return e["salle-vide"](a);
      case "bien-accuse": return e["bien-accuse"](a); case "elimine": return e.elimine(a, b.names[n(x)]!); case "souffle": return e.souffle(a, clue(x)); case "trop-tard": return e["trop-tard"](a); case "debout": return e.debout(n(x)); case "affaire-suivante": return e["affaire-suivante"](n(x));
      case "retenue": return q.held; case "tableau-juste": return e["tableau-juste"](a); case "tableau-faux": return e["tableau-faux"](n(x), t(x)); case "plus-d-essai": return e["plus-d-essai"](a); case "indice-ouvert": return e["indice-ouvert"](a, t(x) + 1); case "chapitre-clos": return e["chapitre-clos"](n(x));
      default: return null;
    }
  };
  const line = (x: Ev): string | null => {
    const a = who(x.s), o = who(x.o), g = b.agencies[t(x)] ?? "";
    switch (x.k) {
      case "indice": return e.indice(a, clue(x)); case "piste-froide": return e["piste-froide"](a); case "liste-rendue": return e["liste-rendue"](a); case "coupable": return e.coupable(b.names[n(x)] ?? "");
      case "fiche": return e.fiche(a, b.details[t(x)]![n(x)]!); case "bredouille": return e.bredouille(a); case "conseil": return e.conseil; case "verdict": return e.verdict; case "voix": return e.voix(a, o, x.x ? b.why[x.x]?.(b.traitsSay[t(x)]!, n(x)) : undefined); case "fiche-vraie": return e["fiche-vraie"](a); case "fiche-fausse": return e["fiche-fausse"](a); case "conseil-vide": return e["conseil-vide"]; case "demasque": return e.demasque(a); case "file": return e.file(a);
      case "plaide": case "se-retourne": return e[x.k](a, b.exhibits[(v.world as ombres.TribunalView).pieces[t(x)]!.what]!, b.act.weighs(n(x))); case "objection": return e.objection(a); case "etudie": return e.etudie(b.exhibits[(v.world as ombres.TribunalView).pieces[t(x)]!.what]!, b.act.weighs(n(x))); case "etude-ratee": return e["etude-ratee"]; case "au-verdict": return e["au-verdict"]; case "condamne": return e.condamne(n(x), t(x)); case "acquitte": return e.acquitte(n(x), t(x)); case "verdict-juste": return e["verdict-juste"]; case "verdict-faux": return e["verdict-faux"];
      case "oui": case "non": return e[x.k](b.asks[ASK_CODES[t(x)]!]!); case "silence": return e.silence; case "conclusion": return e.conclusion(a); case "verite-temoin": return e["verite-temoin"];
      case "scelle-ouvert": { const p = (v.world as ombres.AlibiView).people[t(x)]!, l = p.lines[n(x)]; return l ? e["scelle-ouvert"](b.names[p.who]!, time(l.time), b.places[l.at]!) : null; } case "scelle-tient": return e["scelle-tient"]; case "accuse": return e.accuse(a); case "menteur": { const p = (v.world as ombres.AlibiView).people[t(x)]!, l = p.lines; return l[n(x)] && l[n(x) + 1] ? e.menteur(b.names[p.who]!, b.places[l[n(x)]!.at]!, b.places[l[n(x) + 1]!.at]!) : null; }
      case "ecoute": return e.ecoute(a, clue(x)); case "ecoute-vide": return e["ecoute-vide"](); case "ecoute-sentie": return e["ecoute-sentie"](g); case "mandat-refuse": return e["mandat-refuse"](a); case "deja-su": return e["deja-su"](a); case "arrete": return e.arrete(g, b.names[n(x)]!); case "relache": return e.relache(g, b.names[n(x)]!); case "affaire-bouclee": return e["affaire-bouclee"](g); case "affaire-par-defaut": return e["affaire-par-defaut"](g); case "nouvelle-affaire": return e["nouvelle-affaire"](n(x));
      default: return suite(x, a, o, g);
    }
  };
  // son propre raté d'abord, comme dans la scène
  const first = (x: Ev) => Number(x.k === "retenue" || (MISSED.has(x.k) && x.s === v.me)), all = [...events].sort((x, z) => first(z) - first(x)).map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 9) return all.map((r) => r.l);
  // à vingt-quatre, on garde ce qui change l'affaire, puis ce que le joueur a fait lui-même
  const minor = new Set(["fiche", "bredouille", "liste-rendue", "conclusion", "accuse", "voix", "objection", "marche", "consulte", "fouille-vaine", "deja-vide", "nouvelle-preuve", "designe", "confidence", "innocente"]);
  return all.filter((r) => !minor.has(r.x.k) || r.x.s === v.me || r.x.o === v.me).slice(0, 12).map((r) => r.l);
}
/** Une ligne d'état par mode, dans l'en-tête. */
export function hud(v: MatchView, b: B): string[] {
  const h = b.hud;
  switch (v.mode) {
    case "la-liste-des-suspects": { const w = v.world as ombres.ListeView; return v.me === null ? [] : [b.act.struck(w.struck.length, w.suspects.length)]; }
    case "le-criminel-cache": { const w = v.world as ombres.CriminelView; return [...(w.mine ? [b.roles[w.mine]!] : []), w.phase === "conseil" ? h.council : `${h.cards}${b.colon}${w.cards.length}`]; }
    case "le-tribunal": { const w = v.world as ombres.TribunalView; return [...(w.mine ? [b.roles[w.mine]!] : []), ...(w.phase === "verdict" ? [h.verdict] : [])]; }
    case "le-temoin-mystere": return v.me === null ? [] : [`${h.said}${b.colon}${(v.world as ombres.TemoinView).heard.length}`];
    case "l-alibi-parfait": return v.me === null ? [] : [`${h.lines}${b.colon}${(v.world as ombres.AlibiView).agents[v.me]!.open}`];
    case "la-guerre-des-detectives": { const w = v.world as ombres.GuerreView; return [h.affair(w.affair), `${w.sides[0]!.won} - ${w.sides[1]!.won}`]; }
    case "les-informations-confidentielles": return (v.world as ombres.ConfidentielView).phase === "solution" ? [b.suite.hud.solution] : [];
    case "le-faux-coupable": { const w = v.world as ombres.FauxView; return [b.suite.act.report(Math.min(w.at + 1, w.total), w.total)]; }
    case "le-dossier-incomplet": { const w = v.world as ombres.DossierView; return [`${b.suite.hud.holes}${b.colon}${w.holes.filter((x) => x.put === null).length}`]; }
    case "la-course-aux-preuves": { const w = v.world as ombres.CourseView; return [`${w.sides[0]!.score} - ${w.sides[1]!.score}`]; }
    case "le-code-secret": return [`${b.suite.hud.tries}${b.colon}${(v.world as ombres.CodeView).tries}`];
    case "l-infiltre": { const w = v.world as ombres.InfiltreView; return [...(w.mine ? [b.suite.sides[w.mine]!] : []), ...(w.phase === "rapport" ? [b.suite.hud.final] : [])]; }
    case "la-conference-de-presse": { const w = v.world as ombres.PresseView; return [`${b.suite.hud.trust}${b.colon}${w.trust} / ${w.goal}`]; }
    case "le-dernier-detective": { const w = v.world as ombres.DernierView; return [b.suite.hud.turn(w.affair, w.affairs), ...(w.me && !w.me.alive ? [b.suite.hud.out] : [])]; }
    case "le-cas-impossible": return [b.suite.act.chapter((v.world as ombres.ImpossibleView).chapter + 1).toLowerCase()];
    default: return [];
  }
}
