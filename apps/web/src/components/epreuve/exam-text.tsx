import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** « u⃗ », « DI⃗ » : la flèche couvre toutes les lettres du vecteur. */
const VECTOR = /((?<![\p{L}])\p{Lu}{1,2}|\p{L})\u20d7/gu;
function vectors(s: string, lang?: string): ReactNode {
  if (!s.includes("\u20d7")) return s;
  const out: ReactNode[] = []; let at = 0;
  for (const m of s.matchAll(VECTOR)) {
    out.push(s.slice(at, m.index), <span key={m.index} className="relative inline-block pt-[0.25em]"><svg aria-hidden viewBox="0 0 20 6" preserveAspectRatio="xMaxYMid meet" className="absolute inset-x-0 top-0 h-[0.32em] w-full" fill="none" stroke="currentColor" strokeWidth="1.1"><path d="M-200 3H19M16 .8 19 3l-3 2.2" /></svg>{m[1]}<span className="sr-only"> {lang === "en" ? "(vector)" : "(vecteur)"}</span></span>);
    at = m.index + m[0].length;
  }
  out.push(s.slice(at)); return out;
}

/** Texte d'une épreuve tel que l'élève l'a relu : lignes gardées, x^2 en exposant, u_1 en indice. Jamais du HTML. */
const MARK = /([\^_])(\([^()\n]*\)|[−+-]?[\p{L}\d]+[+−-]?(?![\p{L}\d]))/gu;
export function ExamText({ children, className, lang }: { children: string; className?: string; lang?: string }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of children.matchAll(MARK)) {
    const raw = m[2]!, T = m[1] === "^" ? "sup" : "sub";
    out.push(<Fragment key={m.index}>{vectors(children.slice(at, m.index), lang)}<T className="text-[0.72em] leading-none">{vectors(raw.startsWith("(") ? raw.slice(1, -1) : raw, lang)}</T></Fragment>);
    at = m.index + m[0].length;
  }
  return <div lang={lang} className={cn("leading-relaxed break-words whitespace-pre-line", className)}>{out}{vectors(children.slice(at), lang)}</div>;
}
