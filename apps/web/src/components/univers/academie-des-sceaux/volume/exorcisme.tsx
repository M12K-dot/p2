import { sceaux } from "@p2/pedagogy/client";
import { LUMIERE } from "../art";
import type { Ecrit, ModeVolume } from "./modes";

const { N, effect } = sceaux, monde = (c: Ecrit) => c.v.world as sceaux.ExorcismeView, avant = (c: Ecrit) => c.head.world as sceaux.ExorcismeView, LECTURE = { read: true };
/** Ce qu'on sait d'un sceau, d'après les signes déjà lus. */
const sens = (c: Ecrit, k: number) => { const p = monde(c).possible, a = c.t.act; return p.length === 1 ? (effect(k, p[0]!) === 2 ? a.right : effect(k, p[0]!) === 0.5 ? a.eats : a.wrong) : p.length === N ? "" : p.some((n) => effect(k, n) === 2) ? a.maybe : a.wrong; };
const bat = (c: Ecrit, k: number) => c.t.wheel.beats[k]! + ".";
export const exorcisme: ModeVolume = {
  geste: "maintenir", sonGeste: "geste",
  // dans l'ordre de la scène : les cinq sceaux, puis le fléau, qu'on lit
  points: (c) => { const w = monde(c), amis = (f: (x: { seal?: number; read?: boolean }) => boolean) => c.v.picks.filter((p) => p.seat !== c.v.me && f((p.choice ?? {}) as { seal?: number; read?: boolean })).length; return [...w.seals.map((s, k) => ({ nom: c.sujet(s.subject), long: [c.t.act.seal(c.t.seals[k]!), c.lecon(s), sens(c, k), bat(c, k)].filter(Boolean).join(". "), ouvert: true, amis: amis((x) => x.seal === k), choix: { seal: k } })), { nom: c.t.volume.look, long: `${c.t.act.read}. ${c.t.act.readHint}`, ouvert: w.hidden > 0, amis: amis((x) => !!x.read), choix: LECTURE }]; },
  choisi: (c) => { const at = typeof c.d?.seal === "number" ? c.d.seal : null, a = c.t.act; return at !== null ? { titre: a.seal(c.t.seals[at]!), sous: c.lecon(monde(c).seals[at]!), note: [sens(c, at), bat(c, at)].filter(Boolean).join(" "), teinte: LUMIERE[at] } : c.d?.read ? { titre: a.read, sous: a.readHint } : null; },
  invite: (c) => (c.souris ? c.t.volume.mouse : c.t.volume.hold), bouton: (c) => (c.d?.read ? c.t.volume.read : c.t.volume.trace),
  ordres: (c) => (monde(c).hidden ? [{ key: "lire", label: c.t.act.read, on: !!c.d?.read, choix: LECTURE }] : []),
  titre: (c) => c.t.hud.plague(avant(c).at + 1, avant(c).total),
  jauge: (c, perte) => { const w = avant(c), pv = Math.max(0, Math.min(w.max, w.hp - perte)); return { part: pv / w.max, texte: `${pv}/${w.max}`, label: c.t.volume.life(pv, w.max) }; },
  detail: (c) => { const w = avant(c), p = w.possible; return <><span>{c.t.hud.circle(w.circle, w.circleMax)}</span><span className="text-[var(--v-accent)]">{p.length === N ? c.t.volume.unknown : c.t.volume.nature(p.map((k) => c.t.seals[k]!))}</span></>; },
  dire: (a, c) => { const k = c.t.volume; return a.sorte === "signe" ? c.t.signs[a.n!] : a.sorte === "nourri" ? (a.n ? `+${a.n}` : k.turned) : a.sorte === "calme" ? k.calmed : undefined; },
};
