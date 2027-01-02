/** Où l'élève revient après une partie : jamais ailleurs que dans son espace de jeux. */
import { describe, expect, it } from "vitest";
import { byPart, byType, homeOf } from "@/lib/arena-view";
import { placePath, readPlace, revisionPlace, sessionPath, typeOfScene } from "@/lib/game-places";
import type { GameCard } from "@/server/games/catalog";

describe("lieux", () => {
  it("une leçon, un type de révision, le boss : retour à la hauteur du jeu", () => {
    expect(placePath("jeux-equations", { game: "jeux-quatrieme-equations-1" })).toBe("/eleve/chapitre/jeux-equations/jeux#jeux-quatrieme-equations-1");
    expect(placePath(revisionPlace("calcul", "PURE_MATH"), { game: "g-1" })).toBe("/eleve/jeux/calcul?matiere=PURE_MATH#g-1");
    expect(placePath(":boss", { game: "jeux-cm2-boss" })).toBe("/eleve/jeux#boss");
    expect(placePath(null, { game: "g-1" })).toBe("/eleve/jeux");
  });
  it("le message d'erreur suit, sans casser l'adresse", () => {
    const u = new URL(placePath("cartes:MATH", { game: "g", error: "Gagne d'abord & reviens #1" }), "http://x");
    expect([u.pathname, u.searchParams.get("matiere"), u.searchParams.get("erreur"), u.hash]).toEqual(["/eleve/jeux/cartes", "MATH", "Gagne d'abord & reviens #1", "#g"]);
  });
  it("tout lieu inconnu est refusé", () => {
    for (const x of ["https://ailleurs.example", "//ailleurs", "../admin", "cartes:math", "exercices:MATH", "", "a/b", ["jeux-a"], null, undefined]) expect(readPlace(x)).toBeNull();
    for (const x of ["jeux-a", ":boss", "cartes:PURE_MATH_MECH"]) expect(readPlace(x)).toBe(x);
  });
  it("la partie retient le lieu seulement s'il diffère du chapitre du jeu", () => {
    expect(sessionPath("id", "jeux-a", "jeux-a")).toBe("/eleve/partie/id");
    expect(sessionPath("id", "jeux-memo", "jeux-a")).toBe("/eleve/partie/id?de=jeux-a");
  });
});

describe("page d'un chapitre de sciences : fiche par fiche", () => {
  const card = (code: string, name: string, o: Partial<GameCard> = {}) => ({ code, name, scene: "forge", boss: false, home: null, stars: 0, maxStars: 3, inProgress: false, ...o }) as GameCard;
  const parts = [{ slug: "lecon-001", title: "Les forces" }, { slug: "lecon-012", title: "Le poids" }];
  const all = (o: Partial<GameCard> = {}) => [
    card("jeux-seconde-phy-c-001", "Les forces", { scene: "atelier", ...o }), card("jeux-seconde-phy-c-012", "Le poids", { scene: "atelier" }),
    card("jeux-seconde-phy-c-001-cas", "Les forces (en situation)", o), card("jeux-seconde-phy-c-012-cas", "Le poids (en situation)"),
    card("jeux-seconde-phy-c-quete-puits", "Le puits du village", { scene: "quete" }),
    card("jeux-seconde-phy-c-001-cas-2", "Les forces (en situation 2)", o), card("jeux-seconde-phy-c-001-controle", "Les forces (contrôle)", { scene: "loupe", ...o }), card("jeux-seconde-phy-c-012-controle", "Weight (test)", { scene: "loupe" }),
  ];
  const view = (games: GameCard[]) => byPart({ games, parts })!;
  it("chaque jeu va sous sa fiche, avec un nom court ; les quêtes restent à part", () => {
    const v = view(all({ stars: 1 }));
    expect(v.parts.map((p) => [p.title, p.stars, p.maxStars, ...p.games.map((x) => x.name)])).toEqual([["Les forces", 4, 12, "Les forces", "En situation", "En situation 2", "Contrôle"], ["Le poids", 0, 9, "Le poids", "En situation", "Test"]]);
    expect(v.rest.map((g) => g.name)).toEqual(["Le puits du village"]);
  });
  it("une seule fiche ouverte : la partie en cours, sinon la première qui n'est pas finie", () => {
    const open = (games: GameCard[]) => view(games).parts.map((p) => p.open);
    expect(open(all())).toEqual([true, false]);
    expect(open(all({ stars: 1 }))).toEqual([false, true]);
    expect(open(all().map((g) => ({ ...g, inProgress: g.code.endsWith("012-controle") })))).toEqual([false, true]);
    expect(open(all().map((g) => ({ ...g, stars: 3 as const })))).toEqual([true, false]);
  });
  it("un numéro qui finit comme un autre ne prend pas ses jeux", () => {
    const v = byPart({ parts: [{ slug: "lecon-b", title: "B" }, { slug: "lecon-a-b", title: "A" }], games: [card("jeux-x-phy-b", "B"), card("jeux-x-phy-a-b", "A"), card("jeux-x-phy-a-b-cas", "A (en situation)")] })!;
    expect(v.parts.map((p) => p.games.length)).toEqual([1, 2]);
  });
  it("les maths gardent leur page par type", () => {
    const games = [card("jeux-seconde-equations-1", "Balance"), card("jeux-seconde-equations-situ-1", "Au marché")];
    expect(byPart({ games, parts: [{ slug: "lecon-equations", title: "Équations" }] })).toBeNull(); expect(byType(games)).toHaveLength(1);
  });
});

describe("rattacher un jeu de révision", () => {
  const L = [{ slug: "large", skills: new Set(["a", "b", "c"]) }, { slug: "etroite", skills: new Set(["a", "b"]) }];
  it("à la leçon la plus étroite qui le couvre, sinon à aucune", () => {
    expect(homeOf(new Set(["a"]), L)).toBe("etroite");
    expect(homeOf(new Set(["a", "c"]), L)).toBe("large");
    expect(homeOf(new Set(["a", "z"]), L)).toBeNull();
    expect(homeOf(new Set(), L)).toBeNull();
  });
  it("un décor inconnu reste un exercice", () => { expect([typeOfScene("atelier"), typeOfScene("labo")]).toEqual(["manipuler", "exercices"]); });
});
