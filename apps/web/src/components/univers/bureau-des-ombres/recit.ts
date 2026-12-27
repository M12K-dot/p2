import { ombres } from "@p2/pedagogy/client";
import type { OmbreModel, OmbreWords } from "@p2/game/src/bureau-des-ombres/types";
import { time, type bureauFr } from "@/i18n/bureau-des-ombres";
import type { MatchView } from "@/server/univers/service";

export type B = typeof bureauFr;
type Ev = MatchView["log"][number]["events"][number];
export const wordsFor = (b: B): OmbreWords => ({ you: b.play.you, min: b.play.min, yes: b.play.yes.toUpperCase(), no: b.play.no.toUpperCase(), names: b.names, places: b.placesShort, hours: b.hours, traits: b.traits, sides: [b.scale[0]!, b.scale[1]!], roles: b.roles, agencies: [b.agencies[0]!, b.agencies[1]!] });
export const clueText = (b: B, c: { k: string; t: number; v: number }) => b.culprit((c.k === "est" ? b.is : b.isnt)[c.t]![c.v]!);
export const sceneSeats = (v: MatchView): OmbreModel["seats"] => v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready }));

/** Codes des questions au témoin, dans l'ordre du moteur (voir ASKS). */
const ASK_CODES = ombres.ASKS.map((a) => a.code);

/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], b: B): string[] {
  const e = b.ev, who = (i?: number) => (i === undefined ? "" : i === v.me ? b.play.you : v.seats[i]?.short ?? ""), n = (x: Ev) => x.n ?? 0, t = (x: Ev) => x.t ?? 0, clue = (x: Ev) => clueText(b, { k: x.x ?? "est", t: t(x), v: n(x) });
  const line = (x: Ev): string | null => {
    const a = who(x.s), o = who(x.o), g = b.agencies[t(x)] ?? "";
    switch (x.k) {
      case "indice": return e.indice(a, clue(x)); case "piste-froide": return e["piste-froide"](a); case "liste-rendue": return e["liste-rendue"](a); case "coupable": return e.coupable(b.names[n(x)] ?? "");
      case "fiche": return e.fiche(a, b.details[t(x)]![n(x)]!); case "bredouille": return e.bredouille(a); case "conseil": return e.conseil; case "verdict": return e.verdict; case "voix": return e.voix(a, o); case "fiche-vraie": return e["fiche-vraie"](a); case "fiche-fausse": return e["fiche-fausse"](a); case "conseil-vide": return e["conseil-vide"]; case "demasque": return e.demasque(a); case "file": return e.file(a);
      case "plaide": case "se-retourne": return e[x.k](a, b.exhibits[(v.world as ombres.TribunalView).pieces[t(x)]!.what]!, b.act.weighs(n(x))); case "objection": return e.objection(a); case "etudie": return e.etudie(b.exhibits[(v.world as ombres.TribunalView).pieces[t(x)]!.what]!, b.act.weighs(n(x))); case "etude-ratee": return e["etude-ratee"]; case "au-verdict": return e["au-verdict"]; case "condamne": return e.condamne(n(x), t(x)); case "acquitte": return e.acquitte(n(x), t(x)); case "verdict-juste": return e["verdict-juste"]; case "verdict-faux": return e["verdict-faux"];
      case "oui": case "non": return e[x.k](b.asks[ASK_CODES[t(x)]!]!); case "silence": return e.silence; case "conclusion": return e.conclusion(a); case "verite-temoin": return e["verite-temoin"];
      case "scelle-ouvert": { const p = (v.world as ombres.AlibiView).people[t(x)]!, l = p.lines[n(x)]; return l ? e["scelle-ouvert"](b.names[p.who]!, time(l.time), b.places[l.at]!) : null; } case "scelle-tient": return e["scelle-tient"]; case "accuse": return e.accuse(a); case "menteur": { const p = (v.world as ombres.AlibiView).people[t(x)]!, l = p.lines; return l[n(x)] && l[n(x) + 1] ? e.menteur(b.names[p.who]!, b.places[l[n(x)]!.at]!, b.places[l[n(x) + 1]!.at]!) : null; }
      case "ecoute": return e.ecoute(a, clue(x)); case "ecoute-vide": return e["ecoute-vide"](); case "ecoute-sentie": return e["ecoute-sentie"](g); case "mandat-refuse": return e["mandat-refuse"](a); case "deja-su": return e["deja-su"](a); case "arrete": return e.arrete(g, b.names[n(x)]!); case "relache": return e.relache(g, b.names[n(x)]!); case "affaire-bouclee": return e["affaire-bouclee"](g); case "affaire-par-defaut": return e["affaire-par-defaut"](g); case "nouvelle-affaire": return e["nouvelle-affaire"](n(x));
      default: return null;
    }
  };
  const all = events.map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l);
  if (all.length <= 9) return all.map((r) => r.l);
  // à vingt-quatre, on garde ce qui change l'affaire, puis ce que le joueur a fait lui-même
  const minor = new Set(["fiche", "bredouille", "liste-rendue", "conclusion", "accuse", "voix", "objection"]);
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
    default: return [];
  }
}
