import type { domaine } from "@p2/pedagogy/client";
import type { Told } from "@/i18n/domaine-jeu";
import type { MatchView } from "@/server/univers/service";
import { dec, type T } from "./mots";

export type Ev = MatchView["log"][number]["events"][number];
const de4 = (t: T, c: number) => t.mots.haie(Math.floor(c / 4), (c % 4) + 1);

/** Le mot du décor dont parle un fait : une haie, un levier, un travail. `was` : le décor d'avant la manche, car une fenêtre lue change d'occupant et la nuit change de lieu. */
function mot(v: MatchView, x: Ev, t: T, was: unknown): string {
  const k = x.t ?? 0, n = x.n ?? 0, m = t.mots;
  switch (v.mode) {
    case "la-collecte-d-informations": return m.infos[(was as domaine.CollecteView).windows[k]?.kind ?? -1] ?? "";
    case "le-gardien": return x.k === "lampe" ? m.lampes[k]! : x.k === "phare" ? m.phares[k]! : de4(t, k);
    case "les-ressources-limitees": { const w = v.world as domaine.RessourcesDomaineView; return x.k === "trouve" ? m.malle[k]! : x.k === "outil" ? m.outil[n]! : x.k === "franchi" ? m.obstacles[w.stages[k]?.kind ?? 0]! : ""; }
    case "le-plan-secret": return x.t === undefined ? "" : m.elements[k]!;
    case "la-taupe": return x.t === undefined ? "" : m.galeries[k]!;
    case "la-porte-interdite": return m.sens[n] ?? "";
    case "la-carte-incomplete": { const side = (v.world as domaine.CarteView).side; return m.case(Math.floor(k / side), k % side); }
    case "la-double-mission": return x.k === "levier" ? m.leviers[k]! : m.groupes[k] ?? "";
    case "la-fausse-sortie": return x.k === "verifie" ? `${m.indices[n]}, ${m.couloir(k + 1)}` : "";
    case "la-nuit-de-l-evasion": return x.k === "talent" ? m.metiers[k]! : x.k === "lieu-passe" ? m.lieux[k]! : m.travaux[(was as domaine.NuitView).place]?.[k] ?? "";
    case "la-survie-en-foret": return x.k === "nuit" ? m.ciels[x.x ?? ""] ?? "" : m.taches[k]!;
    case "l-evasion-ultime": { const w = v.world as domaine.UltimeView, b = (i?: number) => (i === undefined ? "" : m.batisses[w.buildings[i]?.kind ?? 0]!); return x.k === "phare" && x.n !== undefined ? `${b(x.t)}, ${b(x.n)}` : b(x.t); }
  }
  return "";
}
/** Raconte la manche en phrases : pour lire ce que la scène montre, et pour ceux qui ne la voient pas. */
export function narrate(v: MatchView, events: Ev[], t: T, was: unknown = v.world): string[] {
  const name = (i?: number) => (i === undefined ? "" : v.seats[i]?.short ?? ""), says = { ...t.ev._, ...t.ev[v.mode] };
  const line = (x: Ev): string | null => {
    const e: Told = { a: name(x.s), me: x.s !== undefined && x.s === v.me, b: name(x.o), bme: x.o !== undefined && x.o === v.me, n: x.n ?? 0, d: dec(t, x.n ?? 0), t: x.t ?? 0, c: mot(v, x, t, was) };
    return says[x.k]?.(e) ?? null;
  };
  // d'abord sa propre réponse, puis pourquoi le groupe n'avance pas, puis le reste
  const mine = events.filter((x) => x.s === v.me && x.k === "rate"), held = events.filter((x) => x.k === "retenue"), rest = events.filter((x) => !mine.includes(x) && !held.includes(x));
  const all = [...mine, ...held, ...rest].map((x) => ({ x, l: line(x) })).filter((r): r is { x: Ev; l: string } => !!r.l).map((r) => ({ ...r, l: r.l.charAt(0).toUpperCase() + r.l.slice(1) }));
  if (all.length <= 9) return all.map((r) => r.l);
  // dans une grande classe, dix fois « X creuse » n'apprend rien : on garde ce qui change la partie, puis le joueur
  return all.filter((r) => r.x.s === undefined || r.x.s === v.me || r.x.o === v.me || MAJOR.has(r.x.k)).slice(0, 12).map((r) => r.l);
}
const MAJOR = new Set(["dehors", "ouvre", "bruit", "talent", "confisque", "fausse", "vu", "rejoint", "fleche", "lampe", "phare", "gene"]);

/** L'état de la partie en deux ou trois mesures, sous le nom du mode. */
export function hud(v: MatchView, t: T): string[] {
  const h = t.hud, n = (x: number) => dec(t, x);
  if (!v.world) return [];
  switch (v.mode) {
    case "le-plan-d-evasion": { const w = v.world as domaine.PlanView; return [...(w.marche ? [] : [h.prep(w.prep - w.round + 1)]), h.seen(w.spotted, w.seen)]; }
    case "la-collecte-d-informations": { const w = v.world as domaine.CollecteView; return w.mine ? [h.points(n(w.mine.points), w.goal), h.attention(w.mine.attention, w.attentionMax)] : []; }
    case "le-compte-a-rebours": { const w = v.world as domaine.ReboursView; return [h.out(w.out, w.need)]; }
    case "le-gardien": { const w = v.world as domaine.GardienView; return [...(w.mine ? [h.guard] : []), h.out(w.out, w.need)]; }
    case "les-ressources-limitees": { const w = v.world as domaine.RessourcesDomaineView; return [h.stage(w.now + 1, w.stages.length), h.chest(n(w.chest[0]!), n(w.chest[1]!), n(w.chest[2]!))]; }
    case "le-plan-secret": { const w = v.world as domaine.SecretView; return [h.hatches(w.opened, w.need), h.noise(w.noise, w.noiseMax)]; }
    case "la-taupe": { const w = v.world as domaine.TaupeView; return [...(w.council ? [h.council] : []), h.tunnel(n(w.total), n(w.need)), ...(w.mole ? [h.mole] : [])]; }
    case "la-porte-interdite": { const w = v.world as domaine.PorteView; return [h.up(w.locks.filter((l) => l.at === 0).length, w.locks.length)]; }
    case "la-carte-incomplete": { const w = v.world as domaine.CarteView; return [h.drawn(w.cells.filter((c) => c.by !== null).length)]; }
    case "le-sauvetage": { const w = v.world as domaine.SauvetageView; return [h.saved(w.saved, w.need)]; }
    case "la-double-mission": { const [a, b] = (v.world as domaine.DoubleView).groups; return [h.doors(a!.at, a!.len, b!.at, b!.len)]; }
    case "la-fausse-sortie": { const w = v.world as domaine.SortieView; return [h.signs(w.seen.length)]; }
    case "la-nuit-de-l-evasion": { const w = v.world as domaine.NuitView; return [h.place(t.mots.lieux[w.place]!, w.at + 1, w.order.length), h.alert(n(w.alert), w.alertMax)]; }
    case "la-survie-en-foret": { const w = v.world as domaine.ForetView; return [h.day(w.day, w.days), h.tired(n(w.fatigue), n(w.fatigueMax))]; }
    case "l-evasion-ultime": { const w = v.world as domaine.UltimeView; return [w.gate ? h.gate : h.open(w.buildings.filter((b) => b.full).length, w.buildings.length)]; }
  }
  return [];
}
