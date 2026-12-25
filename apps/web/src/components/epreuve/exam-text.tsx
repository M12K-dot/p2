import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Texte d'une épreuve tel que l'élève l'a relu : lignes gardées, x^2 en exposant, u_1 en indice. Jamais du HTML. */
const MARK = /([\^_])(\([^()\n]*\)|[−+-]?[\p{L}\d]+[+−-]?(?![\p{L}\d]))/gu;
export function ExamText({ children, className, lang }: { children: string; className?: string; lang?: string }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of children.matchAll(MARK)) {
    const raw = m[2]!, T = m[1] === "^" ? "sup" : "sub";
    out.push(<Fragment key={m.index}>{children.slice(at, m.index)}<T className="text-[0.72em] leading-none">{raw.startsWith("(") ? raw.slice(1, -1) : raw}</T></Fragment>);
    at = m.index + m[0].length;
  }
  return <div lang={lang} className={cn("leading-relaxed break-words whitespace-pre-line", className)}>{out}{children.slice(at)}</div>;
}
