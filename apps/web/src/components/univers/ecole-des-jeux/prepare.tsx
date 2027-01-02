"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { mets, type EcoleTextes } from "@/i18n/ecole";
import { useE } from "@/i18n/ecole-client";
import { cn } from "@/lib/cn";
import type { RuleField, SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";
import { Dose } from "./choices";
import { pl, regleDe, varianteDe } from "./narration";

type Access = "SOLO" | "LEVEL" | "CODE";
const CLOCKS = [0, 90, 150, 240] as const;

function Case({ type = "radio", name, on, set, title, hint, off }: { type?: "radio" | "checkbox"; name: string; on: boolean; set: () => void; title: string; hint?: string; off?: boolean }) {
  return <label className="option"><input type={type} name={name} checked={on} disabled={off} onChange={set} /><span className={cn("marque", type === "checkbox" && "carree")} aria-hidden /><span className="min-w-0 leading-snug"><b>{title}</b>{hint ? <span className="block text-sm text-encre-2">{hint}</span> : null}</span></label>;
}
function Rangee({ legend, name, value, options, set }: { legend: string; name: string; value: number; options: (readonly [number, string])[]; set: (x: number) => void }) {
  return <fieldset><legend className="mb-1.5 font-bold">{legend}</legend><div className="grid grid-cols-2 gap-1.5 sm:grid-cols-[repeat(auto-fit,minmax(5rem,1fr))]">{options.map(([v, x]) => <label key={v} className="option !min-h-11 items-center justify-center !px-2 !py-1.5 text-center leading-tight font-bold"><input type="radio" name={name} checked={value === v} onChange={() => set(v)} />{x}</label>)}</div></fieldset>;
}
/** Les règles qu'un hôte peut changer, avec leurs bornes. Seules celles qui diffèrent partent au serveur. */
export function Reglages({ mode, fields, tune, set, t }: { mode: string; fields: RuleField[]; tune: Record<string, number>; set: (x: Record<string, number>) => void; t: EcoleTextes }) {
  return <div className="space-y-4">{fields.map((f) => { const min = f.min ?? 0, max = f.max ?? f.value * 4; return <Dose key={f.key} id={`regle-${f.key}`} label={regleDe(t, mode, f.key)} value={tune[f.key] ?? f.value} min={min} max={max} pas={max - min > 60 ? 5 : 1} t={t} set={(n) => { const { [f.key]: _, ...rest } = tune; set(n === f.value ? rest : { ...rest, [f.key]: n }); }} />; })}{Object.keys(tune).length ? <button type="button" className="lien" onClick={() => set({})}>{t.prep.tuneReset}</button> : null}</div>;
}

/** La fiche d'inscription. Tout a un réglage par défaut : on peut commencer d'un toucher. */
export function Prepare({ mode, level, subjects, variants, solo, fields, siege }: { mode: string; level: string; subjects: SubjectChoice[]; variants: string[]; solo: boolean; fields: RuleField[]; /** Siège au conseil de son niveau. */ siege: boolean }) {
  const t = useE(), p = t.prep, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [access, setAccess] = useState<Access>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapters, setChapters] = useState<string[]>([]), [variant, setVariant] = useState(variants[0]!), [difficulty, setDifficulty] = useState<1 | 2 | 3>(1), [short, setShort] = useState(false), [seconds, setSeconds] = useState<(typeof CLOCKS)[number]>(150), [rivals, setRivals] = useState(0), [watch, setWatch] = useState(false), [tune, setTune] = useState<Record<string, number>>({}), [error, setError] = useState("");
  if (!subjects.length) return <p className="feuillet px-5 py-5 font-bold">{p.noQuestion}</p>;
  const flip = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), free = access !== "LEVEL" || siege, changed = Object.keys(tune).length > 0, mine = free ? tune : {};
  const start = () => go(async () => {
    setError(""); a.play("sceau");
    const r = await createMatchAction({ universe: "ecole-des-jeux", mode, access, basket: { subjects: codes, chapters, difficulty }, config: { variant, short, seconds: access === "SOLO" ? 0 : seconds, split: "libre", rivals, watch: access !== "SOLO" && watch, tune: mine } }).catch(() => null);
    if (!r) setError(t.play.lost); else if (r.ok) router.push(`/univers/partie/${r.id}`); else setError(r.error);
  });
  const pick = (c: string) => { const next = flip(codes, c); setCodes(next); setChapters(chapters.filter((x) => subjects.some((s) => next.includes(s.code) && s.chapters.some((k) => k.id === x)))); }, open = subjects.filter((s) => codes.includes(s.code));
  return (
    <form id="fiche" className="feuillet scroll-mt-4 px-4 pt-5 pb-6 sm:px-6" onSubmit={(e) => { e.preventDefault(); start(); }}>
      <h2 className="text-2xl">{p.title}</h2>
      {solo ? null : <fieldset className="mt-4 space-y-2"><legend className="mb-1.5 font-bold">{p.who}</legend>
        <Case name="acces" on={access === "SOLO"} set={() => setAccess("SOLO")} title={p.solo} hint={p.soloHint} />
        <Case name="acces" on={access === "LEVEL"} set={() => setAccess("LEVEL")} title={p.level} hint={mets(p.levelHint, { a: level })} />
        <Case name="acces" on={access === "CODE"} set={() => setAccess("CODE")} title={p.code} hint={p.codeHint} />
        <p className="text-sm text-encre-2">{p.fill}</p></fieldset>}
      <fieldset className="mt-5"><legend className="mb-1.5 font-bold">{p.subjects}</legend>
        <div className="flex flex-wrap gap-1.5">{[{ code: "", name: p.all }, ...subjects].map((s) => <button key={s.code} type="button" aria-pressed={s.code ? codes.includes(s.code) : !codes.length} onClick={() => (s.code ? pick(s.code) : (setCodes([]), setChapters([])))} className="jeton petit">{s.name}</button>)}</div>
        {open.length ? <details className="mt-2"><summary className="lien">{p.pickChapters}, {chapters.length ? pl(t, p.chapters, chapters.length) : p.allChapters}</summary><div className="mt-1 max-h-72 space-y-1 overflow-y-auto pr-1">{open.map((s) => <div key={s.code}><p className="py-1 text-sm font-bold text-encre-3">{s.name}</p>{s.chapters.map((c) => <div key={c.id} className="mb-1"><Case type="checkbox" name={c.id} on={chapters.includes(c.id)} set={() => setChapters(flip(chapters, c.id))} title={c.title} /></div>)}</div>)}</div></details> : null}
      </fieldset>
      <div className="mt-5"><Rangee legend={p.difficulty} name="difficulte" value={difficulty} options={p.levels.map((x, i) => [i + 1, x])} set={(x) => setDifficulty(x as 1 | 2 | 3)} /></div>
      <details className="mt-4 border-y border-trait">
        <summary className="min-h-12 cursor-pointer py-3 font-bold">{p.more}<span className="ml-2 font-normal text-encre-2">{varianteDe(t, mode, variant)[0]}, {(short ? p.short : p.long).toLowerCase()}</span></summary>
        <div className="space-y-5 pt-1 pb-5">
          <fieldset className="space-y-2"><legend className="mb-1.5 font-bold">{p.variant}</legend>{variants.map((v) => { const [n, d] = varianteDe(t, mode, v); return <Case key={v} name="variante" on={variant === v} set={() => setVariant(v)} title={n} hint={d} />; })}</fieldset>
          <Rangee legend={p.length} name="duree" value={short ? 1 : 0} options={[[0, p.long], [1, p.short]]} set={(x) => setShort(x === 1)} />
          <Rangee legend={p.rivals} name="rivaux" value={rivals} options={p.rivalsLevels.map((x, i) => [i, x])} set={setRivals} />
          {access === "SOLO" ? null : <><Rangee legend={p.clock} name="horloge" value={seconds} options={CLOCKS.map((c) => [c, p.clocks[c]!])} set={(x) => setSeconds(x as (typeof CLOCKS)[number])} /><Case type="checkbox" name="spectateurs" on={watch} set={() => setWatch(!watch)} title={p.watch} hint={p.watchHint} /></>}
          {fields.length ? <fieldset><legend className="mb-2 font-bold">{p.tune}</legend>{free ? <Reglages mode={mode} fields={fields} tune={tune} set={setTune} t={t} /> : <p className="text-sm">{p.conseilSeul}</p>}</fieldset> : null}
        </div>
      </details>
      <p className="mt-3 text-sm text-encre-2">{(free && changed) || rivals ? p.hors : p.classee}</p>
      {error ? <p role="alert" className="mt-4 border-l-4 border-[var(--prune)] bg-laterite-50 px-3 py-2 font-bold">{error}</p> : null}
      <button className="plaque prune mt-4 w-full !min-h-14 !text-xl max-lg:!sticky max-lg:bottom-3 max-lg:z-10" disabled={pending} aria-busy={pending}>{pending ? p.soon : access === "SOLO" ? p.start : access === "LEVEL" ? p.find : p.open}</button>
    </form>
  );
}
