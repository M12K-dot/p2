import type { etincelleFr } from "../../../i18n/etincelle";

export const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** Les rares mots qu'une scène écrit : les gestes du laboratoire, le contenu du sac, les deux temps du duel. */
export const sceneWords = (e: typeof etincelleFr): Record<string, string> => ({ ...e.gestes, ...Object.fromEntries(["vivres", "cordes", "lampes", "remedes"].map((k, i) => [k, cap(e.sac[i]!)])), duel: cap(e.hud.duel), atelier: cap(e.hud.shop), you: e.play.you });
