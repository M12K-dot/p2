/** Le Royaume des Règles, une partie à deux, l'une en 3D, l'autre en Classique : mêmes manches, mêmes faits, même bilan, et un changement de version en pleine partie. */
import type { ReactNode } from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MODES_3D } from "@p2/game/src/royaume-3d/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", async () => (await import("./deux-versions")).actions());
vi.mock("@/components/univers/royaume-des-regles/stage", async () => {
  // le décor Classique reçoit les manches une par une ; l'essai compare leurs faits mis bout à bout
  const { createElement, useImperativeHandle, useRef } = await import("react"), T = (await (await import("./deux-versions")).toileClassique()).Stage! as unknown as (p: object) => ReactNode;
  return { Stage: ({ ref, ...p }: { ref: never }) => { const t = useRef<{ play(e: unknown[], n: unknown): Promise<void> }>(null); useImperativeHandle(ref, () => ({ play: (l: unknown[][], n: unknown) => t.current!.play(l.flat(), n) }), []); return createElement(T, { ...p, ref: t } as object); } };
});
vi.mock("@p2/game/src/royaume-3d", async () => ({ monteRoyaume: (await import("./deux-versions")).toile3D, prechargeRoyaume: async () => {} }));

const only = process.env.MODES?.split(","), modes = MODES_3D.filter((m) => !only || only.includes(m));
const D = await import("./deux-versions"), { createElement: h } = await import("react"), { Play } = await import("@/components/univers/royaume-des-regles/play"), { AmbianceProvider } = await import("@/components/univers/royaume-des-regles/ambiance");
const ecran = (v: Parameters<Parameters<typeof D.ouvre>[2]>[0]) => h(AmbianceProvider, { children: h(Play, { initial: v, back: "/univers/royaume-des-regles" }) });
// en 3D, les planches de ce royaume sont des boutons à deux états
D.S.planche = (n) => n.getAttribute("aria-pressed") === "false" && !n.hasAttribute("data-version");
let id: Record<string, string> = {};
beforeAll(async () => { id = await D.prepare("royaume-des-regles", ["awa", "ben"]); }, 300_000); afterAll(() => D.db?.$disconnect());
D.essais({ univers: "royaume-des-regles", modes, ecran, eleves: () => [id.awa!, id.ben!], alterne: (m) => ["le-jeu-sans-hasard", "le-contrat", "le-defi-du-maitre-du-jeu", "le-pari-intellectuel", "le-marche-des-regles", "le-grand-tournoi-des-jeux"].includes(m), describe, it, expect });
