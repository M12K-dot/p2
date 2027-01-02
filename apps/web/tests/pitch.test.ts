import { describe, expect, it } from "vitest";
import { plainPitch } from "@/lib/pitch";

describe("phrase d'accueil d'un jeu", () => {
  it("laisse tomber l'ancien décor et garde ce que l'élève travaille", () => {
    expect(plainPitch("Chaque bonne réponse fait avancer la pirogue. Tu travailles : placer un complexe.")).toBe("Tu travailles : placer un complexe.");
    expect(plainPitch("Each right answer opens the next door. You practise: sequences.")).toBe("You practise: sequences.");
  });
  it("ne touche pas aux phrases qui disent quoi faire, ni à une phrase seule", () => {
    const useful = "Relie les cartes qui vont ensemble. Tu travailles : module.";
    expect(plainPitch(useful)).toBe(useful);
    expect(plainPitch("Fais le bon choix à chaque étal.")).toBe("Fais le bon choix à chaque étal.");
    expect(plainPitch("")).toBe("");
  });
});
