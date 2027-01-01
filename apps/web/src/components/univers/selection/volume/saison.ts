import type { CinqView, ContratView, DernierView, GenieView, LigueView, RevancheView } from "@p2/pedagogy/client";
import { bande, est, joint, mode } from "./commun";
import type { Ecrit } from "./modes";

const MAISONS = ["harmattan", "monolithe", "maree", "foudre"] as const;
/** Ligue des Académies : un étendard à rejoindre, puis le ballon vers le leur, le nôtre, ou notre style. */
export const ligue = mode({
  geste: "lancer", cle: (c) => (c.v.world as LigueView).phase,
  options: (c) => {
    const w = c.v.world as LigueView, a = c.t.act;
    if (w.phase === "choix") return MAISONS.map((h, i) => ({ nom: c.t.words[h]!, titre: a.joinHouse(c.t.words[h]!), sous: `${c.t.houses[h]![1]}, ${c.sujet(w.house[i]!.subject)}`, note: joint(c.t.houses[h]![2], a.full), on: est(c, "academie", i), choix: { academie: i } }));
    const k = w.club ?? 0, h = MAISONS[k]!, serie = w.clubs[k]!.series;
    return [{ nom: `${a.score}\n${c.sujet(w.attaque.subject)}`, titre: a.score, sous: c.lecon(w.attaque), note: a.scoreHint, on: est(c, "act", "but"), choix: { act: "but" } }, { nom: `${a.cover}\n${c.sujet(w.garde.subject)}`, titre: a.cover, sous: c.lecon(w.garde), note: a.coverHint, on: est(c, "act", "garde"), choix: { act: "garde" } }, { nom: `${c.t.houses[h]![1]}\n${c.sujet(w.house[k]!.subject)}`, titre: c.t.houses[h]![1], sous: c.lecon(w.house[k]!), note: joint(c.t.houses[h]![2], h === "maree" && serie > 0 && c.t.hud.streak(serie)), on: est(c, "act", "style"), choix: { act: "style" } }];
  },
  dire: (a, c) => { if (a.sorte !== "technique" || a.qui === undefined) return undefined; const k = (c.v.world as LigueView).players[a.qui]?.club; return typeof k === "number" ? `${c.t.houses[MAISONS[k]!]![1]}${a.n ? ` +${a.n}` : ""}` : undefined; },
});

const jetons = (c: Ecrit) => Math.min((c.v.world as ContratView).purse, typeof c.d?.mise === "number" ? c.d.mise : 0);
/** Contrat des Académies : miser sur une recrue, puis l'aligner. */
export const contrat = mode({
  geste: "tendre", cle: (c) => (c.v.world as ContratView).phase, rappel: (c) => { const w = c.v.world as ContratView; return w.phase === "match" && w.foe !== null ? c.t.act.facingClub(c.nom(w.foe)) : undefined; },
  options: (c) => {
    const w = c.v.world as ContratView, a = c.t.act, titre = (x: { subject: string; force: number | null }) => `${c.sujet(x.subject)}, ${a.force(x.force)}`;
    if (w.phase === "vente") return w.lots.map((x, k) => ({ nom: c.sujet(x.subject), titre: titre(x), sous: c.lecon(x), note: w.purse ? a.bidHint : a.broke, on: est(c, "lot", k), choix: { mise: jetons(c), lot: k } }));
    return w.team.map((x, k) => ({ nom: c.sujet(x.subject), titre: titre(x), sous: c.lecon(x), note: a.rested, on: est(c, "joue", k), choix: { joue: k }, off: !!x.used }));
  },
  rangs: (c) => { const w = c.v.world as ContratView, n = jetons(c); return w.phase !== "vente" || !w.purse ? [] : [{ key: "mise", titre: c.t.act.bid(n, w.purse), liste: [], curseur: { max: w.purse, val: n, nom: c.t.act.stake, choix: (x) => ({ ...c.d, mise: Math.max(0, Math.min(w.purse, x)) }) } }]; },
});

/** Match des 5 Meilleurs : l'allure d'une course, puis un ballon géant à pousser. */
export const cinq = mode({
  geste: "frotter", cle: (c) => (c.v.world as CinqView).phase,
  rappel: (c) => { const w = c.v.world as CinqView; return w.phase === "course" ? c.t.act.cutAt(w.cut) : w.top ? c.t.act.sideTop(w.elite.length) : c.t.act.sideRest; },
  options: (c) => {
    const w = c.v.world as CinqView, a = c.t.act;
    if (w.phase === "course") return a.paces.map(([l, n], i) => ({ nom: l, titre: l, sous: c.lecon(w.topics[0]!), note: n, on: est(c, "allure", i + 1), choix: { allure: i + 1 } }));
    const camp = w.top ? 0 : 1;
    return w.topics.map((p, i) => { const n = c.v.picks.filter((x) => x.seat !== c.v.me && (x.choice as { couloir?: number } | null)?.couloir === i).length, l = w.last[i]; return { nom: c.sujet(p.subject), titre: `${a.corner[i]!}${c.t.colon}${c.sujet(p.subject)}`, sous: c.lecon(p), note: [l === null || l === undefined ? "" : l === camp ? a.laneOurs : a.laneTheirs, n ? a.crew(n) : ""].filter(Boolean).join(", ") || undefined, on: est(c, "couloir", i), choix: { couloir: i } }; });
  },
});

