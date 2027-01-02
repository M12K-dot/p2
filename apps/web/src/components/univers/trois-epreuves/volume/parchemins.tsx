import type { ParcheminsView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

/** Autant de nacelles que la scène sait en amarrer. */
const MAX = 9, monde = (c: Ecrit) => c.v.world as ParcheminsView, mien = (c: Ecrit) => monde(c).mine ?? 0, autres = (c: Ecrit) => monde(c).teams.map((_, t) => t).filter((t) => t !== mien(c) && monde(c).teams[t]!.order === null).slice(0, MAX);
const a = (c: Ecrit) => c.t.act, nom = (c: Ecrit, k: number) => (k === monde(c).teams.length ? a(c).wardens : c.t.words.team(k + 1)), cible = (c: Ecrit) => (c.d?.voler ?? c.d?.epier) as number | undefined;
const tient = (c: Ecrit, k: number) => { const w = monde(c), h = k === w.teams.length ? w.wardens : w.teams[k]!.has, x = a(c); return h ? [h.soleil ? `${h.soleil} ${x.sun}` : "", h.lune ? `${h.lune} ${x.moon}` : ""].filter(Boolean).join(", ") || x.nobody : w.teams[k]!.count ? `${w.teams[k]!.count} ?` : x.empty; };
const inconnue = (c: Ecrit, k: number) => k < monde(c).teams.length && !monde(c).teams[k]!.has, amis = (c: Ecrit, k: number | null) => c.v.picks.filter((x) => { const p = x.choice as { voler?: number; epier?: number; garder?: boolean } | null; return Math.floor(x.seat / 3) === mien(c) && (k === null ? !!p?.garder : (p?.voler ?? p?.epier) === k); }).length;
/** Les nacelles d'en face, le roc des gardiens, puis la nôtre. */
export const parchemins: ModeVolume = {
  geste: "tendre", sonGeste: "souffle",
  points: (c) => { const w = monde(c), W = w.teams.length, epie = typeof c.d?.epier === "number", un = (k: number, ouvert: boolean) => { const n = amis(c, k); return { nom: c.sujet(w.places[k]!.subject), long: `${nom(c, k)}, ${c.lecon(w.places[k]!)}. ${tient(c, k)}${n ? c.t.volume.allies(n) : ""}`, ouvert, amis: n, choix: epie && inconnue(c, k) ? { epier: k } : { voler: k } }; }, g = amis(c, null); return [...autres(c).map((k) => un(k, true)), un(W, w.wardens.soleil + w.wardens.lune > 0), { nom: a(c).guard, long: `${a(c).guard}. ${tient(c, mien(c))}. ${a(c).guardHint}`, ouvert: w.teams[mien(c)]!.count > 0, amis: g, choix: { garder: true } }]; },
  choisi: (c) => { const w = monde(c), W = w.teams.length, k = cible(c); if (c.d?.garder) return { titre: a(c).guard, sous: tient(c, mien(c)), note: a(c).guardHint }; if (k === undefined) return null; return typeof c.d?.epier === "number" ? { titre: `${a(c).spy}${c.t.colon}${nom(c, k)}`, note: a(c).spyHint } : { titre: `${nom(c, k)}${c.t.colon}${tient(c, k)}`, sous: c.lecon(w.places[k]!), note: k === W ? a(c).wardensHint : a(c).stealHint(w.teams[k]!.count) }; },
  appel: (c) => (monde(c).teams[mien(c)]!.climbing ? c.t.volume.parchemins.hold : c.t.volume.parchemins.pick), invite: (c) => (monde(c).teams[mien(c)]!.climbing ? (monde(c).round < 3 ? a(c).holdLong : a(c).hold) : c.souris ? c.t.volume.parchemins.hintMouse : c.t.volume.parchemins.hint),
  ordres: (c) => { const k = cible(c); return k !== undefined && inconnue(c, k) ? [{ key: "voler", label: a(c).steal, on: typeof c.d?.voler === "number", choix: { voler: k } }, { key: "epier", label: a(c).spy, on: typeof c.d?.epier === "number", choix: { epier: k } }] : []; },
  bouton: (c) => (c.d?.garder ? a(c).guard : typeof c.d?.epier === "number" ? a(c).spy : c.t.volume.parchemins.go),
  dire: (x, c) => (c.t.volume.parchemins.say as Record<string, string>)[x.sorte],
};
