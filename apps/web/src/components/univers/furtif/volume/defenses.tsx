import type { AnswerShape, DefensesView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as DefensesView, forme = (c: Ecrit, s: AnswerShape | null) => (s ? c.t.act.shape[s]! : c.t.act.unseen);
export const defenses: ModeVolume = {
  geste: "maintenir", sonGeste: "vapeur",
  points: (c) => { const w = monde(c), k = c.t.volume; if (w.core) return [{ nom: "", long: c.t.act.core, ouvert: true, choix: { core: true } }]; return w.shields.map((q, i) => { const amis = c.v.picks.filter((x) => (x.choice as { at?: number } | null)?.at === i).length; return { nom: c.sujet(q.subject), long: `${k.point(c.lecon(q), forme(c, q.shape), q.hp, q.max)}${amis ? k.allies(amis) : ""}`, vie: q.hp / q.max, ouvert: q.owner === null, amis, choix: { at: i } }; }); },
  choisi: (c) => {
    const w = monde(c), a = c.t.act; if (c.d?.core) return { titre: a.core, note: a.coreHint }; if (c.d?.study) return { titre: a.study, note: a.studyHint }; const q = typeof c.d?.at === "number" ? w.shields[c.d.at] : undefined; if (!q) return null;
    return { titre: `${a.pierce} : ${forme(c, q.shape)}`.replace(" :", c.t.colon), sous: c.lecon(q), note: [q.next ? c.t.volume.defenses.next(forme(c, q.next)) : "", q.mine ? a.mine(q.mine) : ""].filter(Boolean).join(". ") || undefined };
  },
  invite: (c) => (monde(c).core ? c.t.act.coreHint : c.souris ? c.t.volume.defenses.mouse : c.t.volume.defenses.hold), bouton: (c) => (c.d?.study ? c.t.volume.confirm : c.t.volume.defenses.fire),
  ordres: (c) => { const moi = c.v.me === null ? null : monde(c).agents[c.v.me]!; return monde(c).core ? [] : [{ key: "study", label: c.t.act.study, note: moi?.full ? c.t.act.full : undefined, on: !!c.d?.study, choix: { study: true }, off: !moi || moi.full, ton: "aide" }]; },
  dire: (x, c) => (x.sorte === "eclat" ? c.t.volume.defenses.shard(x.qui === undefined ? "" : c.nom(x.qui)) : x.sorte === "vu" ? c.t.volume.defenses.seen : undefined),
};
