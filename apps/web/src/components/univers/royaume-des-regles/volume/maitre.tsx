import { royaume } from "@p2/pedagogy/client";
import { ARTICLE, Art } from "../art";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const ARTICLES = royaume.ARTICLES, MANETTE = 15, CRAN = 20, POIGNEE = 26, monde = (c: Ecrit) => c.v.world as royaume.MaitreView, arbitre = (c: Ecrit) => monde(c).arbitrage && monde(c).arbitre === c.v.me;
/** Un article de loi, à une position : « Le dernier marque double ». */
const loi = (c: Ecrit, k: number, p: number) => c.r.articles[ARTICLES[k]!]![1][p]!;
/** Ce que vaut une question, le sujet favori compris. */
const vaut = (c: Ecrit, t: number, dur: boolean) => { const l = monde(c).loi; return [dur ? 3 : 2, dur ? 5 : 1, 3][l[0]!]! + (l[1] && l[1] - 1 === t ? 2 : 0); };
const pari = (c: Ecrit) => num(c.d?.pari) ?? Math.round((c.v.seats.length - 1) * 0.6);

/** Quinze crans, cinq manettes, six crans de tirette, trois poignées, puis un nom par joueur. */
export const maitre: ModeVolume = {
  geste: "glisser", sonGeste: "levier", pose: arbitre,
  points: (c) => {
    const w = monde(c), t = c.r.volume.maitre, moi = arbitre(c), joue = !w.arbitrage && w.arbitre !== c.v.me, ferme = { nom: "", long: "", ouvert: false, zone: true, choix: null };
    return [
      ...ARTICLES.flatMap((a, k) => [0, 1, 2].map((p) => { const ok = moi && w.loi[k] !== p; return { nom: "", long: `${c.r.articles[a]![0]}${c.r.colon}${loi(c, k, p)}${w.loi[k] === p ? `, ${c.r.act.now}` : ""}`, ouvert: ok, zone: true, choix: ok ? { ...c.d, article: k, position: p, pari: pari(c) } : null }; })),
      ...ARTICLES.map((a, k) => ({ ...ferme, long: `${t.lever} ${c.r.articles[a]![0]}`, ouvert: moi, choix: moi ? { article: k, pari: pari(c) } : null })),
      ...[0, 1, 2].flatMap((k) => [false, true].map((dur) => (joue ? { nom: `+${vaut(c, k, dur)}`, long: `${c.lecon(w.sujets[k]!)}, ${dur ? t.hard : t.easy}. ${c.r.act.gain(vaut(c, k, dur))}`, ouvert: true, zone: true, choix: { t: k, dur } } : ferme))),
      ...[0, 1, 2].map((k) => (joue ? { nom: c.sujet(w.sujets[k]!.subject), long: c.lecon(w.sujets[k]!), ouvert: true, zone: true, choix: { t: k, dur: false } } : ferme)),
      ...c.v.seats.map((s) => ({ ...ferme, nom: `${c.nom(s.i)} ${w.pts[s.i]}`, long: `${c.nom(s.i)}, ${c.r.act.gain(w.pts[s.i]!)}` })),
    ];
  },
  glisse: (at, de, c) => { const w = monde(c); if (de === null) return null; if (de >= MANETTE && de < CRAN) { const k = de - MANETTE, p = at - k * 3; return arbitre(c) && p >= 0 && p < 3 && w.loi[k] !== p ? { ...c.d, article: k, position: p, pari: pari(c) } : null; } const t = de - POIGNEE, x = at - CRAN - t * 2; return !w.arbitrage && t >= 0 && t < 3 && (x === 0 || x === 1) ? { t, dur: x === 1 } : null; },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.maitre; if (w.arbitrage) { const k = num(c.d?.article), p = num(c.d?.position); return k === null || p === null ? { titre: a.change, note: a.guessHint(...w.primes) } : { titre: loi(c, k, p), note: a.guessHint(...w.primes) }; }
    const k = num(c.d?.t), aide = c.v.me !== null && w.bas.includes(c.v.me) && w.loi[2] ? a.helpedNow : undefined; return k === null ? { titre: t.ask, note: aide } : { titre: c.lecon(w.sujets[k]!), sous: `${c.d?.dur === true ? t.hardOne : t.easyOne}${c.r.colon}${a.gain(vaut(c, k, c.d?.dur === true))}`, note: aide };
  },
  /** La loi en entier, toujours sous les yeux : ce qui vient de changer est en jaune. */
  affiche: (c) => { const w = monde(c), a = c.r.act; return <div className="maitre-loi">{w.arbitrage ? null : <p>{w.arbitre === c.v.me ? a.youReferee : a.referee(c.nom(w.arbitre))}{w.annonce === null ? "" : ` ${a.announced(w.annonce)}`}</p>}<ul aria-label={a.law}>{ARTICLES.map((x, k) => <li key={x} data-neuf={w.dernier === k ? "" : undefined} data-vide={k && !w.loi[k] ? "" : undefined}><Art svg={ARTICLE[k]!} /><span>{loi(c, k, w.loi[k]!)}</span></li>)}</ul></div>; },
  /** L'annonce de l'arbitre : combien réussiront. */
  planche: (c, touche) => { if (!arbitre(c)) return null; const n = pari(c), max = c.v.seats.length - 1, t = c.r.volume.maitre, va = (p: number) => touche({ ...c.d, pari: p }); return <div className="partage" role="group" aria-label={c.r.act.guess}><button type="button" aria-label={t.less} disabled={n <= 0} onClick={() => va(n - 1)}>−</button><p aria-live="polite"><span>{c.r.act.guess} <b>{n}</b></span></p><button type="button" aria-label={t.more} disabled={n >= max} onClick={() => va(n + 1)}>+</button></div>; },
  invite: (c) => (monde(c).arbitrage ? c.r.volume.maitre.slide : c.r.volume.maitre.pull), bouton: (c) => (monde(c).arbitrage ? c.r.volume.maitre.enact : c.r.volume.maitre.go),
  dire: (x, c) => { const t = c.r.volume.maitre, n = x.n ?? 0; switch (x.sorte) { case "loi": return ARTICLES[x.qui ?? 0] ? loi(c, x.qui ?? 0, Math.min(2, n)) : undefined; case "figee": return t.same; case "parie": return t.calls(n); case "pile": return t.exact(n); case "presque": return t.near(n); case "gain": case "gainLui": return `+${n}`; default: return undefined; } },
};
