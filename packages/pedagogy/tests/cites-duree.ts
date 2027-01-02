/** Combien de manches dure une partie des Cités Libres, avec un élève juste trois fois sur quatre : npx tsx tests/cites-duree.ts */
import { CITES_LIBRES } from "../src/univers/cites-libres";
import { game } from "./cites-equilibre";
for (const [k, e] of Object.entries(CITES_LIBRES)) for (const variant of e.variants) for (const short of [true, false]) {
  const t = Array.from({ length: 120 }, (_, i) => game(e, { seed: i + 1, pupils: [0.9], variant, short }).turns).sort((a, b) => a - b); console.log(k.padEnd(28), variant.padEnd(12), short ? "courte  " : "complète", "moins de 3 :", String(t.filter((x) => x < 3).length).padStart(3), "| min", t[0], "| milieu", t[60], "| max", t[119]);
}
