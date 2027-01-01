"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ouvrirCampagneAction } from "@/app/actions/barrieres";
import { useA } from "@/i18n/univers-academie-client";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "../ambiance";

/** Ouvrir une campagne entre amis : une durée, des matières, une difficulté. Le nom vient tout seul. */
export function Ouvrir({ subjects }: { subjects: SubjectChoice[] }) {
  const t = useA(), p = t.prep, c = t.loi.campagne.liste, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition(), [jours, setJours] = useState<3 | 7 | 14>(7), [codes, setCodes] = useState<string[]>([]), [difficulty, setDifficulty] = useState<1 | 2 | 3>(1), [error, setError] = useState("");
  if (!subjects.length) return <p className="voile px-6 py-6">{p.noQuestion}</p>;
  const lancer = () => go(async () => { setError(""); a.play("pose"); const r = await ouvrirCampagneAction({ jours, basket: { subjects: codes, chapters: [], difficulty } }).catch(() => null); if (!r) setError(t.play.lost); else if (r.ok) router.push(`/univers/academie-des-sceaux/barrieres/${r.id}`); else setError(r.error); });
  return (
    <form className="voile px-5 pt-6 pb-6 sm:px-7" onSubmit={(e) => { e.preventDefault(); lancer(); }}>
      <h2 className="text-[1.6rem]">{c.ouvrir}</h2><p className="doux mt-2 leading-snug">{c.ouvrirNote}</p>
      <fieldset className="mt-5"><legend className="mb-2 text-[var(--aube)]">{c.duree}</legend><div className="flex flex-wrap gap-2">{([3, 7, 14] as const).map((n) => <button key={n} type="button" className="grain" aria-pressed={jours === n} onClick={() => setJours(n)}>{c.jours(n)}</button>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="mb-2 text-[var(--aube)]">{p.subjects}</legend><div className="flex flex-wrap gap-2"><button type="button" className="grain" aria-pressed={!codes.length} onClick={() => setCodes([])}>{p.all}</button>{subjects.map((s) => <button key={s.code} type="button" className="grain" aria-pressed={codes.includes(s.code)} onClick={() => setCodes((l) => (l.includes(s.code) ? l.filter((x) => x !== s.code) : [...l, s.code]))}>{s.name}</button>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="mb-2 text-[var(--aube)]">{p.difficulty}</legend><div className="flex flex-wrap gap-2">{p.levels.map((x, i) => <button key={x} type="button" className="grain" aria-pressed={difficulty === i + 1} onClick={() => setDifficulty((i + 1) as 1 | 2 | 3)}>{x}</button>)}</div></fieldset>
      {error ? <p role="alert" className="mt-4 rounded-2xl bg-[#fbd9cb] px-4 py-3 font-semibold text-[#6d2410]">{error}</p> : null}
      <button className="galet mt-6 w-full !min-h-14 !text-xl" disabled={pending} aria-busy={pending}>{pending ? c.ouverture : c.lancer}</button>
    </form>
  );
}
