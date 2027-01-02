import type { CentView, ClassementView, DeuxView, EgosView, PremiereView, Shot, TroisView } from "@p2/pedagogy/client";
import { SIDE, WALL, reach } from "@p2/pedagogy/client";
import { bande, est, joint, mode } from "./commun";
import type { Ecrit } from "./modes";

/** Première Sélection : je tiens la balle et je la lance, ou je me prépare à la voir venir. */
export const premiere = mode({
  geste: (c) => ((c.v.world as PremiereView).targets.length ? "lancer" : "maintenir"), cle: (c) => ((c.v.world as PremiereView).targets.length ? "balle" : ""),
  options: (c) => {
    const w = c.v.world as PremiereView, a = c.t.act;
    if (w.targets.length) return w.targets.map((i) => ({ nom: `${c.nom(i)}\n${c.sujet(w.players[i]!.subject)}`, titre: a.aim(c.nom(i)), sous: c.lecon(w.players[i]!), note: a.aimHint, on: est(c, "on", i), choix: { on: i } }));
    return (["parer", "loin", "provoquer"] as const).map((k) => ({ nom: a.stance[k]![0], titre: a.stance[k]![0], note: a.stance[k]![1], on: est(c, "act", k), choix: { act: k } }));
  },
  rangs: (c) => { const w = c.v.world as PremiereView; return bande(c, c.t.volume.who, w.targets, (i) => c.sujet(w.players[i]!.subject), "on"); },
});

const tir = (c: Ecrit) => (typeof c.d?.tir === "number" ? c.d.tir : 1) as Shot, tombent = (w: CentView, at: number, k: Shot) => (w.wall ? reach(at, k, w.hot).filter((x) => w.wall![x] !== "0").length : 0);
/** Sélection des 100 : tout le mur se vise, case par case ; la force du tir se règle en bas. */
export const cent = mode({
  geste: "tendre", colonnes: SIDE,
  options: (c) => { const w = c.v.world as CentView, a = c.t.act, k = tir(c); return Array.from({ length: WALL }, (_, i) => { const on = est(c, "at", i), n = on ? tombent(w, i, k) : 0; return { nom: on ? a.hits(n) : "", titre: on ? a.falls(n) : c.t.volume.place((i % SIDE) + 1, Math.floor(i / SIDE) + 1), sous: on ? a.shots[k]!.join(", ") : undefined, note: on && w.hot ? a.hot : undefined, on, choix: { at: i, tir: k }, discret: true }; }); },
  rangs: (c) => { const w = c.v.world as CentView, a = c.t.act, at = typeof c.d?.at === "number" ? c.d.at : 44; return [{ key: "tir", titre: c.t.volume.strike, liste: ([0, 1, 2] as const).map((k) => ({ key: String(k), label: a.shots[k]![0], petit: a.shots[k]![1], long: `${a.shots[k]!.join(", ")}, ${a.hits(tombent(w, at, k))}`, on: tir(c) === k, feu: k === 2, choix: { at, tir: k } })) }]; },
});

/** Match 3 contre 3 : passer ou tirer, se montrer, défendre. */
export const trois = mode({
  geste: (c) => ((c.v.world as TroisView).role === "appui" ? "tendre" : "lancer"), cle: (c) => { const w = c.v.world as TroisView; return w.role === "porteur" && w.ready ? "tir" : w.role ?? "appui"; },
  options: (c) => {
    const w = c.v.world as TroisView, a = c.t.act, sous = c.lecon(w.topics[w.step]!), eux = c.v.seats.filter((s) => s.team === w.side).map((s) => s.i);
    if (w.role === "porteur") return [...eux.filter((i) => i !== c.v.me).map((i) => ({ nom: c.nom(i), titre: a.pass(c.nom(i)), sous, note: w.chain.includes(i) ? `${c.nom(i)} ${a.touched}.` : a.passHint, on: est(c, "pass", i), choix: { pass: i } })), { nom: a.shoot, titre: a.shoot, sous, note: a.shootHint, on: !!c.d?.shoot, choix: { shoot: true }, off: !w.ready }];
    if (w.role === "appui") return [{ nom: a.call, titre: a.call, sous, note: a.callHint, on: est(c, "act", "appel"), choix: { act: "appel" } }, { nom: a.run, titre: a.run, sous, note: a.runHint, on: est(c, "act", "course"), choix: { act: "course" } }];
    return [...eux.map((i) => ({ nom: c.nom(i), titre: a.mark(c.nom(i)), sous, note: a.markHint, on: est(c, "mark", i), choix: { mark: i } })), { nom: a.guard, titre: a.guard, sous, note: a.guardHint, on: !!c.d?.guard, choix: { guard: true } }];
  },
});

