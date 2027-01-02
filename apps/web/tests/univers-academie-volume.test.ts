/** L'Académie des Sceaux en volume : l'écran d'un mode suit sa scène et le vrai moteur, du premier tour au dernier, dans les deux langues. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MODES_3D } from "@p2/game/src/academie-3d/types";
import { ENGINES, Rng, fighterOf, type Topic } from "@p2/pedagogy";
import { complete } from "@/components/univers/academie-des-sceaux/choices";
import { EcranAcademie } from "@/components/univers/academie-des-sceaux/volume/ecran";
import { MODES, type Ecrit } from "@/components/univers/academie-des-sceaux/volume/modes";
import { LocaleProvider } from "@/i18n/client";
import { academieEn, academieFr } from "@/i18n/univers-academie";
import { MOTS } from "@/i18n/univers-academie-volume";
import type { MatchView } from "@/server/univers/service";

const topics = ["MATHS", "FR", "ANG", "SCI", "HIST"].flatMap((subject, i) => [0, 1].map((k) => ({ id: `${subject}${k}`, subject, label: `Leçon ${i}${k}`, shapes: ["calculer"] }))) as unknown as Topic[], rien = () => {};
it("la page et le catalogue des scènes connaissent les mêmes modes", () => { expect(Object.keys(MODES).sort()).toEqual([...MODES_3D].sort()); });
describe.each(Object.keys(MODES))("%s en volume", (mode) => {
  const e = ENGINES[`academie-des-sceaux/${mode}`]!, M = MODES[mode as "exorcisme"]!;
  it.each([["fr", academieFr], ["en", academieEn]] as const)("chaque tour s'écrit, et chaque point se joue vraiment (%s)", (lang, t) => {
    for (const [graine, joueurs, me] of [[1, 1, 0], [2, 3, 0], [3, 8, 2], [4, 4, null]] as const) {
      const n = Math.max(joueurs, e.seats.fill ?? 1), r = new Rng(graine), seats = Array.from({ length: n }, (_, i) => ({ team: e.teams === 2 ? i % 2 : 0, bot: true, skill: 0.7 })), moi = me ?? 0; let s = e.setup({ seed: graine, seats, topics, rules: e.rules.parse({}), variant: e.variants[graine % e.variants.length]!, short: false, difficulty: 1, week: 1 } as never), fin = false;
      for (let k = 0; k < 14 && !fin; k++) {
        const v = { id: "x", mode, modeName: "Exorcisme", status: "PLAYING", step: "choose", access: n > 1 ? "CODE" : "SOLO", me, teams: 0, round: k + 1, rounds: 14, turn: k + 1, until: null, now: 0, relayed: false, signals: [], picks: n > 1 ? [{ seat: 1, choice: e.bot(s, 1, r) }] : [], subjects: { MATHS: "Mathématiques" }, seats: seats.map((_, i) => { const f = fighterOf(i + graine * 9); return { i, short: `Nom${i}`, name: `Nom${i}`, look: f.look, me: i === me, team: e.teams === 2 ? i % 2 : 0, ready: false }; }), world: JSON.parse(JSON.stringify(e.view(s, me))) } as unknown as MatchView;
        const c = (d: Ecrit["d"]): Ecrit => ({ v, head: v, d, t, sujet: (x) => x, lecon: (x) => `${x.subject}, ${x.topic}`, nom: (i) => `Nom${i}`, souris: false, m: MOTS[lang] }), points = M.points(c(null));
        for (const q of points) { expect(q.long).not.toMatch(/undefined|NaN|\bnull\b/); if (!q.ouvert) continue; if (me !== null) { const l = complete(v, q.choix) ? [q.choix] : (M.rang?.(c(q.choix)) ?? []).filter((o) => !o.off).map((o) => o.choix); /* il manque un petit choix : la rangée le propose */ expect(l.length).toBeGreaterThan(0); for (const x of l) { expect(complete(v, x)).toBe(true); expect(e.check(s, moi, x)).toMatchObject(x as object); } } expect(M.choisi(c(q.choix))!.titre.length).toBeGreaterThan(3); expect(M.bouton(c(q.choix)).length).toBeGreaterThan(2); }
        const premier = points.find((q) => q.ouvert)?.choix ?? M.ordres?.(c(null))[0]?.choix; if (!premier) { expect(me).toBeNull(); break; }
        // chaque petit choix de la rangée garde la visée, se comprend, et le serveur l'accepte
        if (me !== null) for (const o of M.rang?.(c(premier)) ?? []) { expect([o.label, o.note, o.icone].join()).not.toMatch(/undefined|NaN/); if (!o.off) { expect(complete(v, o.choix)).toBe(true); expect(e.check(s, moi, o.choix)).toMatchObject(Object.fromEntries(Object.entries(o.choix as object).filter(([k]) => k === "act" || k === "law" || k === "tech"))); expect(M.rang!(c(o.choix)).filter((x) => x.on)).toHaveLength(1); } }
        for (const d of [null, premier]) { const h = renderToStaticMarkup(createElement(LocaleProvider, { locale: lang, children: createElement(EcranAcademie, { v, head: v, model: {} as never, hold: false, busy: false, pending: false, counting: false, asking: false, done: false, draft: d, image: "auto", report: [], complet: !!d, set: rien, joue: rien, onCounted: rien, onLeave: rien, onRepli: rien, onEnd: rien, sheet: null, sheetRef: null, alert: null, signals: null, finish: null }) })); expect(h).not.toMatch(/undefined|NaN|>null</); expect(h.split("data-point=").length - 1).toBe(points.length); }
        const moves = seats.flatMap((_, i) => (e.active(s, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: r.next() < 0.7 ? 1 : 0, strength: 1, hints: 0 }] : [])), o = e.resolve(s, moves as never, r); s = o.state; fin = !!o.outcome;
      }
    }
  });
});
