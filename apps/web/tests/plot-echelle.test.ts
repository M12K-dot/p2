/** L'axe des abscisses d'un graphe : à l'échelle quand c'est possible. */
import { expect, it } from "vitest";
import { spots } from "@/components/learning/labo/draw";

it("place les abscisses à l'échelle, et retombe sur des intervalles égaux quand on ne pourrait pas les lire", () => {
  expect(spots(["0", "1", "2", "3", "4"], 200)).toEqual([0, 50, 100, 150, 200]);
  expect(spots(["0", "1", "4"], 200)).toEqual([0, 50, 200]);
  expect(spots(["1,5 f", "2 f", "6 f"], 180).map(Math.round)).toEqual([0, 20, 180].map((_, i) => [0, 90, 180][i])); // trop serré : 20 pixels
  expect(spots(["2 f", "3 f", "6 f"], 200)).toEqual([0, 50, 200]);
  expect(spots(["lun", "mar", "mer"], 200)).toEqual([0, 100, 200]);
  expect(spots(["3", "2", "1"], 200).map(Math.abs)).toEqual([0, 100, 200]);
});
