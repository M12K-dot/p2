/** Où l'élève revient après une partie : jamais ailleurs que dans son espace de jeux. */
import { describe, expect, it } from "vitest";
import { homeOf } from "@/lib/arena-view";
import { placePath, readPlace, revisionPlace, sessionPath, typeOfScene } from "@/lib/game-places";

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
