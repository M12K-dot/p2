/**
 * L'écran en volume du Royaume des Règles, sans navigateur : des parties entières, et à chaque manche les points, les mots,
 * le carnet et ce que le geste fait, dans les deux langues, sans trou. L'ordre des points est celui des scènes.
 */
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Rng, botSkill, engineOf, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { FAITS } from "@p2/game/banc3d/faits";
import { MODES_3D } from "@p2/game/src/royaume-3d/types";
import { LocaleProvider } from "@/i18n/client";
import { royaumeEn, royaumeFr } from "@/i18n/royaume";
import { universEn, universFr } from "@/i18n/univers";
import { Carnet } from "@/components/univers/royaume-des-regles/carnet";
import { LOI_VIDE, complete, fresh, loiAvec, merge, type Draft } from "@/components/univers/royaume-des-regles/choix";
import { MODES, type Ecrit } from "@/components/univers/royaume-des-regles/volume/modes";
import type { MatchView } from "@/server/univers/service";

const subjects = { MATH: "Mathématiques", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire" }, topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Leçon ${k}`, shapes: ["calculer"] })));
const HOLE = /undefined|NaN|\[object|null/;
it("la page et le catalogue des scènes ont les mêmes modes", () => { expect(Object.keys(MODES).sort()).toEqual([...MODES_3D].sort()); });
it("les deux langues ont les mêmes clés", () => { const cles = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? cles(v).map((x) => `${k}.${x}`) : [k])); expect(cles(royaumeEn.volume)).toEqual(cles(royaumeFr.volume)); });
describe.each([...MODES_3D])("%s", (mode) => {
  const e = engineOf("royaume-des-regles", mode)!, m = MODES[mode]!;
  it("des parties entières : chaque point est un choix valable, chaque phrase est complète", () => {
    for (const [run, variant] of [...e.variants, ...e.variants].entries()) for (const [lang, r] of [["fr", royaumeFr], ["en", royaumeEn]] as const) {
      const g = new Rng(run + 3), f = (lang === "fr" ? universFr : universEn).f, n = Math.max(["le-jeu-des-alliances", "le-grand-tournoi-des-jeux"].includes(mode) ? 4 : ["le-defi-du-maitre-du-jeu", "la-realite-inversee"].includes(mode) ? 2 : 1, [1, 4, 12, 24][run % 4]!), skills = Array.from({ length: n }, () => botSkill(g)); let s = e.setup({ seed: run + 5, seats: skills.map((skill, i) => ({ bot: i > 0, skill, team: mode === "la-realite-inversee" ? i % 2 : 0 })), topics, rules: e.rules.parse({}), difficulty: 2, variant, short: run % 2 === 0, week: run, facts: FAITS }), fini = false;
      const vue = (): MatchView => ({ mode, me: 0, universe: "royaume-des-regles", status: "PLAYING", step: "choose", variant, teams: false, subjects, world: JSON.parse(JSON.stringify(e.view(s, 0))), signals: [], picks: [], seats: skills.map((_, i) => { const f = fighterOf(run * 31 + i * 977); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === 0, team: 0, ready: false }; }) }) as unknown as MatchView;
      for (let k = 0; k < (mode === "le-grand-tournoi-des-jeux" ? 60 : 30) && !fini; k++) {
        const v = vue(), ecrit = (d: Draft): Ecrit => ({ v, head: v, d, r, f, sujet: (c) => subjects[c as "MATH"], lecon: (x) => [subjects[x.subject as "MATH"], x.topic].join(", "), nom: (i) => (i === 0 ? r.play.you : v.seats[i]!.short), souris: k % 2 === 0 });
        const texte = (d: Draft) => { const c = ecrit(d), x = m.choisi(c), mots = [m.bouton(c), m.invite?.(c), x?.titre, x?.sous, x?.note, ...m.points(c).flatMap((p) => [p.nom, p.long]), ...(["rate", "tenu", "lanternes", "brume", "trouve", "sien", "double", "vrai", "salle", "mur", "clos", "sortie", "passe", "renvoie", "enonce", "ecartee", "trouvee", "bonne", "crans", "cran", "sol", "prise", "annonce", "monte", "cloche", "deplus", "manquee", "propose", "raye", "signe", "poids", "cases", "panache", "vendue", "gain", "gainLui", "redevance", "fabrique", "prefere", "aide", "lueur", "trouves", "manques", "revele", "bonAvis", "mauvaisAvis", "loi", "figee", "parie", "pile", "presque", "collee", "perdue", "ailleurs", "entier", "quitte", "couronnes", "sacre"] as const).map((sorte) => m.dire?.({ sorte, n: 2, qui: n - 1 }, c) ?? "")].filter((y) => y !== undefined).join("|"); expect(mots, `${lang} ${mode}`).not.toMatch(HOLE); const ecran = renderToStaticMarkup(createElement("div", null, m.affiche?.(c), m.tete?.(c, 1), m.planche?.(c, () => {}))); expect(ecran.replace(/<svg[\s\S]*?<\/svg>/g, ""), `${lang} ${mode}`).not.toMatch(HOLE); };
        const d0 = fresh(v); texte(d0); if (mode === "la-regle-cachee") for (const d of [LOI_VIDE, loiAvec(loiAvec(null, "c", 1), "n", 2)]) texte(d);
        for (const p of m.points(ecrit(d0))) { if (!p.ouvert) continue; expect(p.choix).toBeTruthy(); const d = merge(v, d0, p.choix); texte(d); if (complete(v, d) && e.active(s, 0)) expect(() => e.check(s, 0, d)).not.toThrow(); }
        const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: lang, children: [createElement(Carnet, { key: "a", v, d: null, set: () => {}, can: false }), createElement("div", { key: "b" }, m.carnet?.(ecrit(null)) as ReactElement)] })); expect(html.replace(/<svg[\s\S]*?<\/svg>/g, "")).not.toMatch(HOLE);
        const coups = skills.flatMap((skill, seat) => (e.active(s, seat) ? [{ seat, choice: e.bot(s, seat, g), score: g.next() < 0.7 ? 1 : 0, strength: 1 }] : [])), out = e.resolve(s, coups, g); s = out.state; fini = !!out.outcome;
      }
    }
  });
  it("le geste : une pièce sur une case la pose, et rien d'autre", () => {
    if (mode !== "le-jeu-inconnu") return; const c = {} as Ecrit; expect(m.glisse!(5, 17, c)).toEqual({ p: 1, at: 5 }); expect(m.glisse!(0, 16, c)).toEqual({ p: 0, at: 0 }); for (const [at, de] of [[16, 17], [5, null], [5, 19], [20, 16], [5, 3]] as const) expect(m.glisse!(at, de, c)).toBeNull();
  });
});
