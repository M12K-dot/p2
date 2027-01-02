import { cn } from "@/lib/cn";
import { figure, type FigureName } from "./figures";

/** Une figure à la craie. Le nom de la leçon est toujours à côté : elle reste muette pour les lecteurs d'écran. */
export function Board({ name, className }: { name: FigureName; className?: string }) {
  return (
    <span aria-hidden className={cn("tableau block overflow-hidden", className)}>
      <svg viewBox="0 0 160 120" className="block h-full w-full">{figure(name)}</svg>
    </span>
  );
}
