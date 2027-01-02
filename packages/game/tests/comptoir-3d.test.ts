import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODES_3D, PIECES } from "../src/comptoir-3d/types";
import { Commis } from "../src/comptoir-3d/commis";
import { CATALOGUE } from "../src/comptoir-3d";
import { lire } from "../src/trois-d/lire";

const GESTES = ["comptoir", "jauge", "leve", "compte", "force", "rate", "salue", "jongle", "fier", "serre", "preside", "crie", "adjuge", "applaudit", "surpris", "triste",
  "soupese", "arme", "jette", "proue", "guette", "adieu", "tantpis", "etale", "porte", "harangue", "evente", "portetete", "equilibre", "ploie", "elance", "vole", "recoit", "tendsac", "soulage", "assisborne", "essuie", "scie", "martele", "tape", "mesure", "epaule", "gratte", "manivelle", "tablette", "hisse", "respire", "accoude", "tamponne", "enlace", "hausse", "feuillette", "attable", "cogite", "cueille", "craque", "tendfeu", "brandit", "baille", "scrute", "chuchote", "pagaie", "croque", "tournoie", "flotte", "conquiert", "boude", "hale", "protege", "jongle", "balaie", "paraphe", "relit", "longuevue", "affale", "etaye", "ecope", "arcboute", "flaque", "baquet", "trie", "cherche", "chevauche", "souffle", "cogite_", "martele_", "cerfvolant", "arrose"];
const web = new URL("../../../apps/web/", import.meta.url).pathname, ecran = `${web}src/components/univers/grand-comptoir/volume/`;
describe("Le Grand Comptoir en volume", () => {
  it("la page tient la même liste de modes que les scènes", () => { const s = readFileSync(`${ecran}modes.ts`, "utf8"), l = /MODES: [^=]*= \{([^}]*)\}/.exec(s)![1]!; expect([...l.matchAll(/"?([a-z][a-z-]+)"?(?=:)/g)].map((m) => m[1]).sort()).toEqual([...MODES_3D].sort()); });
  it("les tas de pièces valent la même chose sur la page et dans la scène", () => { expect(JSON.parse(/PIECES = (\[[^\]]*\])/.exec(readFileSync(`${ecran}vente.tsx`, "utf8"))![1]!)).toEqual([...PIECES]); });
  it("les commis ont toutes leurs pièces, et leurs postures restent saines", async () => {
    const pieces = await lire(new Uint8Array(readFileSync(`${web}public/univers-3d/comptoir/${CATALOGUE.fichiers.gens}`)).buffer);
    for (let i = 0; i < 16; i++) {
      const p = new Commis(pieces, { hair: i % 8, hairColor: i % 6, skin: i % 4, eyes: i % 4, mark: i % 5, outfit: i % 5 } as never, {} as never, false, i); p.g.traverse((o) => { if ("geometry" in o) expect(o.geometry, `${i}`).toBeTruthy(); });
      for (const h of GESTES) { p.passe(h); for (let t = 0; t < 1.2; t += 1 / 30) p.avance(1 / 30, t); p.g.traverse((o) => { expect(Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.quaternion.w), h).toBe(true); }); }
    }
  });
});
