import { describe, expect, it } from "vitest";
import { bureauEn, bureauFr } from "@/i18n/bureau-des-ombres";
import { nameOf, narrate, type B } from "@/components/univers/bureau-des-ombres/recit";
import type { MatchView } from "@/server/univers/service";

/** Le joueur porte un nom de détective inventé : il doit toujours pouvoir se reconnaître dans ce qu'on raconte. */
const view = (me: number | null) => ({ mode: "le-criminel-cache", me, world: {}, seats: ["Azumira", "Kirana", "Vorhan"].map((short, i) => ({ i, short, me: i === me })) }) as unknown as MatchView;
const events = [{ k: "voix", s: 1, o: 0, x: "contredit", t: 0 }, { k: "voix", s: 2, o: 0, x: "autres", t: 2, n: 3 }, { k: "voix", s: 0, o: 1 }, { k: "demasque", s: 0 }] as never;
describe("le récit du Bureau des Ombres", () => {
  it("suit le nom du joueur de « toi », et de lui seul", () => {
    expect(nameOf(view(0), 0, bureauFr)).toBe("Azumira (toi)"); expect(nameOf(view(0), 1, bureauFr)).toBe("Kirana"); expect(nameOf(view(null), 0, bureauFr)).toBe("Azumira");
    expect(narrate(view(0), events, bureauFr)).toEqual(["Kirana vise Azumira (toi) : leurs fiches sur la tête se contredisent", "Vorhan vise Azumira (toi) : 3 personnes contredisent sa fiche sur le col", "Azumira (toi) vise Kirana", "Azumira (toi) est démasqué"]);
  });
  it("chaque raison de vote et chaque fin a ses mots dans les deux langues", () => {
    for (const b of [bureauFr, bureauEn] as B[]) { for (const x of ["verifiee", "contredit", "autres", "muet"]) expect(b.why[x]!(b.traitsSay[4]!, 2)).toMatch(/\w{4}/); for (const x of ["win", "lose", "criminel-libre", "criminel-pris", "cachette-perdue", "cachette-trouvee"]) expect(b.end.hid[x]).toBeTruthy(); }
  });
});
