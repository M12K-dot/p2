import type { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const LETTRES = "ABCDEF", monde = (c: Ecrit) => c.v.world as royaume.RealiteView, texte = (c: Ecrit) => c.r.mondes[monde(c).monde]!;
/** Ce que mon équipe a déjà dit d'une suite, et l'autre équipe quand on le sait. */
const nous = (c: Ecrit, i: number) => { const w = monde(c); return w.mine === null ? null : w.suites[i]!.prises[w.mine]; }, eux = (c: Ecrit, i: number) => { const w = monde(c); return w.mine === null ? null : w.suites[i]!.prises[1 - w.mine]; };
/** La suite qu'on tient : la même que la scène. */
const rang = (c: Ecrit) => { const l = monde(c).suites, k = l.findIndex((x) => x.k === num(c.d?.suite)); return k >= 0 ? k : l.findIndex((_, i) => !nous(c, i)); };
const note = (c: Ecrit, i: number) => { const a = c.r.act, x = monde(c).suites[i]!, n = nous(c, i); return [x.vrai === null ? "" : x.vrai ? a.trueThere : a.falseThere, n ? (n.juste ? a.oursOk : a.oursKo) : "", eux(c, i)?.juste ? a.theirsOk : ""].filter(Boolean).join(", "); };

/** Les deux portes, le pays en main, les deux mondes, puis un nom par joueur. */
export const realite: ModeVolume = {
  geste: "lancer", sonGeste: "glisse", tout: true,
  points: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.realite, i = rang(c), x = w.suites[i], pris = i < 0 || !!nous(c, i), m = w.mine ?? 0, ferme = { nom: "", long: "", ouvert: false, zone: true, choix: null };
    return [
      ...[true, false].map((vrai) => ({ nom: vrai ? a.yes : a.no, long: `${vrai ? a.yes : a.no}${x ? `${c.r.colon}${texte(c).s[x.k]}` : ""}`, ouvert: !pris, zone: true, choix: pris ? null : { suite: x!.k, vrai } })),
      { ...ferme, nom: x ? LETTRES[i]! : "", long: t.piece }, { ...ferme, nom: `${t.ours} ${w.total[m]}`, long: `${t.ours}${c.r.colon}${w.total[m]}` }, { ...ferme, nom: `${t.theirs} ${w.total[1 - m]}`, long: `${t.theirs}${c.r.colon}${w.total[1 - m]}` },
      ...c.v.seats.map((s) => ({ ...ferme, nom: c.nom(s.i), long: `${c.nom(s.i)}, ${c.r.act.gain(w.pts[s.i]!)}` })),
    ];
  },
  choisi: (c) => { const i = rang(c), x = monde(c).suites[i]; return x ? { titre: texte(c).s[x.k]!, note: note(c, i) || undefined } : null; },
  /** Ce qui a changé dans ce monde. */
  affiche: (c) => { const x = texte(c); return <p className="realite-monde"><b>{x.t}</b> {x.x}</p>; },
  /** Six suites, une lettre chacune ; la phrase de celle qu'on tient se lit en entier. */
  planche: (c, touche) => {
    const w = monde(c), a = c.r.act, i = rang(c), x = w.suites[i]; return <div className="realite-suites"><div className="tuiles" role="group" aria-label={a.pick}>{w.suites.map((s, k) => { const n = nous(c, k); return <button key={s.k} type="button" disabled={!!n} data-etat={n ? (n.juste ? "ok" : "non") : undefined} aria-pressed={k === i} aria-label={`${LETTRES[k]}. ${texte(c).s[s.k]}${note(c, k) ? `, ${note(c, k)}` : ""}`} onClick={() => touche({ suite: s.k })}>{LETTRES[k]}{n ? <small aria-hidden>{n.juste ? "✓" : "✗"}</small> : eux(c, k)?.juste ? <small aria-hidden>•</small> : null}</button>; })}</div>
      {x ? <p className="suite" aria-live="polite"><b>{LETTRES[i]}.</b> {texte(c).s[x.k]}</p> : <p className="suite">{a.closed}</p>}{eux(c, i < 0 ? 0 : i)?.juste && x ? <p className="aussi">{a.theirsOk[0]!.toUpperCase() + a.theirsOk.slice(1)}</p> : null}</div>;
  },
  invite: (c) => c.r.volume.realite.cast, bouton: (c) => { const t = c.r.volume.realite, v = c.d?.vrai; return v === true ? t.sayTrue : v === false ? t.sayFalse : t.cast; },
  dire: (x, c) => { const t = c.r.volume.realite, a = c.r.act, n = x.n ?? 0; switch (x.sorte) { case "collee": return t.stuck(n); case "perdue": return n ? t.wasTrue : t.wasFalse; case "ailleurs": return t.also; case "entier": return t.whole(n); case "quitte": return c.r.mondes[n]?.t ?? a.lastWorld; default: return undefined; } },
};
