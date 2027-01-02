import type { Block, LessonExplanation, WorkedExample } from "@p2/pedagogy";
import { MathText } from "./math-text";
import { MESSAGES, type Messages } from "@/i18n/messages";

type L = Messages["lesson"];

function BlockView({ b, t }: { b: Block; t: L }) {
  switch (b.kind) {
    case "text": return <p className="leading-relaxed"><MathText>{b.text}</MathText></p>;
    case "formula": return (
      <figure className="my-1 border-y border-carreau bg-ndop-50 px-5 py-4 text-center">
        <p className="font-mono text-xl font-semibold text-ndop-800"><MathText>{b.text}</MathText></p>
        {b.caption ? <figcaption className="mt-1 text-sm text-encre-3">{b.caption}</figcaption> : null}
      </figure>
    );
    case "rule": return (
      <aside className="rounded-xl border-2 border-ndop-700 bg-white px-4 py-3 sm:px-5">
        <p className="font-display text-lg leading-tight font-bold text-ndop-700"><span className="text-marge">{t.remember} : </span>{b.title}</p>
        <p className="mt-1 leading-relaxed"><MathText>{b.text}</MathText></p>
      </aside>
    );
    case "warning": return (
      <aside className="rounded-r-xl border-l-4 border-marge bg-laterite-50 px-4 py-3">
        <p className="text-sm font-semibold text-laterite-700">{t.pitfall}</p>
        <p className="mt-0.5 leading-relaxed"><MathText>{b.text}</MathText></p>
      </aside>
    );
    case "table": return (
      <div className="overflow-x-auto rounded-2xl border border-trait">
        <table className="w-full text-left text-[0.95rem]">
          <thead className="bg-craie-2"><tr>{b.head.map((h, i) => <th key={i} className="px-4 py-2 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i} className="border-t border-trait">{r.map((c, j) => <td key={j} className="px-4 py-2 font-mono">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
}

/** `t` : libellés de l'interface (par défaut en français, comme l'espace de relecture). */
export function LessonContent({ explanation, example, t = MESSAGES.fr.lesson }: { explanation: LessonExplanation; example: WorkedExample; t?: L }) {
  return (
    <div className="space-y-6">
      <section className="space-y-4" aria-labelledby="explication">
        <h2 id="explication" className="text-2xl font-bold">{t.understand}</h2>
        <p className="text-lg leading-relaxed text-encre-2">{explanation.intro}</p>
        {explanation.blocks.map((b, i) => <BlockView key={i} b={b} t={t} />)}
      </section>
      <section className="tableau rounded-[var(--radius-card)] p-5 sm:p-6" aria-labelledby="exemple">
        <h2 id="exemple" className="text-2xl font-bold text-craie-jaune">{t.workedExample}</h2>
        <p className="mt-2 text-lg"><MathText>{example.statement}</MathText></p>
        <ol className="mt-4 space-y-2">
          {example.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-6 shrink-0 text-right font-display text-lg font-bold text-craie-jaune">{i + 1}</span>
              <span className="pt-0.5 leading-relaxed"><MathText>{s}</MathText></span>
            </li>
          ))}
        </ol>
        <p className="mt-4 w-fit border-b-2 border-craie-jaune pb-1 text-lg font-bold">{t.answer} <span><MathText>{example.answer}</MathText></span></p>
      </section>
    </div>
  );
}
