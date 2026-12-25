/**
 * Ce que l'élève peut gagner en premier : les missions ouvertes et les badges déjà
 * entamés, du plus avancé au moins avancé. Rien n'est promis : seules des règles déjà
 * publiées sont lues. La série et le niveau ont leur propre place sur la page.
 */
type Mission = { code: string; title: string; rewardXp: number; progress: number; target: number; done: boolean; metric: string };
type Badge = { code: string; name: string; description: string; iconKey: string; isTrophy: boolean; criterion: string | null; progress: { done: number; target: number } | null };
export type Reach = { key: string; title: string; done: number; target: number; xp: number | null; go: "play" | "learn" | "diagnostic"; badge: Badge | null };

const goOf = (what: string | null): Reach["go"] => (what === "diagnostic_done" ? "diagnostic" : what === "lessons_completed" || what === "skills_mastered" ? "learn" : "play");

export function withinReach(missions: readonly Mission[], badges: readonly Badge[], count = 3): Reach[] {
  const open: Reach[] = [
    ...missions.filter((m) => !m.done).map((m): Reach => ({ key: m.code, title: m.title, done: Math.min(m.progress, m.target), target: m.target, xp: m.rewardXp, go: goOf(m.metric), badge: null })),
    ...badges.flatMap((b): Reach[] => (b.progress && b.criterion !== "streak" && b.criterion !== "level" && b.criterion !== "boss_won"
      ? [{ key: b.code, title: b.description, done: b.progress.done, target: b.progress.target, xp: null, go: goOf(b.criterion), badge: b }] : [])),
  ];
  // le plus avancé d'abord ; à égalité, ce qui demande le moins d'actions
  return open.filter((r) => r.done < r.target).sort((a, b) => b.done / b.target - a.done / a.target || (a.target - a.done) - (b.target - b.done)).slice(0, count);
}
