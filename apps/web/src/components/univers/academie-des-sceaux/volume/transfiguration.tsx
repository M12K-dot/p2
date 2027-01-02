import { sceaux } from "@p2/pedagogy/client";
import { FORME } from "@p2/game/src/academie-des-sceaux/signes";
import { Art, LUMIERE } from "../art";
import { cadreIcone } from "../lignes";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.TransfigurationView, m = (c: Ecrit) => c.m.transfiguration, TON: Record<sceaux.Form, string> = { ranger: "#5fe0c8", ordonner: "#ffc069", regler: "#ff8fb4", calculer: "#9dbdff", construire: "#d2a8ff" };
/** Les miroirs, dans l'ordre des formes : celui du moment pour suivre, les autres pour devancer. */
export const transfiguration: ModeVolume = {
  geste: "maintenir", sonGeste: "lit",
  points: (c) => { const w = monde(c), a = c.t.act; return w.forms.map((f) => ({ nom: a.forms[f]!, long: f === w.form ? `${a.now}${c.t.colon}${a.forms[f]}. ${a.followHint}` : `${a.ahead}${c.t.colon}${a.forms[f]}. ${a.aheadHint}`, ouvert: true, choix: f === w.form ? { act: "suivre" } : { act: "devancer", form: f } })); },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d; if (!d) return null; const f = (d.act === "suivre" ? w.form : d.form) as sceaux.Form | undefined; return f ? { titre: `${d.act === "suivre" ? a.follow : a.ahead}${c.t.colon}${a.forms[f]!.toLowerCase()}`, sous: c.lecon(w), note: d.act === "suivre" ? a.followHint : a.aheadHint, teinte: TON[f] } : null; },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => (c.d?.act === "devancer" ? c.t.act.ahead : m(c).go),
  jauge: (c, perte) => { const w = c.head.world as sceaux.TransfigurationView, n = Math.max(0, Math.min(w.max, w.hp - perte)); return { part: n / Math.max(1, w.max), texte: `${n}`, label: c.t.hud.life(n, w.max) }; },
  detail: (c) => { const w = c.head.world as sceaux.TransfigurationView, a = c.t.act; return <span className="flex w-full flex-wrap items-center gap-1 pt-0.5"><span className="sr-only">{a.cycle(w.cycle)}</span>{w.seen.slice(-5).map((f, i, l) => <span key={i} title={a.forms[f]} className={i === l.length - 1 ? "" : "opacity-55"}><Art svg={cadreIcone(FORME[f]!, LUMIERE[sceaux.FORMS.indexOf(f)]!)} className="size-7" /><span className="sr-only">{a.forms[f]}</span></span>)}{w.turned ? <span className="text-[var(--v-accent)]">{a.turned}</span> : null}</span>; },
  dire: (x, c) => (x.sorte === "mot" ? m(c).mots[x.n as 0] : undefined),
};
