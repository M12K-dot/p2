"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { useA } from "@/i18n/univers-academie-client";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";

type Access = "SOLO" | "LEVEL" | "CODE";
const CLOCKS = [0, 90, 150, 240] as const;
const Ligne = ({ type = "radio", name, on, set, title, hint }: { type?: "radio" | "checkbox"; name: string; on: boolean; set: () => void; title: string; hint?: string }) => (
  <label className="choix"><input type={type} name={name} checked={on} onChange={set} /><i aria-hidden className={type === "checkbox" ? "anneau carre" : "anneau"} /><span className="min-w-0"><span className="font-semibold">{title}</span>{hint ? <span className="doux block text-sm">{hint}</span> : null}</span></label>
);
const Titre = ({ children }: { children: ReactNode }) => <legend className="mb-2 text-[var(--aube)]">{children}</legend>;
function Rang({ legend, name, value, options, set }: { legend: string; name: string; value: number; options: (readonly [number, string])[]; set: (x: number) => void }) {
  return <fieldset><Titre>{legend}</Titre><div className="flex flex-wrap gap-2">{options.map(([v, x]) => <label key={v} className="grain relative grid cursor-pointer place-items-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--citron)]"><input type="radio" name={name} checked={value === v} onChange={() => set(v)} className="absolute inset-0 cursor-pointer opacity-0" />{x}</label>)}</div></fieldset>;
}

/** Préparer sa soirée. Tout a un réglage par défaut : on peut entrer d'un toucher. */
export function Prepare({ mode, level, subjects, variants, solo }: { mode: string; level: string; subjects: SubjectChoice[]; variants: string[]; solo: boolean }) {
  const t = useA(), p = t.prep, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [access, setAccess] = useState<Access>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapters, setChapters] = useState<string[]>([]), [variant, setVariant] = useState(variants[0]!), [difficulty, setDifficulty] = useState<1 | 2 | 3>(1), [short, setShort] = useState(false), [seconds, setSeconds] = useState<(typeof CLOCKS)[number]>(150), [error, setError] = useState("");
  if (!subjects.length) return <p className="voile px-6 py-6">{p.noQuestion}</p>;
  const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]), open = subjects.filter((s) => codes.includes(s.code));
  const start = () => go(async () => {
    setError(""); a.play("pose");
    const r = await createMatchAction({ universe: "academie-des-sceaux", mode, access, basket: { subjects: codes, chapters, difficulty }, config: { variant, short, seconds: access === "SOLO" ? 0 : seconds, split: "libre" } }).catch(() => null);
    if (!r) setError(t.play.lost); else if (r.ok) router.push(`/univers/partie/${r.id}`); else setError(r.error);
  });
  const pick = (c: string) => { const next = flip(codes, c); setCodes(next); setChapters(chapters.filter((x) => subjects.some((s) => next.includes(s.code) && s.chapters.some((k) => k.id === x)))); };
  return (
    <form id="soiree" className="voile scroll-mt-4 px-5 pt-6 pb-6 sm:px-7" onSubmit={(e) => { e.preventDefault(); start(); }}>
      <h2 className="text-[1.75rem]">{p.title}</h2>
      {solo ? null : <fieldset className="mt-5 space-y-2"><Titre>{p.who}</Titre>
        <Ligne name="acces" on={access === "SOLO"} set={() => setAccess("SOLO")} title={p.solo} hint={p.soloHint} />
        <Ligne name="acces" on={access === "LEVEL"} set={() => setAccess("LEVEL")} title={p.level} hint={p.levelHint(level)} />
        <Ligne name="acces" on={access === "CODE"} set={() => setAccess("CODE")} title={p.code} hint={p.codeHint} />
        <p className="doux pt-1 text-sm">{p.fill}</p></fieldset>}
      <fieldset className="mt-5"><Titre>{p.subjects}</Titre>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!codes.length} onClick={() => { setCodes([]); setChapters([]); }} className="grain">{p.all}</button>
          {subjects.map((s) => <button key={s.code} type="button" aria-pressed={codes.includes(s.code)} onClick={() => pick(s.code)} className="grain">{s.name}</button>)}
        </div>
        {open.length ? <details className="mt-2"><summary className="lien cursor-pointer">{p.pickChapters}<span className="doux ml-2 font-normal">{p.chapters(chapters.length)}</span></summary><div className="mt-1 max-h-72 space-y-3 overflow-y-auto p-0.5">{open.map((s) => <div key={s.code} className="space-y-1.5"><p className="doux text-sm">{s.name}</p>{s.chapters.map((c) => <Ligne key={c.id} type="checkbox" name={c.id} on={chapters.includes(c.id)} set={() => setChapters(flip(chapters, c.id))} title={c.title} />)}</div>)}</div></details> : null}
      </fieldset>
      <details className="mt-4 border-t border-[rgb(143_192_178/0.3)] pt-1">
        <summary className="min-h-12 cursor-pointer py-3 font-semibold">{p.more}<span className="doux ml-2 font-normal">{t.variants[variant]?.[0]}, {p.levels[difficulty - 1]!.toLowerCase()}, {(short ? p.short : p.long).toLowerCase()}</span></summary>
        <div className="space-y-5 pt-1 pb-3">
          <fieldset className="space-y-2"><Titre>{p.variant}</Titre>{variants.map((v) => <Ligne key={v} name="variante" on={variant === v} set={() => setVariant(v)} title={t.variants[v]?.[0] ?? v} hint={t.variants[v]?.[1]} />)}</fieldset>
          <Rang legend={p.difficulty} name="difficulte" value={difficulty} options={p.levels.map((x, i) => [i + 1, x])} set={(x) => setDifficulty(x as 1 | 2 | 3)} />
          <Rang legend={p.length} name="duree" value={short ? 1 : 0} options={[[0, p.long], [1, p.short]]} set={(x) => setShort(x === 1)} />
          {access === "SOLO" ? null : <Rang legend={p.clock} name="horloge" value={seconds} options={CLOCKS.map((c) => [c, p.clocks[c]!])} set={(x) => setSeconds(x as (typeof CLOCKS)[number])} />}
        </div>
      </details>
      {error ? <p role="alert" className="mt-4 rounded-2xl bg-[#fbd9cb] px-4 py-3 font-semibold text-[#6d2410]">{error}</p> : null}
      <button className="galet mt-5 w-full !min-h-14 !text-xl max-lg:!sticky max-lg:bottom-3 max-lg:z-10" disabled={pending} aria-busy={pending}>{pending ? p.soon : access === "SOLO" ? p.start : access === "LEVEL" ? p.find : p.open}</button>
    </form>
  );
}
