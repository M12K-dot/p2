"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { useE } from "@/i18n/trois-epreuves-client";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";

type Access = "SOLO" | "LEVEL" | "CODE";
const CLOCKS = [0, 90, 150, 240] as const;
function Option({ type = "radio", name, on, set, title, hint }: { type?: "radio" | "checkbox"; name: string; on: boolean; set: () => void; title: string; hint?: string }) {
  return <label className="option"><input type={type} name={name} checked={on} onChange={set} /><span className="goutte" aria-hidden /><span className="min-w-0 leading-snug"><span className="font-bold">{title}</span>{hint ? <span className="block text-sm text-encre-2">{hint}</span> : null}</span></label>;
}
function Rang({ legend, name, value, options, set }: { legend: string; name: string; value: number; options: (readonly [number, string])[]; set: (x: number) => void }) {
  return <fieldset><legend className="mb-1.5 font-bold">{legend}</legend><div className="flex flex-wrap gap-1.5">{options.map(([v, x]) => <label key={v} className="jeton relative flex-1 cursor-pointer justify-center text-center has-checked:bg-[var(--kaki)] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-encre"><input type="radio" name={name} checked={value === v} onChange={() => set(v)} className="absolute inset-0 cursor-pointer opacity-0" />{x}</label>)}</div></fieldset>;
}
/** L'invitation. Tout a un réglage par défaut : on peut commencer d'un toucher. */
export function Prepare({ mode, level, subjects, variants }: { mode: string; level: string; subjects: SubjectChoice[]; variants: string[] }) {
  const t = useE(), p = t.prep, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [access, setAccess] = useState<Access>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapters, setChapters] = useState<string[]>([]), [variant, setVariant] = useState(variants[0]!), [difficulty, setDifficulty] = useState<1 | 2 | 3>(1), [short, setShort] = useState(false), [seconds, setSeconds] = useState<(typeof CLOCKS)[number]>(150), [error, setError] = useState("");
  if (!subjects.length) return <p className="rouleau font-bold">{p.noQuestion}</p>;
  const flip = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]), open = subjects.filter((s) => codes.includes(s.code));
  const start = () => go(async () => {
    setError(""); a.play("sceau");
    const r = await createMatchAction({ universe: "trois-epreuves", mode, access, basket: { subjects: codes, chapters, difficulty }, config: { variant, short, seconds: access === "SOLO" ? 0 : seconds, split: "libre" } }).catch(() => null);
    if (!r) setError(t.play.lost); else if (r.ok) router.push(`/univers/partie/${r.id}`); else setError(r.error);
  });
  const pickSubject = (c: string) => { const next = flip(codes, c); setCodes(next); setChapters(chapters.filter((x) => subjects.some((s) => next.includes(s.code) && s.chapters.some((k) => k.id === x)))); };
  return (
    <form id="invitation" className="rouleau scroll-mt-6" onSubmit={(e) => { e.preventDefault(); start(); }}>
      <h2 className="text-4xl">{p.title}</h2>
      <fieldset className="mt-4 space-y-2"><legend className="mb-1.5 font-bold">{p.who}</legend>
        <Option name="acces" on={access === "SOLO"} set={() => setAccess("SOLO")} title={p.solo} hint={p.soloHint} /><Option name="acces" on={access === "LEVEL"} set={() => setAccess("LEVEL")} title={p.level} hint={p.levelHint(level)} /><Option name="acces" on={access === "CODE"} set={() => setAccess("CODE")} title={p.code} hint={p.codeHint} />
        <p className="text-sm text-encre-2">{p.fill}</p></fieldset>
      <fieldset className="mt-5"><legend className="mb-1.5 font-bold">{p.subjects}</legend>
        <div className="flex flex-wrap gap-1.5">{[{ code: "", name: p.all }, ...subjects].map((s) => <button key={s.code} type="button" aria-pressed={s.code ? codes.includes(s.code) : !codes.length} onClick={() => (s.code ? pickSubject(s.code) : (setCodes([]), setChapters([])))} className="jeton">{s.name}</button>)}</div>
        {open.length ? <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{p.pickChapters}<span className="ml-2 font-normal">{p.chapters(chapters.length)}</span></summary><div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">{open.map((s) => <div key={s.code}><p className="py-1 text-sm font-bold text-encre-3">{s.name}</p><div className="space-y-1">{s.chapters.map((c) => <Option key={c.id} type="checkbox" name={c.id} on={chapters.includes(c.id)} set={() => setChapters(flip(chapters, c.id))} title={c.title} />)}</div></div>)}</div></details> : null}
      </fieldset>
      <details className="mt-3 border-y-2 border-trait">
        <summary className="min-h-12 cursor-pointer py-3 font-bold">{p.more}<span className="ml-2 font-normal text-encre-2">{t.variants[variant]?.[0]}, {p.levels[difficulty - 1]!.toLowerCase()}, {(short ? p.short : p.long).toLowerCase()}</span></summary>
        <div className="space-y-5 pt-1 pb-5">
          <fieldset className="space-y-2"><legend className="mb-1.5 font-bold">{p.variant}</legend>{variants.map((v) => <Option key={v} name="variante" on={variant === v} set={() => setVariant(v)} title={t.variants[v]?.[0] ?? v} hint={t.variants[v]?.[1]} />)}</fieldset>
          <Rang legend={p.difficulty} name="difficulte" value={difficulty} options={p.levels.map((x, i) => [i + 1, x] as const)} set={(x) => setDifficulty(x as 1 | 2 | 3)} />
          <Rang legend={p.length} name="duree" value={short ? 1 : 0} options={[[0, p.long], [1, p.short]]} set={(x) => setShort(x === 1)} />
          {access === "SOLO" ? null : <Rang legend={p.clock} name="horloge" value={seconds} options={CLOCKS.map((c) => [c, p.clocks[c]!] as const)} set={(x) => setSeconds(x as (typeof CLOCKS)[number])} />}
        </div>
      </details>
      {error ? <p role="alert" className="mt-4 rounded-xl border-2 border-laterite-500 bg-laterite-50 px-3 py-2 font-bold">{error}</p> : null}
      <button className="galet mt-5 w-full !min-h-14 !text-2xl max-lg:!sticky max-lg:bottom-3 max-lg:z-10" disabled={pending} aria-busy={pending}>{pending ? p.soon : access === "SOLO" ? p.start : access === "LEVEL" ? p.find : p.open}</button>
    </form>
  );
}
