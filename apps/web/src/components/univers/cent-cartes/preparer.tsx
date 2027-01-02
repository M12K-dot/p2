"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { useC } from "@/i18n/cent-cartes-client";
import { cn } from "@/lib/cn";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";

type Acces = "SOLO" | "LEVEL" | "CODE";
const HORLOGES = [0, 90, 150, 240] as const;
function Case({ type = "radio", nom, on, set, titre, aide }: { type?: "radio" | "checkbox"; nom: string; on: boolean; set: () => void; titre: string; aide?: string }) {
  return <label className="case-p"><input type={type} name={nom} checked={on} onChange={set} /><span aria-hidden className="grain" /><span className="leading-snug"><b>{titre}</b>{aide ? <span className="block text-sm">{aide}</span> : null}</span></label>;
}
function Rang({ legende, nom, val, options, set }: { legende: string; nom: string; val: number; options: (readonly [number, string])[]; set: (x: number) => void }) {
  return <fieldset><legend className="mb-1.5 text-lg">{legende}</legend><div className="rang-p">{options.map(([x, t]) => <label key={x} className={cn("relative grid min-h-12 flex-1 basis-20 cursor-pointer place-items-center px-1.5 text-center leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-[var(--corail)]", val === x ? "!bg-[var(--cobalt)] text-white" : "")}><input type="radio" name={nom} checked={val === x} onChange={() => set(x)} className="absolute inset-0 size-full cursor-pointer opacity-0" />{t}</label>)}</div></fieldset>;
}
const Pastille = ({ on, set, children }: { on: boolean; set: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={set} className={cn("min-h-11 rounded-full border-2 px-4 font-bold", on ? "border-[var(--nuit)] bg-[var(--cobalt)] text-white" : "border-[var(--gris)] bg-[var(--ivoire)]")}>{children}</button>;

/** Ouvrir une partie. Tout est déjà réglé : un seul toucher suffit. */
export function Preparer({ mode, niveau, matieres, variantes }: { mode: string; niveau: string; matieres: SubjectChoice[]; variantes: string[] }) {
  const g = useC(), p = g.prep, a = useAmbiance(), router = useRouter(), [envoi, go] = useTransition();
  const [acces, setAcces] = useState<Acces>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapitres, setChapitres] = useState<string[]>([]), [variante, setVariante] = useState(variantes[0]!), [dur, setDur] = useState(1), [courte, setCourte] = useState(false), [calme, setCalme] = useState(false), [temps, setTemps] = useState<number>(150), [erreur, setErreur] = useState("");
  if (!matieres.length) return <p className="etoffe p-6 font-bold">{p.aucuneQuestion}</p>;
  const bascule = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), prises = matieres.filter((s) => codes.includes(s.code));
  const matiere = (c: string) => { const n = bascule(codes, c); setCodes(n); setChapitres(chapitres.filter((x) => matieres.some((s) => n.includes(s.code) && s.chapters.some((k) => k.id === x)))); };
  const ouvre = () => go(async () => {
    setErreur(""); a.play("carte");
    const r = await createMatchAction({ universe: "cent-cartes", mode, access: acces, basket: { subjects: codes, chapters: chapitres, difficulty: dur }, config: { variant: variante, short: courte, seconds: acces === "SOLO" ? 0 : temps, split: "libre", calme } }).catch(() => null);
    if (!r) setErreur(g.jeu.perdu); else if (r.ok) router.push(`/univers/partie/${r.id}`); else setErreur(r.error);
  });
  return (
    <form id="ouvrir" className="etoffe scroll-mt-4 space-y-6 px-4 py-5 sm:px-6" onSubmit={(e) => { e.preventDefault(); ouvre(); }}>
      <h2 className="text-2xl">{p.titre}</h2>
      <fieldset className="space-y-2"><legend className="mb-1.5 text-lg">{p.qui}</legend>
        <Case nom="acces" on={acces === "SOLO"} set={() => setAcces("SOLO")} titre={p.seul} aide={p.seulAide} /><Case nom="acces" on={acces === "LEVEL"} set={() => setAcces("LEVEL")} titre={p.niveau} aide={p.niveauAide(niveau)} /><Case nom="acces" on={acces === "CODE"} set={() => setAcces("CODE")} titre={p.code} aide={p.codeAide} />
        <p className="text-sm">{p.places}</p></fieldset>
      <fieldset><legend className="mb-1.5 text-lg">{p.matieres}</legend>
        <div className="flex flex-wrap gap-2"><Pastille on={!codes.length} set={() => { setCodes([]); setChapitres([]); }}>{p.toutes}</Pastille>{matieres.map((s) => <Pastille key={s.code} on={codes.includes(s.code)} set={() => matiere(s.code)}>{s.name}</Pastille>)}</div>
        {prises.length ? <details className="mt-2"><summary className="lien-p cursor-pointer">{p.choisirChapitres}</summary><p className="text-sm">{p.chapitres(chapitres.length)}</p><div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">{prises.map((s) => <div key={s.code} className="space-y-1.5"><p className="pt-1 font-bold">{s.name}</p>{s.chapters.map((c) => <Case key={c.id} type="checkbox" nom={c.id} on={chapitres.includes(c.id)} set={() => setChapitres(bascule(chapitres, c.id))} titre={c.title} />)}</div>)}</div></details> : null}
      </fieldset>
      <Case type="checkbox" nom="calme" on={calme} set={() => setCalme(!calme)} titre={p.calme} aide={p.calmeAide} />
      <details><summary className="lien-p cursor-pointer">{p.plus}</summary><p className="text-sm">{g.variantes[variante]?.[0]}, {p.niveaux[dur - 1]!.toLowerCase()}, {(courte ? p.courte : p.longue).toLowerCase()}</p>
        <div className="mt-4 space-y-5">
          <fieldset className="space-y-2"><legend className="mb-1.5 text-lg">{p.variante}</legend>{variantes.map((x) => <Case key={x} nom="variante" on={variante === x} set={() => setVariante(x)} titre={g.variantes[x]?.[0] ?? x} aide={g.variantes[x]?.[1]} />)}</fieldset>
          <Rang legende={p.difficulte} nom="difficulte" val={dur} options={p.niveaux.map((x, i) => [i + 1, x] as const)} set={setDur} />
          <Rang legende={p.duree} nom="duree" val={courte ? 1 : 0} options={[[0, p.longue], [1, p.courte]]} set={(x) => setCourte(x === 1)} />
          {acces === "SOLO" ? null : <Rang legende={p.horloge} nom="horloge" val={temps} options={HORLOGES.map((c) => [c, p.horloges[c]!] as const)} set={setTemps} />}
        </div></details>
      {erreur ? <p role="alert" className="rounded-md bg-[var(--brique)] px-3 py-2 font-bold text-white">{erreur}</p> : null}
      <button className="perle corail w-full !min-h-14 !text-xl max-lg:sticky max-lg:bottom-4 max-lg:z-10" disabled={envoi} aria-busy={envoi}>{envoi ? p.bientot : acces === "SOLO" ? p.ouvrir : acces === "LEVEL" ? p.chercher : p.creer}</button>
    </form>
  );
}
