/**
 * La Classe Furtive, une partie à deux, l'une en 3D, l'autre en Classique : mêmes manches, mêmes faits, même bilan, et un changement de
 * version en pleine partie. Pour un autre univers : copier ce fichier, changer les quatre imports et l'écran (`docs/05-univers-en-volume.md`).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MODES_3D } from "@p2/game/src/furtive-3d/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", async () => (await import("./deux-versions")).actions());
vi.mock("@/components/univers/furtif/stage", async () => (await import("./deux-versions")).toileClassique());
vi.mock("@p2/game/src/furtive-3d", async () => ({ monteFurtif: (await import("./deux-versions")).toile3D, prechargeFurtif: async () => {} }));

const D = await import("./deux-versions"), { createElement: h } = await import("react"), { Play } = await import("@/components/univers/furtif/play"), { AmbianceProvider } = await import("@/components/univers/furtif/ambiance");
const ecran = (v: Parameters<Parameters<typeof D.ouvre>[2]>[0]) => h(AmbianceProvider, { children: h(Play, { initial: v, back: "/univers/classe-furtive" }) });
let id: Record<string, string> = {};
beforeAll(async () => { id = await D.prepare("classe-furtive", ["awa", "ben"]); }, 300_000); afterAll(() => D.db?.$disconnect());
D.essais({ univers: "classe-furtive", modes: MODES_3D, ecran, eleves: () => [id.awa!, id.ben!], describe, it, expect });
