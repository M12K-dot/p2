import { royaume } from "@p2/pedagogy/client";
import { cn } from "@/lib/cn";
import { Art, trait8 } from "../art";
import { LOI_VIDE, loiAvec, num, type Draft } from "../choix";
import { carteDite, loiDite } from "../recit";
import type { Ecrit, ModeVolume } from "./modes";

const MAIN = 5, RANGS = [["c", "couleurs", "color"], ["f", "figures", "figure"], ["n", "nombres", "number"]] as const;
const monde = (c: Ecrit) => c.v.world as royaume.CacheeView, loi = (c: Ecrit) => c.d?.dire as royaume.Loi | undefined;

/** Composer la loi : un trait par rangée, « peu importe » d'abord. Les tuiles choisies flottent devant la porte. */
function Loi({ c, touche }: { c: Ecrit; touche: (d: Draft) => void }) {
  const r = c.r, a = r.act, l = loi(c)!;
  return <div className="cachee-loi">{RANGS.map(([k, mots, titre]) => <div key={k} role="group" aria-label={a[titre]}><span aria-hidden>{a[titre]}</span>{[null, ...r[mots].keys()].map((x) => <button key={String(x)} type="button" aria-label={x === null ? a.any : r[mots][x]} aria-pressed={l[k] === x} onClick={() => touche(loiAvec(c.d, k, x))}>{x === null ? <i aria-hidden>?</i> : <Art svg={trait8(k, x)} />}</button>)}</div>)}</div>;
}
/** Cinq cartes en main, la porte vue par chacune d'elles, puis le nom de chaque joueur sur la berge. */
export const cachee: ModeVolume = {
  geste: (c) => (loi(c) ? "toucher" : "lancer"), sonGeste: "glisse",
  points: (c) => {
    const w = monde(c), t = c.r.volume.cachee, dire = !!loi(c), k5 = Array.from({ length: MAIN }, (_, k) => k);
    return [
      ...k5.map((k) => { const x = w.main[k]; return x ? { nom: dire ? "" : c.sujet(w.sujets[x.f]!.subject), long: t.take(carteDite(c.r, x), c.lecon(w.sujets[x.f]!)), ouvert: true, zone: true, choix: { carte: k } } : { nom: "", long: "", ouvert: false, zone: true, choix: null }; }),
      ...k5.map((k) => { const x = w.main[k]; return { nom: "", long: x ? t.show(carteDite(c.r, x)) : "", ouvert: !!x && !dire, zone: true, discret: true, choix: x ? { carte: k } : null }; }),
      ...c.v.seats.map((s) => ({ nom: c.nom(s.i), long: c.nom(s.i), ouvert: false, zone: true, choix: null })),
    ];
  },
  choisi: (c) => {
    const w = monde(c), a = c.r.act, l = loi(c), k = num(c.d?.carte), x = k === null ? undefined : w.main[k];
    if (l) { const n = royaume.conditions(l), faux = w.faux.some((f) => royaume.memeLoi(f, l)); return { titre: n ? loiDite(c.r, l, w.ou) : c.r.volume.cachee.law, note: faux ? c.r.volume.cachee.out : n === w.conditions ? undefined : `${a.sayHint(w.conditions)}${w.conditions > 1 ? ` ${w.ou ? a.or : a.and}` : ""}` }; }
    return x ? { titre: carteDite(c.r, x), sous: c.lecon(w.sujets[x.f]!) } : { titre: c.r.volume.cachee.ask, sous: undefined };
  },
  planche: (c, touche) => {
    const a = c.r.act, dire = !!loi(c);
    return <><div className="cachee-onglets"><button type="button" aria-pressed={!dire} onClick={() => touche(null)}>{a.show}</button><button type="button" aria-pressed={dire} onClick={() => touche(LOI_VIDE)}>{a.say}<small>{a.left(monde(c).restantes)}</small></button></div>{dire ? <Loi c={c} touche={touche} /> : null}</>;
  },
  invite: (c) => (loi(c) ? "" : c.souris ? c.r.volume.cachee.mouse : c.r.volume.cachee.flick), bouton: (c) => (loi(c) ? c.r.act.say : c.r.volume.cachee.push),
  dire: (x, c) => { const t = c.r.volume.cachee; return x.sorte === "passe" ? t.pass : x.sorte === "renvoie" ? t.back : x.sorte === "enonce" ? t.says(c.nom(x.qui ?? 0)) : x.sorte === "ecartee" ? t.wrong : x.sorte === "trouvee" ? t.found : undefined; },
};