const GESTES = { sprint: "lancer", briques: "frotter", duel: "lancer", silence: "maintenir", tir: "lancer" } as const;
/** Dernier Égo : cinq épreuves, cinq façons de toucher l'écran. */
export const dernier = mode({
  geste: (c) => GESTES[(c.v.world as DernierView).heat], cle: (c) => (c.v.world as DernierView).heat, rappel: (c) => { const w = c.v.world as DernierView; return joint(c.t.act.heats[w.heat]![1], w.worth > 1 && c.t.act.double(w.worth)); },
  options: (c) => {
    const w = c.v.world as DernierView, a = c.t.act, sous = c.lecon(w.topics[0]!);
    if (w.heat === "sprint" || w.heat === "tir") { const k = w.heat === "tir" ? "cible" : "allure"; return (w.heat === "tir" ? a.targets : a.paces).map(([l, n], i) => ({ nom: l, titre: l, sous, note: n, on: est(c, k, i + 1), choix: { [k]: i + 1 } })); }
    if (w.heat === "briques") return Array.from({ length: w.bricks }, (_, i) => ({ nom: String(i + 1), zone: true, titre: a.brick(i + 1), sous, note: i + 1 > w.bricks * 0.7 ? a.brickHard : undefined, on: est(c, "brique", i + 1), choix: { brique: i + 1 } }));
    if (w.heat === "silence") return w.topics.slice(0, 2).map((p, i) => ({ nom: c.sujet(p.subject), titre: c.sujet(p.subject), sous: c.lecon(p), on: est(c, "voie", i), choix: { voie: i } }));
    return w.rivals.map((i) => ({ nom: c.nom(i), titre: a.duelOn(c.nom(i)), sous, note: c.t.hud.crowns(w.players[i]!.crowns), on: est(c, "sur", i), choix: { sur: i } }));
  },
  rangs: (c) => { const w = c.v.world as DernierView; return w.heat !== "duel" ? [] : bande(c, c.t.volume.who, w.rivals, (i) => c.t.hud.crowns(w.players[i]!.crowns), "sur"); },
});

/** Défi du Génie : une face à fendre, ou la question, droit entre les yeux. */
export const genie = mode({
  geste: "frotter",
  options: (c) => {
    const w = c.v.world as GenieView, a = c.t.act, sous = c.lecon(w);
    return [...w.faces.map((x, i) => ({ nom: c.t.shapes[x.shape]!, titre: c.t.shapes[x.shape]!, sous, note: x.crack >= w.depth ? a.chip : x.open ? `${a.facesHint} ${maj(a.crackState(x.crack, w.depth))}.` : a.smooth, on: est(c, "face", i), choix: { face: i }, off: !x.open })), { nom: c.t.volume.question, titre: a.ask, sous, note: w.tries ? a.askHint(w.blow, w.tries) : a.spent, on: !!c.d?.question, choix: { question: true }, off: !w.tries }];
  },
});
const maj = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

const forme = (c: Ecrit) => (c.d?.act === "force" ? "force" : "place");
/** Revanche : un panneau, et la force du tir. */
export const revanche = mode({
  geste: "lancer", rappel: (c) => { const w = c.v.world as RevancheView, a = c.t.act; return w.leg === 2 ? (w.open.some((o) => o.double) ? a.backHint : a.backFree) : w.known ? a.knownHint(w.known) : undefined; },
  options: (c) => { const w = c.v.world as RevancheView, a = c.t.act; return w.notions.map((x, i) => { const o = w.open.find((y) => y.at === i); return { nom: c.sujet(x.subject), titre: c.sujet(x.subject), sous: c.lecon(x), note: joint(forme(c) === "force" ? a.forcedHint : a.placedHint, o?.double && `${maj(a.twice)}.`), on: est(c, "notion", i), choix: { act: forme(c), notion: i }, off: !o }; }); },
  rangs: (c) => { const a = c.t.act, n = typeof c.d?.notion === "number" ? { notion: c.d.notion } : {}; return [{ key: "act", titre: c.t.volume.strike, liste: (["place", "force"] as const).map((k) => ({ key: k, label: k === "force" ? a.forcedShot : a.placed, long: `${k === "force" ? a.forcedShot : a.placed}${c.t.colon}${k === "force" ? a.forcedHint : a.placedHint}`, on: forme(c) === k, feu: k === "force", choix: { ...n, act: k } })) }]; },
});
