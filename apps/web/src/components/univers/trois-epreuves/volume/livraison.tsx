import type { LivraisonView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const ROLES = ["porter", "ouvrir", "caler"] as const, monde = (c: Ecrit) => c.v.world as LivraisonView, ici = (c: Ecrit, pas = 0) => { const w = monde(c); return w.way[Math.min(w.steps - 1, w.teams[w.mine ?? 0]!.at + pas)]!; };
/** La question vient du terrain sous la jarre, ou de celui d'après quand on ouvre la voie. Caler n'a pas de matière imposée. */
const sujet = (c: Ecrit, r: string) => (r === "caler" ? undefined : c.lecon(ici(c, r === "ouvrir" ? 1 : 0)));
/** La jarre, le chemin devant, le tas de paille. */
export const livraison: ModeVolume = {
  geste: "maintenir", sonGeste: "bois",
  points: (c) => ROLES.map((r) => { const a = c.t.act, n = c.v.picks.filter((x) => Math.floor(x.seat / 3) === (monde(c).mine ?? 0) && (x.choice as { role?: string } | null)?.role === r).length; return { nom: c.t.words.roles[ROLES.indexOf(r)]!, long: [a.roles[r], sujet(c, r), a.roleHint[r]].filter(Boolean).join(". ") + (n ? c.t.volume.allies(n) : ""), ouvert: true, amis: n, choix: { role: r } }; }),
  choisi: (c) => { const a = c.t.act, r = c.d?.role as string | undefined; return r ? { titre: a.roles[r]!, sous: sujet(c, r), note: a.roleHint[r] } : null; },
  appel: (c) => { const a = c.t.act, x = ici(c); return `${a.lands[x.land]}${c.t.colon}${c.t.volume.livraison.what}`; }, invite: (c) => `${c.souris ? c.t.volume.livraison.hintMouse : c.t.volume.livraison.hint} ${c.t.act.risk(ici(c).risk)}.`,
  bouton: (c) => { const k = c.t.volume.livraison.go as Record<string, string>; return k[(c.d?.role as string | undefined) ?? "porter"]!; },
  dire: (x, c) => { const k = c.t.volume.livraison, n = x.n ?? 0; return x.sorte === "fele" ? k.crack(n) : x.sorte === "cale" ? k.mend(n) : x.sorte === "convoi" ? k.steps(n) : x.sorte === "livree" ? k.there(n) : (k.say as Record<string, string>)[x.sorte]; },
};