/** Duel 2 contre 2 : frapper leur totem, ou soutenir ; puis choisir qui rejoint l'équipe. */
export const deux = mode({
  geste: "lancer", cle: (c) => ((c.v.world as DeuxView).offers.length ? "recrue" : ""),
  options: (c) => {
    const w = c.v.world as DeuxView, a = c.t.act;
    if (w.phase === "recrue") return w.offers.map((i) => ({ nom: c.nom(i), titre: a.recruit(c.nom(i)), sous: w.players[i]!.points < 0 ? undefined : a.points(w.players[i]!.points), note: a.recruitHint, on: est(c, "recrue", i), choix: { recrue: i } }));
    return [{ nom: a.attack, titre: a.attack, sous: c.lecon(w), note: a.attackHint, on: est(c, "act", "attaque"), choix: { act: "attaque" } }, { nom: a.support, titre: a.support, sous: c.lecon(w), note: a.supportHint, on: est(c, "act", "soutien"), choix: { act: "soutien" } }];
  },
});

const mise = (c: Ecrit) => (typeof c.d?.mise === "number" ? c.d.mise : 1), face = (c: Ecrit) => { const w = c.v.world as EgosView; return w.trap ? `${c.t.act.facing}${c.t.colon}${c.lecon(w.trap)}` : undefined; };
/** Duel des Égos : la tablette que je lui envoie, et ce que je mise dessus. */
export const egos = mode({
  geste: "maintenir", cle: (c) => (c.v.world as EgosView).phase, rappel: face,
  options: (c) => {
    const w = c.v.world as EgosView, a = c.t.act; if (w.phase === "dernier") return [];
    if (w.phase === "forte") return w.offer.map((x, i) => ({ nom: c.sujet(x.subject), titre: c.sujet(x.subject), sous: c.lecon(x), note: a.strongHint, on: est(c, "forte", i), choix: { forte: i } }));
    return w.hand.map((x, i) => ({ nom: c.sujet(x.subject), titre: c.sujet(x.subject), sous: c.lecon(x), note: [x.pierced ? a.pierced : x.forte ? a.forte : "", a.uses(x.uses), mise(c) === 3 ? a.stakes[2]![1].toLowerCase() : ""].filter(Boolean).join(", "), on: est(c, "impose", i), choix: { impose: i, mise: mise(c) }, off: x.uses <= 0 }));
  },
  seul: (c) => ((c.v.world as EgosView).phase === "dernier" ? { titre: c.t.act.last, note: c.t.act.lastHint } : null),
  rangs: (c) => { const w = c.v.world as EgosView, a = c.t.act; return w.phase !== "echange" ? [] : [{ key: "mise", titre: `${a.stake}, ${a.nerve(w.nerve).toLowerCase()}`, liste: [1, 2, 3].map((n) => ({ key: String(n), label: a.stakes[n - 1]![0], long: `${a.stake}${c.t.colon}${a.stakes[n - 1]!.join(", ")}`, on: mise(c) === n, feu: n === 3, off: n > 1 && n - 1 > w.nerve, choix: { impose: typeof c.d?.impose === "number" ? c.d.impose : 0, mise: n } })) }]; },
});

/** Classement des Égos : la marche où sauter, ou la mienne à tenir. */
export const classement = mode({
  geste: "tendre",
  options: (c) => {
    const w = c.v.world as ClassementView, a = c.t.act, at = w.mine; if (at === null) return [];
    return [...w.reach.map((k) => { const i = w.order[at - k]!; return { nom: c.nom(i), titre: a.challenge(c.nom(i), at - k + 1), sous: c.lecon(w.places[at - k]!), note: a.challengeHint[k - 1], on: est(c, "defi", k), choix: { defi: k } }; }), { nom: a.hold, titre: a.hold, sous: c.lecon(w.places[at]!), note: joint(a.holdHint, c.v.me !== null && !!w.press[c.v.me] && `${a.press(w.press[c.v.me]!)}.`), on: !!c.d?.garde, choix: { garde: true } }];
  },
});
