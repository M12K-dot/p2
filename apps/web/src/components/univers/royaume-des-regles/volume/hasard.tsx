import { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const N = royaume.CASES, monde = (c: Ecrit) => c.v.world as royaume.HasardView;

/** Mes six cases, les six d'en face, puis ma rigole et la sienne : chacune écrit son compte. */
export const hasard: ModeVolume = {
  geste: "maintenir", sonGeste: "pose",
  points: (c) => {
    const w = monde(c), a = c.r.act, colon = c.r.colon, base = w.mine * N, autre = (1 - w.mine) * N, moi = c.v.me === null ? c.nom(w.moi) : c.r.play.you, lui = w.lui === null ? "" : c.nom(w.lui);
    return [
      ...Array.from({ length: N }, (_, k) => { const n = w.plat[base + k]!, ok = w.jouables.includes(k); return { nom: String(n), long: `${a.pitN(k + 1)}, ${a.seeds(n)}${ok ? `. ${c.lecon(w.sujets[k]!)}. ${a.landing(royaume.semer(w.plat, base + k).pris)}` : ""}`, ouvert: ok, zone: true, choix: ok ? { trou: k } : null }; }),
      ...Array.from({ length: N }, (_, k) => { const n = w.plat[autre + k]!; return { nom: String(n), long: `${a.theirSide}${colon}${a.pitN(k + 1)}, ${a.seeds(n)}`, ouvert: false, zone: true, choix: null }; }),
      { nom: `${moi} ${w.pris[w.mine]}`, long: `${moi}${colon}${a.seeds(w.pris[w.mine])}`, ouvert: false, zone: true, choix: null }, { nom: lui && `${lui} ${w.pris[1 - w.mine]}`, long: lui && `${lui}${colon}${a.seeds(w.pris[1 - w.mine]!)}`, ouvert: false, zone: true, choix: null },
    ];
  },
  choisi: (c) => { const w = monde(c), a = c.r.act, k = num(c.d?.trou); if (k === null) return { titre: a.pit }; const de = w.mine * N + k, n = royaume.semer(w.plat, de).pris; return { titre: `${a.pitN(k + 1)}, ${a.seeds(w.plat[de]!)}`, sous: c.lecon(w.sujets[k]!), note: n ? c.r.volume.hasard.takes(n) : c.r.volume.hasard.none }; },
  invite: (c) => (c.souris ? c.r.volume.hasard.mouse : c.r.volume.hasard.hold), bouton: (c) => c.r.volume.hasard.sow,
  dire: (x, c) => (x.sorte === "prise" ? c.r.volume.hasard.took(x.n ?? 1, x.qui === c.v.me ? null : c.nom(x.qui ?? 0)) : undefined),
};
