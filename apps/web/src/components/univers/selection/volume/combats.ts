import type { EveilView, PacteView, PuitsView, RoiView, VolView } from "@p2/pedagogy/client";
import { bande, est, mode } from "./commun";
import type { Ecrit } from "./modes";

const terrain = (c: Ecrit) => (typeof c.d?.terrain === "number" ? c.d.terrain : 0);
/** Roi contre Tous : du trône, je tiens ou je défie ; de la file, je cours ou je prends de l'élan. */
export const roi = mode({
  geste: (c) => ((c.v.world as RoiView).role === "roi" ? "maintenir" : "lancer"), cle: (c) => ((c.v.world as RoiView).role === "roi" ? "roi" : ""),
  options: (c) => {
    const w = c.v.world as RoiView, a = c.t.act, sous = c.lecon(w), e = c.v.me === null ? 0 : w.players[c.v.me]!.elan;
    if (w.role === "roi") return [{ nom: a.keep, titre: a.keep, sous, note: a.keepHint, on: est(c, "act", "garde"), choix: { act: "garde", terrain: terrain(c) } }, { nom: a.defy, titre: a.defy, sous, note: a.defyHint, on: est(c, "act", "defi"), choix: { act: "defi", terrain: terrain(c) } }];
    return [{ nom: a.storm, titre: a.storm, sous, note: w.role === "ligne" ? a.stormHint(1 + e) : a.stormFar, on: est(c, "act", "assaut"), choix: { act: "assaut" } }, { nom: a.gather, titre: a.gather, sous, note: a.gatherHint, on: est(c, "act", "elan"), choix: { act: "elan" } }];
  },
  rangs: (c) => { const w = c.v.world as RoiView; return w.role !== "roi" ? [] : [{ key: "terrain", titre: c.t.act.nextGround, liste: w.offers.map((o, i) => ({ key: String(i), label: c.sujet(o.subject), long: `${c.t.act.nextGround}${c.t.colon}${c.lecon(o)}`, on: terrain(c) === i, choix: { act: c.d?.act ?? "garde", terrain: i } })) }]; },
});

/** Zone des Repêchés : une prise, deux prises, ou une corde à quelqu'un plus bas. */
export const puits = mode({
  geste: "lancer",
  options: (c) => {
    const w = c.v.world as PuitsView, a = c.t.act, r = w.routes;
    return [{ nom: `${a.climb}\n${c.sujet(r[0]!.subject)}`, titre: a.climb, sous: c.lecon(r[0]!), note: a.climbHint, on: est(c, "act", "grimper"), choix: { act: "grimper" } }, { nom: `${a.leap}\n${c.sujet(r[1]!.subject)}`, titre: a.leap, sous: c.lecon(r[1]!), note: a.leapHint, on: est(c, "act", "bondir"), choix: { act: "bondir" } }, ...w.ropes.map((i) => ({ nom: c.nom(i), titre: a.rope(c.nom(i)), sous: c.lecon(r[2]!), note: a.ropeHint, on: est(c, "corde", i), choix: { corde: i } }))];
  },
  rangs: (c) => { const w = c.v.world as PuitsView; return bande(c, c.t.act.ropes, w.ropes, (i) => c.t.hud.hold(w.players[i]!.at, w.height), "corde"); },
});

/** Test d'Éveil : deux dalles, une ancre, une pause. */
export const eveil = mode({
  geste: "maintenir", rappel: (c) => { const w = c.v.world as EveilView, m = w.mine; return m ? [c.t.act.steps(m.awake ? 2 : 1), c.t.prep.levels[(w.level ?? 1) - 1]!.toLowerCase(), ...(m.bare ? [c.t.act.bare.toLowerCase()] : [])].join(", ") : undefined; },
  options: (c) => {
    const w = c.v.world as EveilView, m = w.mine, a = c.t.act; if (!m) return [];
    return [...m.ways.map((o, i) => ({ nom: c.sujet(o.subject), titre: a.way(i), sous: c.lecon(o), on: est(c, "act", "monter") && est(c, "voie", i), choix: { act: "monter", voie: i } })),
      ...(m.anchors ? [{ nom: a.anchor, titre: a.anchor, sous: c.lecon(m.rock), note: a.anchorHint, on: est(c, "act", "ancrer"), choix: { act: "ancrer" }, off: m.anchor > 0 || m.at === 0 }, { nom: a.breathe, titre: a.breathe, note: a.breatheHint(m.rests), on: est(c, "act", "souffler"), choix: { act: "souffler" }, off: m.hearts >= w.hearts || m.rests <= 0 }] : [])];
  },
});

