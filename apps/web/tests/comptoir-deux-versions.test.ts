/** Le Grand Comptoir, une partie à deux, l'un en 3D, l'autre en Classique : mêmes manches, mêmes faits, même bilan, et un changement de version en pleine partie. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MODES_3D } from "@p2/game/src/comptoir-3d/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", async () => (await import("./deux-versions")).actions());
vi.mock("@/components/univers/grand-comptoir/stage", async () => (await import("./deux-versions")).toileClassique("Scene"));
vi.mock("@p2/game/src/comptoir-3d", async () => ({ monteComptoir3D: (await import("./deux-versions")).toile3D, prechargeComptoir: async () => {} }));

const only = process.env.MODES?.split(","), modes = MODES_3D.filter((m) => !only || only.includes(m));
const D = await import("./deux-versions"), { createElement: h } = await import("react"), { Play } = await import("@/components/univers/grand-comptoir/play"), { AmbianceProvider } = await import("@/components/univers/grand-comptoir/ambiance");
const ecran = (v: Parameters<Parameters<typeof D.ouvre>[2]>[0]) => h(AmbianceProvider, { children: h(Play, { initial: v, retour: "/univers/grand-comptoir" }) });
let id: Record<string, string> = {};
beforeAll(async () => { id = await D.prepare("grand-comptoir", ["awa", "ben"]); }, 300_000); afterAll(() => D.db?.$disconnect());
D.essais({ univers: "grand-comptoir", modes, ecran, eleves: () => [id.awa!, id.ben!], describe, it, expect });
