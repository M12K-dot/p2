"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { createMatchAction } from "@/app/actions/univers";
import { useSix } from "@/i18n/six-client";
import type { SubjectChoice } from "@/server/univers/catalog";
import { useAmbiance } from "./ambiance";

type Acces = "SOLO" | "LEVEL" | "CODE";
const HORLOGES = [0, 90, 150, 240] as const;
function Case({ type = "radio", nom, on, set, titre, aide }: { type?: "radio" | "checkbox"; nom: string; on: boolean; set: () => void; titre: string; aide?: string }) {
  return <label className="case-h"><input type={type} name={nom} checked={on} onChange={set} /><span aria-hidden className="rond" /><span className="leading-snug"><b>{titre}</b>{aide ? <span className="block text-sm">{aide}</span> : null}</span></label>;
}
function Ligne({ legende, nom, val, options, set }: { legende: string; nom: string; val: number; options: (readonly [number, string])[]; set: (x: number) => void }) {
  return <fieldset><legend className="mb-1.5 text-lg">{legende}</legend><div className="rang-h">{options.map(([x, t]) => <label key={x}><input type="radio" name={nom} checked={val === x} onChange={() => set(x)} className="absolute inset-0 size-full cursor-pointer opacity-0" />{t}</label>)}</div></fieldset>;
}
const Pastille = ({ on, set, children }: { on: boolean; set: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} onClick={set} className="max-w-full !flex-initial !px-4">{children}</button>;

/** Préparer un match. Tout est déjà réglé : un seul toucher suffit. */
export function Preparer({ mode, niveau, matieres, variantes }: { mode: string; niveau: string; matieres: SubjectChoice[]; variantes: string[] }) {
  const g = useSix(), p = g.prep, a = useAmbiance(), router = useRouter(), [envoi, go] = useTransition();
  const [acces, setAcces] = useState<Acces>("SOLO"), [codes, setCodes] = useState<string[]>([]), [chapitres, setChapitres] = useState<string[]>([]), [variante, setVariante] = useState(variantes[0]!), [dur, setDur] = useState(1), [courte, setCourte] = useState(false), [temps, setTemps] = useState<number>(150), [erreur, setErreur] = useState("");
  if (!matieres.length) return <p className="panneau p-6 font-bold">{p.aucuneQuestion}</p>;
  const bascule = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), prises = matieres.filter((s) => codes.includes(s.code));
  const matiere = (c: string) => { const n = bascule(codes, c); setCodes(n); setChapitres(chapitres.filter((x) => matieres.some((s) => n.includes(s.code) && s.chapters.some((k) => k.id === x)))); };
  const ouvre = () => go(async () => {
    setErreur(""); a.play("sifflet");
    const r = await createMatchAction({ universe: "six-sur-le-terrain", mode, access: acces, basket: { subjects: codes, chapters: chapitres, difficulty: dur }, config: { variant: variante, short: courte, seconds: acces === "SOLO" ? 0 : temps, split: "libre" } }).catch(() => null);
    if (!r) setErreur(g.jeu.perdu); else if (r.ok) router.push(`/univers/partie/${r.id}`); else setErreur(r.error);
  });
  return (
    <form id="jouer" className="panneau scroll-mt-4 px-5 py-6 sm:px-8" onSubmit={(e) => { e.preventDefault(); ouvre(); }}>
      <h2 className="text-4xl">{p.titre}</h2>
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <fieldset className="space-y-2"><legend className="mb-1.5 text-lg">{p.qui}</legend>
          <Case nom="acces" on={acces === "SOLO"} set={() => setAcces("SOLO")} titre={p.seul} aide={p.seulAide} /><Case nom="acces" on={acces === "LEVEL"} set={() => setAcces("LEVEL")} titre={p.niveau} aide={p.niveauAide(niveau)} /><Case nom="acces" on={acces === "CODE"} set={() => setAcces("CODE")} titre={p.code} aide={p.codeAide} />
          <p className="text-sm">{p.places}</p></fieldset>
        <div className="space-y-6">
          <fieldset><legend className="mb-1.5 text-lg">{p.matieres}</legend>
            <div className="rang-h"><Pastille on={!codes.length} set={() => { setCodes([]); setChapitres([]); }}>{p.toutes}</Pastille>{matieres.map((s) => <Pastille key={s.code} on={codes.includes(s.code)} set={() => matiere(s.code)}>{s.name}</Pastille>)}</div>
            {prises.length ? <details className="mt-2"><summary className="lien-h cursor-pointer">{p.choisirChapitres}</summary><p className="text-sm">{p.chapitres(chapitres.length)}</p><div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">{prises.map((s) => <div key={s.code} className="space-y-1.5"><p className="pt-1 font-bold">{s.name}</p>{s.chapters.map((c) => <Case key={c.id} type="checkbox" nom={c.id} on={chapitres.includes(c.id)} set={() => setChapitres(bascule(chapitres, c.id))} titre={c.title} />)}</div>)}</div></details> : null}
          </fieldset>
          <details className="border-t-2 border-[var(--color-trait)] pt-1"><summary className="lien-h cursor-pointer">{p.plus}</summary><p className="text-sm">{g.variantes[variante]?.[0]}, {p.niveaux[dur - 1]}, {(courte ? p.courte : p.longue).toLowerCase()}</p>
            <div className="mt-4 space-y-5">
              <fieldset className="space-y-2"><legend className="mb-1.5 text-lg">{p.variante}</legend>{variantes.map((x) => <Case key={x} nom="variante" on={variante === x} set={() => setVariante(x)} titre={g.variantes[x]?.[0] ?? x} aide={g.variantes[x]?.[1]} />)}</fieldset>
              <Ligne legende={p.difficulte} nom="difficulte" val={dur} options={p.niveaux.map((x, i) => [i + 1, x] as const)} set={setDur} />
              <Ligne legende={p.duree} nom="duree" val={courte ? 1 : 0} options={[[0, p.longue], [1, p.courte]]} set={(x) => setCourte(x === 1)} />
              {acces === "SOLO" ? null : <Ligne legende={p.horloge} nom="horloge" val={temps} options={HORLOGES.map((c) => [c, p.horloges[c]!] as const)} set={setTemps} />}
            </div></details>
        </div>
      </div>
      {erreur ? <p role="alert" className="mt-5 bg-[var(--prune)] px-3 py-2 font-bold text-white">{erreur}</p> : null}
      <button className="coup fort !mt-6 w-full !min-h-14 !text-2xl max-lg:sticky max-lg:bottom-3 max-lg:z-10 lg:w-auto lg:min-w-80" disabled={envoi} aria-busy={envoi}>{envoi ? p.bientot : acces === "SOLO" ? p.jouer : acces === "LEVEL" ? p.chercher : p.creer}</button>
    </form>
  );
}