const technique = (c: Ecrit) => (typeof c.d?.tech === "string" ? c.d.tech : null);
/** Vol de Talent : je glisse le ballon, seul ou avec un médaillon, sur l'autre ou sur moi. */
export const vol = mode({
  geste: "glisser",
  options: (c) => {
    const w = c.v.world as VolView, a = c.t.act, tech = technique(c), act = c.d?.act, avec = tech ? c.t.talents[tech]!.join(c.t.colon) : undefined, seul = !act;
    return [{ nom: `${a.strike}\n${c.sujet(w.attaque.subject)}`, titre: a.strike, sous: c.lecon(w.attaque), note: avec ?? a.strikeHint, on: act === "attaque", choix: { act: "attaque", tech } }, { nom: `${a.block}\n${c.sujet(w.garde.subject)}`, titre: a.block, sous: c.lecon(w.garde), note: avec ?? a.blockHint, on: act === "garde", choix: { act: "garde", tech } },
      { nom: "", titre: c.t.volume.ball, on: false, choix: { ...(act ? { act } : {}), tech: null } }, ...w.bag.map((x) => ({ nom: c.t.talents[x.id]![0], titre: c.t.talents[x.id]![0], note: c.t.talents[x.id]![1], on: seul && tech === x.id, choix: { ...(act ? { act } : {}), tech: tech === x.id ? null : x.id }, off: x.used }))];
  },
  joue: (at, de, c) => { const w = c.v.world as VolView; return at > 1 ? null : { act: at ? "garde" : "attaque", tech: de === null ? technique(c) : de < 3 ? null : w.bag[de - 3]?.id ?? null }; },
  dire: (a, c) => { if (a.sorte !== "technique") return undefined; const e = c.v.log.at(-1)?.events.find((x) => x.k === "technique" && x.s === a.qui); return e?.x ? c.t.talents[e.x]?.[0] : undefined; },
});

/** Alliance Temporaire : une main tendue, une braise dans le pot, puis le serment. */
export const pacte = mode({
  geste: (c) => ((c.v.world as PacteView).phase === "match" ? "glisser" : "tendre"), cle: (c) => (c.v.world as PacteView).phase,
  rappel: (c) => { const w = c.v.world as PacteView; return w.phase === "pacte" ? undefined : w.ally === null ? c.t.act.alone : c.t.act.with(c.nom(w.ally)); },
  options: (c) => {
    const w = c.v.world as PacteView, a = c.t.act;
    if (w.phase === "pacte") return w.hands.map((i) => { const b = w.players[i]!.betrayals; return { nom: c.nom(i), titre: a.hand(c.nom(i)), sous: b === null ? undefined : a.masks(b), note: a.handHint, on: est(c, "avec", i), choix: { avec: i } }; });
    const sous = c.lecon(w), pot = w.pot ? a.pot(w.pot) : c.t.volume.pot;
    if (w.phase === "match") return [{ nom: pot, titre: pot, on: false, choix: { act: c.d?.act ?? "sur" }, depot: true }, { nom: a.sure, titre: a.sure, sous, note: a.sureHint, on: est(c, "act", "sur"), choix: { act: "sur" } }, { nom: a.dareIt, titre: a.dareIt, sous, note: a.dareItHint, on: est(c, "act", "ose"), choix: { act: "ose" } }];
    return [{ nom: a.faithful, titre: a.faithful, sous, note: a.faithfulHint, on: est(c, "act", "fidele"), choix: { act: "fidele" } }, { nom: a.betray, titre: a.betray, sous, note: a.betrayHint, on: est(c, "act", "trahir"), choix: { act: "trahir" } }];
  },
  rangs: (c) => { const w = c.v.world as PacteView; return w.phase !== "pacte" ? [] : bande(c, c.t.volume.who, w.hands, (i) => { const b = w.players[i]!.betrayals; return b === null ? undefined : c.t.act.masks(b); }, "avec"); },
  joue: (at, de, c) => ((c.v.world as PacteView).phase !== "match" ? null : at !== 0 ? null : { act: de === 2 ? "ose" : de === 1 ? "sur" : c.d?.act ?? "sur" }),
});
