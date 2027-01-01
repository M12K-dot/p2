"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { useR } from "@/i18n/royaume-client";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";

type Access = "SOLO" | "LEVEL" | "CODE";
const CLOCKS = [0, 90, 150, 240] as const;
/** Ouvrir une partie. Tout est déjà réglé : un seul toucher suffit pour commencer. */
export function Preparer({ mode, level, subjects, variants, solo, teams, jetons }: { mode: string; level: string; subjects: SubjectChoice[]; variants: string[]; solo: boolean; teams: boolean; /** Ce jeu emploie des jetons ou des écus : on redit que ce sont des points. */ jetons: boolean }) {
  const r = useR(), p = r.prep, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [access, setAccess] = useState<Access>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapters, setChapters] = useState<string[]>([]), [variant, setVariant] = useState(variants[0]!), [difficulty, setDifficulty] = useState(1), [short, setShort] = useState(false), [seconds, setSeconds] = useState<number>(150), [error, setError] = useState("");
  if (!subjects.length) return <p className="r-bois px-5 py-5 font-bold">{p.noQuestion}</p>;
  const flip = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), open = subjects.filter((s) => codes.includes(s.code));
  const start = () => go(async () => {
    setError(""); a.play("levier");
    const x = await createMatchAction({ universe: "royaume-des-regles", mode, access, basket: { subjects: codes, chapters, difficulty }, config: { variant, short, seconds: access === "SOLO" ? 0 : seconds, split: "libre" } }).catch(() => null);
    if (!x) setError(r.play.lost); else if (x.ok) router.push(`/univers/partie/${x.id}`); else setError(x.error);
  });
  const subject = (c: string) => { const n = flip(codes, c); setCodes(n); setChapters(chapters.filter((x) => subjects.some((s) => n.includes(s.code) && s.chapters.some((k) => k.id === x)))); };
  const Line = ({ type = "radio", name, on, set, title, hint }: { type?: "radio" | "checkbox"; name: string; on: boolean; set: () => void; title: string; hint?: string }) => <label className="r-bois r-tuile"><input type={type} name={name} checked={on} onChange={set} /><span>{title}{hint ? <small>{hint}</small> : null}</span></label>;
  const Pick = ({ legend, name, value, options, set }: { legend: string; name: string; value: number; options: (readonly [number, string])[]; set: (x: number) => void }) => <fieldset><legend className="mb-1.5 font-bold">{legend}</legend><div className="grid auto-cols-fr grid-flow-col gap-1.5 max-sm:[&:has(>:nth-child(4))]:grid-flow-row max-sm:[&:has(>:nth-child(4))]:grid-cols-2">{options.map(([v, x]) => <label key={v} className="r-bois r-tuile !items-center !px-2.5 text-sm"><input type="radio" name={name} checked={value === v} onChange={() => set(v)} />{x}</label>)}</div></fieldset>;
  return (
    <form id="preparer" className="r-bois scroll-mt-4 space-y-5 px-4 py-5 sm:px-6" onSubmit={(e) => { e.preventDefault(); start(); }}>
      <h2 className="text-3xl">{p.title}</h2>
      {solo ? null : <fieldset className="space-y-1.5"><legend className="mb-1.5 font-bold">{p.who}</legend>
        {Line({ name: "acces", on: access === "SOLO", set: () => setAccess("SOLO"), title: p.solo, hint: p.soloHint })}{Line({ name: "acces", on: access === "LEVEL", set: () => setAccess("LEVEL"), title: p.level, hint: p.levelHint(level) })}{Line({ name: "acces", on: access === "CODE", set: () => setAccess("CODE"), title: p.code, hint: p.codeHint })}</fieldset>}
      <p className="text-sm leading-snug text-encre-2">{solo ? "" : `${p.fill} `}{p.miss}{teams ? ` ${p.missTeam}` : ""}{jetons ? ` ${p.tokens}` : ""}</p>
      <fieldset><legend className="mb-1.5 font-bold">{p.subjects}</legend>
        <div className="flex flex-wrap gap-1.5"><button type="button" className="r-bois r-tuile" aria-pressed={!codes.length} onClick={() => { setCodes([]); setChapters([]); }}>{p.all}</button>{subjects.map((s) => <button key={s.code} type="button" className="r-bois r-tuile" aria-pressed={codes.includes(s.code)} onClick={() => subject(s.code)}>{s.name}</button>)}</div>
        {open.length ? <details className="mt-1"><summary className="r-lien cursor-pointer">{p.pickChapters}</summary><p className="text-sm">{p.chapters(chapters.length)}</p><div className="mt-1 max-h-72 space-y-1 overflow-y-auto p-1">{open.map((s) => <div key={s.code} className="space-y-1.5"><p className="pt-1 text-sm font-bold">{s.name}</p>{s.chapters.map((c) => <div key={c.id}>{Line({ type: "checkbox", name: c.id, on: chapters.includes(c.id), set: () => setChapters(flip(chapters, c.id)), title: c.title })}</div>)}</div>)}</div></details> : null}
      </fieldset>
      <details><summary className="r-lien cursor-pointer">{p.more}</summary><p className="text-sm">{r.variants[variant]?.[0]}, {p.levels[difficulty - 1]!.toLowerCase()}, {(short ? p.short : p.long).toLowerCase()}</p>
        <div className="mt-3 space-y-4">
          <fieldset className="space-y-1.5"><legend className="mb-1.5 font-bold">{p.variant}</legend>{variants.map((v) => <div key={v}>{Line({ name: "variante", on: variant === v, set: () => setVariant(v), title: r.variants[v]?.[0] ?? v, hint: r.variants[v]?.[1] })}</div>)}</fieldset>
          {Pick({ legend: p.difficulty, name: "difficulte", value: difficulty, options: p.levels.map((x, i) => [i + 1, x]), set: setDifficulty })}
          {Pick({ legend: p.length, name: "duree", value: short ? 1 : 0, options: [[0, p.long], [1, p.short]], set: (x) => setShort(x === 1) })}
          {access === "SOLO" ? null : Pick({ legend: p.clock, name: "horloge", value: seconds, options: CLOCKS.map((c) => [c, p.clocks[c]!]), set: setSeconds })}
        </div></details>
      {error ? <p role="alert" className="bg-[var(--cerise)] px-3 py-2 font-bold text-white">{error}</p> : null}
      <button className="r-bois r-touche rose grand w-full max-lg:sticky max-lg:bottom-4 max-lg:z-10" disabled={pending} aria-busy={pending}>{pending ? p.soon : access === "SOLO" ? p.start : access === "LEVEL" ? p.find : p.open}</button>
    </form>
  );
}
