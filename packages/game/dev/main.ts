import { describe, mountGame, type GameHandle, type RoundMark, type SceneKind, type VisualState } from "../src";

const TITLES: Record<SceneKind, string> = { portes: "Les cinq portes", loupe: "Chasse à l'erreur", paires: "Les paires de solutions", forge: "La forge à formules", marche: "Marchand à Mokolo", pirogue: "La pirogue du Wouri", mont: "L'ascension des grands nombres", tambours: "Le partage du village", cartes: "Mémo", danse: "Les pas de la danse", griot: "Le calcul du griot", atelier: "L'atelier du géomètre", quete: "Le trésor du fromager", boss: "Le Gardien du discriminant" };
const ROUNDS: Record<SceneKind, number> = { portes: 5, loupe: 4, paires: 3, forge: 3, marche: 5, pirogue: 5, mont: 5, tambours: 5, cartes: 5, danse: 5, griot: 5, atelier: 5, quete: 5, boss: 5 };
const DAMAGE = [15, 20, 20, 25, 25];
const stage = document.getElementById("stage")!;
const sr = document.getElementById("sr")!;
const select = document.getElementById("scene") as HTMLSelectElement;
let handle: GameHandle | null = null;
let s: VisualState;

function fresh(scene: SceneKind): VisualState {
  return { scene, title: TITLES[scene], roundIndex: 0, totalRounds: ROUNDS[scene], lives: 3, maxLives: 3, marks: [], status: "IN_PROGRESS", boss: scene === "boss" ? { name: "Le Gardien du discriminant", hp: 100, maxHp: 100, phase: "Bouclier" } : null };
}
async function reset() {
  handle?.destroy();
  s = fresh(select.value as SceneKind);
  handle = await mountGame(stage, s, { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });
  sr.textContent = describe(s);
}
function play(mark: RoundMark) {
  if (s.status !== "IN_PROGRESS") return;
  const lifeLost = mark === "ko";
  const score = mark === "ok" ? 1 : mark === "partial" ? 0.5 : 0;
  const damage = s.boss && !lifeLost ? Math.round(DAMAGE[s.marks.length % DAMAGE.length]! * score) : 0;
  const marks = [...s.marks, mark];
  const lives = s.lives - (lifeLost ? 1 : 0);
  const hp = s.boss ? Math.max(0, s.boss.hp - damage) : 0;
  let status: VisualState["status"] = "IN_PROGRESS";
  if (s.boss) status = hp === 0 ? "WON" : lives === 0 || marks.length >= 8 ? "LOST" : "IN_PROGRESS";
  else if (lives === 0) status = "LOST";
  else if (marks.length >= s.totalRounds) status = marks.filter((m) => m !== "ko").length / marks.length >= 0.6 ? "WON" : "LOST";
  s = { ...s, marks, lives, roundIndex: marks.length, status, boss: s.boss ? { ...s.boss, hp, phase: hp > 60 ? "Bouclier" : hp > 25 ? "Colère" : "Dernier souffle" } : null };
  handle?.update(s, { kind: "round", mark, damage, lifeLost });
  sr.textContent = describe(s);
}
document.querySelectorAll<HTMLButtonElement>("button[data-e]").forEach((b) => b.addEventListener("click", () => play(b.dataset.e as RoundMark)));
document.getElementById("reset")!.addEventListener("click", reset);
select.addEventListener("change", reset);
void reset();
