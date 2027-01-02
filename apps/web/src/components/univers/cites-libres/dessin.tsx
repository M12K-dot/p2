import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg: s, className, style }: { svg: string; className?: string; style?: CSSProperties }) { return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: s }} />; }
