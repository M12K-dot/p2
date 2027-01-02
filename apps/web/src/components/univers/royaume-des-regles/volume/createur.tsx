import { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const MACHINE = 3, JOUETS = 4, MAX = 12, ROYAL = 16, OUTIL = 17, COFFRET = 18, monde = (c: Ecrit) => c.v.world as royaume.CreateurView, piege = (c: Ecrit) => (c.d?.piege as royaume.Piege | undefined) ?? "simple", maj = (x: string) => x[0]!.toUpperCase() + x.slice(1);
type Defi = royaume.CreateurView["defis"][number];
const auteur = (c: Ecrit, x: Defi) => (x.de < 0 ? c.r.act.secretBy : x.de === c.v.me ? c.r.act.mine : c.r.act.by(c.nom(x.de)));
/** Le défi en mots : matière, niveau, et son piège s'il en a un. */
const dit = (c: Ecrit, x: Defi) => `${c.sujet(x.t.subject)}, ${c.r.act.levels[x.niveau - 1]}${x.piege === "simple" ? "" : `, ${c.r.pieges[x.piege]![0].toLowerCase()}`}`;
const libre = (c: Ecrit, k: number) => { const w = monde(c), x = w.defis[k]; return !!x && x.de !== c.v.me && (w.phase === "voter" || !w.joue.includes(k)); };

/** Trois cubes, la machine, douze jouets, le roi, la clé ou la cocarde, le coffret, puis le nom et les points de chacun. */
export const createur: ModeVolume = {
  geste: "glisser", sonGeste: "levier", pose: (c) => monde(c).phase === "composer",
  points: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.createur, ferme = { nom: "", long: "", ouvert: false, zone: true, choix: null }, cle = w.phase === "jouer" ? "defi" : "voix";
    return [
      ...[0, 1, 2].map((k) => (w.phase === "composer" ? { nom: c.sujet(w.sujets[k]!.subject), long: c.lecon(w.sujets[k]!), ouvert: true, zone: true, choix: { ...c.d, t: k } } : ferme)), { ...ferme, long: w.phase === "composer" ? t.machine : "" },
      ...Array.from({ length: MAX }, (_, k) => { const x = w.defis[k]; if (!x || w.phase === "composer") return ferme; const ok = libre(c, k); return { nom: w.phase === "voter" ? c.sujet(x.t.subject) : w.joue.includes(k) ? a.done : x.de === c.v.me ? a.mine : a.gain(x.gain), long: `${dit(c, x)}, ${auteur(c, x)}. ${w.phase === "voter" ? a.passed(x.reussis) : a.gain(x.gain)}`, ouvert: ok, zone: true, choix: ok ? { [cle]: k } : null }; }),
      w.phase === "jouer" ? { nom: a.gain(w.royal), long: `${a.royal}. ${a.royalHint(w.royal)}`, ouvert: true, zone: true, choix: { defi: -1 } } : ferme,
      { ...ferme, long: w.phase === "jouer" ? t.key : w.phase === "voter" ? t.ribbon : "" },
      w.phase === "voter" ? { nom: a.noVote, long: a.noVote, ouvert: true, zone: true, choix: { voix: -1 } } : ferme,
      ...c.v.seats.map((s) => ({ nom: `${c.nom(s.i)} ${w.pts[s.i]}`, long: `${c.nom(s.i)}, ${a.gain(w.pts[s.i]!)}`, ouvert: false, zone: true, choix: null })),
    ];
  },
  glisse: (at, de, c) => { const w = monde(c); if (w.phase === "composer") return at === MACHINE && de !== null && de < 3 ? { ...c.d, t: de } : null; if (de !== OUTIL) return null; const k = at - JOUETS; return at === ROYAL && w.phase === "jouer" ? { defi: -1 } : at === COFFRET && w.phase === "voter" ? { voix: -1 } : k >= 0 && k < MAX && libre(c, k) ? (w.phase === "jouer" ? { defi: k } : { voix: k }) : null; },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.createur; if (w.phase === "composer") { const k = num(c.d?.t); return { titre: k === null ? a.build : c.lecon(w.sujets[k]!), note: c.r.pieges[piege(c)]![1] }; }
    const jouer = w.phase === "jouer", k = num(jouer ? c.d?.defi : c.d?.voix), x = k === null ? undefined : w.defis[k]; if (k === null) return { titre: jouer ? a.play : a.vote, note: jouer && !w.defis.length ? a.empty : undefined };
    return x ? { titre: maj(dit(c, x)), sous: `${maj(auteur(c, x))}. ${jouer ? a.gain(x.gain) : a.passed(x.reussis)}`, note: jouer && x.piege !== "simple" ? c.r.pieges[x.piege]![1] : undefined } : { titre: jouer ? a.royal : a.noVote, note: jouer ? a.royalHint(w.royal) : t.keepRibbon };
  },
  planche: (c, touche) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.createur, n = num(c.d?.niveau) ?? 1, p = piege(c), total = royaume.budget(n, p), part = num(c.d?.part) ?? 1, garde = (x: { niveau?: number; piege?: royaume.Piege }) => { const b = royaume.budget(x.niveau ?? n, x.piege ?? p); return { ...c.d, niveau: n, piege: p, ...x, part: Math.max(1, Math.min(b - 1, part)) }; };
    if (w.phase !== "composer") return w.defis.length > MAX ? <div className="tuiles defile" role="group" aria-label={w.phase === "jouer" ? a.play : a.vote}>{w.defis.slice(MAX).map((x, i) => { const k = i + MAX; return <button key={k} type="button" disabled={!libre(c, k)} aria-pressed={(w.phase === "jouer" ? c.d?.defi : c.d?.voix) === k} onClick={() => touche(w.phase === "jouer" ? { defi: k } : { voix: k })}>{c.sujet(x.t.subject)}<small>{auteur(c, x)}</small></button>; })}</div> : null;
    return <div className="compose">
      <div className="tuiles" role="group" aria-label={a.buildLevel}>{a.levels.map((x, k) => <button key={x} type="button" aria-pressed={n === k + 1} onClick={() => touche(garde({ niveau: k + 1 }))}>{maj(x)}<small>{a.gain(royaume.budget(k + 1, p))}</small></button>)}</div>
      <div className="tuiles" role="group" aria-label={a.trap}>{royaume.PIEGES.map((x) => <button key={x} type="button" aria-pressed={p === x} onClick={() => touche(garde({ piege: x }))}>{x === "simple" ? t.plain : c.r.pieges[x]![0]}</button>)}</div>
      <div className="partage" role="group" aria-label={a.share}><button type="button" aria-label={t.less} disabled={part <= 1} onClick={() => touche({ ...garde({}), part: part - 1 })}>−</button><p aria-live="polite"><b>{part}</b> {t.forThem}<br /><b>{total - part}</b> {t.forMe}</p><button type="button" aria-label={t.more} disabled={part >= total - 1} onClick={() => touche({ ...garde({}), part: part + 1 })}>+</button></div>
    </div>;
  },
  invite: (c) => { const t = c.r.volume.createur, w = monde(c); return w.phase === "composer" ? t.drag : w.phase === "jouer" ? t.wind : t.pin; }, bouton: (c) => { const t = c.r.volume.createur, w = monde(c); return w.phase === "composer" ? t.make : w.phase === "jouer" ? t.turn : num(c.d?.voix) === -1 ? c.r.act.noVote : t.give; },
  dire: (x, c) => { const t = c.r.volume.createur, n = x.n ?? 1; return x.sorte === "fabrique" ? t.made : x.sorte === "prefere" ? (x.qui === c.v.me ? t.bestMine : x.qui === undefined ? t.best : t.bestOf(c.nom(x.qui))) : x.sorte === "gain" || x.sorte === "gainLui" ? `+${n}` : undefined; },
};
