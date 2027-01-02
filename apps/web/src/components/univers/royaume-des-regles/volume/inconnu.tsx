import { royaume } from "@p2/pedagogy/client";
import { Art, PIECE } from "../art";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const N = royaume.COTE, CASES = N * N, monde = (c: Ecrit) => c.v.world as royaume.InconnuView, maj = (x: string) => x[0]!.toUpperCase() + x.slice(1);
const caseDite = (c: Ecrit, at: number) => c.r.act.case(Math.floor(at / N) + 1, (at % N) + 1);

/** Seize cases, trois pièces sur leurs coussins, puis le nom de chaque joueur au-dessus de son lutrin. */
export const inconnu: ModeVolume = {
  geste: "glisser", sonGeste: "glisse",
  points: (c) => {
    const w = monde(c), t = c.r.volume.inconnu, p = num(c.d?.p), at = num(c.d?.at);
    return [
      ...w.cases.map((x, i) => ({ nom: "", long: `${maj(caseDite(c, i))}${c.r.colon}${x === null ? c.r.act.free : c.r.pieces[x]}`, ouvert: p !== null && x !== p, discret: true, zone: true, choix: { p, at: i } })),
      ...w.sujets.map((s, k) => ({ nom: c.sujet(s.subject), long: t.take(c.r.laPiece[k]!, c.lecon(s)), ouvert: true, zone: true, choix: at !== null && w.cases[at] !== k ? { p: k, at } : { p: k } })),
      ...c.v.seats.map((s) => ({ nom: c.nom(s.i), long: c.nom(s.i), ouvert: false, zone: true, choix: null })),
    ];
  },
  glisse: (at, de) => (at < CASES && de !== null && de >= CASES && de < CASES + 3 ? { p: de - CASES, at } : null),
  choisi: (c) => {
    const w = monde(c), t = c.r.volume.inconnu, p = num(c.d?.p), at = num(c.d?.at); if (p === null) return null; const s = w.sujets[p]!, la = c.r.laPiece[p]!, x = at === null ? null : w.cases[at]!;
    return at === null ? { titre: maj(la), sous: c.lecon(s), note: t.chosen(la) } : { titre: maj(t.on(la, caseDite(c, at))), sous: c.lecon(s), note: x === null ? undefined : t.swap(c.r.laPiece[x]!) };
  },
  invite: (c) => (c.souris ? c.r.volume.inconnu.mouse : c.r.volume.inconnu.drag), bouton: (c) => { const p = num(c.d?.p); return p === null ? c.r.volume.inconnu.put0 : c.r.volume.inconnu.put(c.r.laPiece[p]!); },
  dire: (x, c) => { const t = c.r.volume.inconnu; return x.sorte === "lanternes" ? t.of4(x.n ?? 0) : x.sorte === "brume" ? t.fog : x.sorte === "trouve" ? t.found : x.sorte === "sien" ? t.theirs(c.nom(x.qui ?? 0)) : undefined; },
  carnet: (c) => <ul className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">{c.v.seats.filter((s) => !s.me).map((s) => { const x = monde(c).autres[s.i]!; return <li key={s.i}><p className="truncate leading-tight font-bold">{s.short}</p><p className="text-sm leading-tight">{x.lanternes === null ? c.r.volume.inconnu.fog : c.r.volume.inconnu.of4(x.lanternes)}</p>
    <div className="royaume-mini mt-1" role="img" aria-label={x.cases.flatMap((p, at) => (p === null ? [] : [`${caseDite(c, at)}${c.r.colon}${c.r.pieces[p]}`])).join(", ") || c.r.volume.empty}>{x.cases.map((p, at) => <i key={at}>{p === null ? null : <Art svg={PIECE[p]!} />}</i>)}</div></li>; })}</ul>,
};
