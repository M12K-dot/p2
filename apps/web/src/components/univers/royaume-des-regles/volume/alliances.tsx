import type { royaume } from "@p2/pedagogy/client";
import { Art, MAISON } from "../art";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const MAX = 5, SOI = 5, OUTIL = 6, monde = (c: Ecrit) => c.v.world as royaume.AlliancesView, autres = (c: Ecrit) => c.v.seats.filter((s) => s.i !== c.v.me).map((s) => s.i), nommes = (c: Ecrit) => (c.d?.allies as number[] | undefined) ?? [];
/** Nommer quelqu'un, ou le retirer : jamais plus que le nombre de mes alliés. */
const noue = (c: Ecrit, i: number) => { const l = nommes(c); return { allies: l.includes(i) ? l.filter((x) => x !== i) : [...l, i].slice(-monde(c).allies) }; };
const choix = (c: Ecrit, i: number) => (monde(c).finale ? noue(c, i) : { aide: i });
/** Les maisons encore possibles de quelqu'un, dans la variante du carnet. */
const pistes = (c: Ecrit, i: number) => { const p = monde(c).pistes?.[i]; return p ? `${c.r.act.maybe}${c.r.colon}${p.map((m) => c.r.maisons[m]).join(", ")}` : undefined; };

/** Cinq invités, ma lanterne, le lotus ou le ruban, six mâts, puis le nom de chacun. */
export const alliances: ModeVolume = {
  geste: "glisser", sonGeste: "graine", pose: (c) => monde(c).finale && monde(c).allies > 1,
  points: (c) => {
    const w = monde(c), a = c.r.act, t = c.r.volume.alliances, l = autres(c), vide = { nom: "", long: "", ouvert: false, zone: true, choix: null };
    return [
      ...Array.from({ length: MAX }, (_, k) => { const i = l[k]; if (i === undefined) return vide; const p = pistes(c, i); return { nom: "", long: `${w.finale ? t.name(c.nom(i)) : t.help(c.nom(i))}${p ? `. ${p}` : ""}`, ouvert: !w.maison, zone: true, choix: w.maison ? null : choix(c, i) }; }),
      w.finale || w.mine === null ? vide : { nom: t.mine, long: `${a.self}. ${a.selfHint(w.hausses[1])}`, ouvert: true, zone: true, choix: { soi: true } },
      { ...vide, long: w.finale ? t.ribbon : t.lotus },
      ...Array.from({ length: 6 }, (_, k) => (k < w.total.length ? { ...vide, nom: String(w.total[k]), long: t.lantern(c.r.maisons[k]!, w.total[k]!) } : vide)),
      ...c.v.seats.map((s) => ({ ...vide, nom: c.nom(s.i), long: `${c.nom(s.i)}${w.maison ? `, ${c.r.maisons[w.maison[s.i]!]}` : ""}` })),
    ];
  },
  glisse: (at, de, c) => { if (de !== OUTIL) return null; const i = autres(c)[at]; if (monde(c).finale) return at < MAX && i !== undefined ? { allies: [...nommes(c).filter((x) => x !== i), i].slice(-monde(c).allies) } : null; return at === SOI ? { soi: true } : at < MAX && i !== undefined ? { aide: i } : null; },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, q = w.sujets[0]; if (w.finale) { const l = nommes(c); return { titre: l.length ? l.map((i) => c.nom(i)).join(", ") : a.name(w.allies), note: l.length < w.allies && l.length ? a.name(w.allies) : a.nameHint(w.hausses[2]) }; }
    const i = num(c.d?.aide), sous = q ? c.lecon(q) : undefined; return c.d?.soi === true ? { titre: a.self, sous, note: a.selfHint(w.hausses[1]) } : i === null ? { titre: a.help, note: a.helpHint(w.hausses[0]) } : { titre: c.r.volume.alliances.help(c.nom(i)), sous, note: pistes(c, i) ?? a.helpHint(w.hausses[0]) };
  },
  /** Une grande table : ceux qui n'ont pas de pierre se choisissent par leur nom. */
  planche: (c, touche) => { const w = monde(c), l = autres(c).slice(MAX); return l.length && !w.maison ? <div className="tuiles defile" role="group" aria-label={w.finale ? c.r.act.name(w.allies) : c.r.act.help}>{l.map((i) => <button key={i} type="button" aria-pressed={w.finale ? nommes(c).includes(i) : c.d?.aide === i} onClick={() => touche(choix(c, i))}>{c.nom(i)}</button>)}</div> : null; },
  /** Ma maison, que je suis seul à voir. */
  affiche: (c) => { const w = monde(c); return w.mine === null || w.maison ? null : <p className="ma-maison"><Art svg={MAISON[w.mine]!} /><span><b>{c.r.act.house(c.r.maisons[w.mine]!)}</b><small>{c.r.act.allies(w.allies)}</small></span></p>; },
  invite: (c) => (monde(c).finale ? c.r.volume.alliances.tie : c.r.volume.alliances.push), bouton: (c) => { const t = c.r.volume.alliances; return monde(c).finale ? t.unmask : c.d?.soi === true ? t.light : t.send; },
  dire: (x, c) => { const t = c.r.volume.alliances, n = x.n ?? 1; return x.sorte === "aide" ? (x.qui === undefined || x.qui === c.v.me ? t.lit : t.to(c.nom(x.qui))) : x.sorte === "lueur" ? `+${n}` : x.sorte === "trouves" ? t.found(n) : x.sorte === "manques" ? t.missed : undefined; },
};
