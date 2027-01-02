/** Plusieurs lectures d'une même page : la plus vraisemblable l'emporte, ligne par ligne, et rien n'est inventé. */
import { describe, expect, it } from "vitest";
import { type Ligne, type Source, type Suites, choisir, lecteur, lirePage, signes, vraisemblance } from "../src/epreuve/page";
import modele from "../src/epreuve/page/signes.json";
import suites from "../src/epreuve/page/suites.json";

const score = vraisemblance(suites as unknown as Suites);
const ligne = (texte: string, rang = 0, doute = false, k = 1): Ligne => ({ texte, doute, sur: 1, zone: { x0: 0, y0: 100 * rang * k, x1: 900 * k, y1: (100 * rang + 40) * k } });

describe("choix de la lecture la plus vraisemblable", () => {
  it("une phrase juste est plus vraisemblable que la même abîmée", () => {
    for (const [a, b] of [["Montrer que la suite est croissante.", "Montrcr quc la suitc cst croissantc."], ["On donne g = 9,8 m.s^(-2)", "On donne g = 9,8 rn.s^(-2)"], ["Déterminer le sens de variation de f.", "Déterminer 1e sens dc variation dc f."]] as const) expect(score(a), a).toBeGreaterThan(score(b));
  });
  it("chaque ligne prend la meilleure lecture, à sa place d'origine", () => {
    const base = [ligne("Calcu1er la dérivéc dc f sur ]0; +∞[", 0, true), ligne("Montrer que la suite est croissante.", 1)], autre = [ligne("Calculer la dérivée de f sur ]0; +∞[", 0, false, 1.2), ligne("Montrcr quc la suitc est croissante.", 1, true, 1.2)];
    const r = choisir([{ k: 1, lignes: base }, { k: 1.2, lignes: autre }], score);
    expect(r.map((l) => l.texte)).toEqual([autre[0]!.texte, base[1]!.texte]); expect(r.map((l) => l.doute)).toEqual([false, false]); expect(r[0]!.zone).toEqual(base[0]!.zone);
  });
  it("une ligne gardée a toujours été lue ; sans autre lecture, rien ne change", () => {
    const base = [ligne("Soit f la fonction définie sur ℝ", 0), ligne("x = 2", 1)];
    expect(choisir([{ k: 1, lignes: base }], score)).toEqual(base);
    expect(choisir([{ k: 1, lignes: base }, { k: 1, lignes: [ligne("Tout autre chose, sans rapport avec la ligne", 0)] }], score)).toEqual(base);
    expect(choisir([], score)).toEqual([]);
  });
  it("la table ne garde aucune suite longue vue une seule fois : on ne peut pas y retrouver un sujet", () => {
    const { n, vues } = suites as unknown as Suites; expect(n).toBe(4);
    expect(Object.entries(vues).filter(([s, v]) => s.length > 8 || ([...s].length > 2 && v < 2))).toEqual([]);
  });
});

describe("lecture d'une page entière", () => {
  const blanche = (cote: number) => ({ w: Math.round(cote * 0.7), h: Math.round(cote), d: new Uint8Array(Math.round(cote * 0.7) * Math.round(cote)).fill(255) });
  const essai = async (pas: number, casse = false) => { let t = 0, n = 0; const s: Source = { native: 600, dessin: async (c) => blanche(c / 8), mots: async () => { n++; t += pas; if (casse && n > 1) throw new Error("mémoire"); return []; } }; const r = await lirePage(s, lecteur(signes(modele as never)), score, () => t); return { n, r }; };
  it("quatre lectures sur un appareil rapide, une seule quand la première est déjà très longue", async () => { expect((await essai(1000)).n).toBe(4); expect((await essai(40_000)).n).toBe(1); });
  it("une relecture qui échoue n'empêche pas de rendre la première", async () => { const { n, r } = await essai(1000, true); expect(n).toBe(2); expect(r.lignes).toEqual([]); });
});
