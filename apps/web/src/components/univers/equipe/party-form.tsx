"use client";
import { useMemo, useState, useTransition } from "react";
import { createPartyAction } from "@/app/actions/parties";
import { Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ecoleFr } from "@/i18n/ecole-fr";
import { modesFr as modesComptoir, variantesFr as variantesComptoir } from "@/i18n/comptoir-modes";
import { modesFr as modesCartes, variantesFr as variantesCartes } from "@/i18n/cent-cartes-modes";
import { modesFr as modesSix, variantesFr as variantesSix } from "@/i18n/six-modes";
import { epreuvesFr } from "@/i18n/trois-epreuves";
import { atelierFr } from "@/i18n/atelier";
import { bureauFr } from "@/i18n/bureau-des-ombres";
import { etincelleFr } from "@/i18n/etincelle";
import { royaumeFr } from "@/i18n/royaume";
import { plateauFr } from "@/i18n/plateau";
import { domaineFr } from "@/i18n/domaine";
import { universFr } from "@/i18n/univers";
import { citesFr } from "@/i18n/cites";
import { academieFr } from "@/i18n/univers-academie";
import { selFr } from "@/i18n/univers-selection";
import type { RuleField } from "@/server/univers/catalog";
import { regleDe, varianteDe } from "../ecole-des-jeux/narration";

type Klass = { id: string; name: string; level: string; subjects: { code: string; name: string; chapters: { id: string; title: string }[] }[] };
type Mode = { universe: string; universeName: string; code: string; name: string; rule: string; variants: string[]; teams: 0 | 2; max: number; tunable: RuleField[] };
/** Textes des modes, un paquet par univers. */
const TEXTS: Record<string, { modes: Record<string, { brief: string; steps: readonly string[] }>; variants: Record<string, readonly string[]> }> = { "trois-epreuves": epreuvesFr, "bureau-des-ombres": bureauFr, selection: selFr, "age-de-l-etincelle": etincelleFr, "academie-des-sceaux": academieFr, "royaume-des-regles": royaumeFr, "grand-comptoir": { modes: modesComptoir, variants: variantesComptoir }, "grand-plateau": plateauFr, "cent-cartes": { modes: modesCartes, variants: variantesCartes }, domaine: domaineFr, "six-sur-le-terrain": { modes: modesSix, variants: variantesSix }, "atelier-d-or": atelierFr, "cites-libres": citesFr };
/** Ce que chaque univers dit d'un mode : son but, ses étapes, le nom de ses variantes et de ses réglages. */
const textes = (m: Mode) => { if (m.universe === "ecole-des-jeux") { const x = ecoleFr.modes[m.code]; return { but: x?.intro ?? m.rule, etapes: x?.etapes ?? [], variante: (v: string) => varianteDe(ecoleFr, m.code, v), regle: (k: string) => regleDe(ecoleFr, m.code, k) }; } const t = TEXTS[m.universe] ?? universFr.f, x = t.modes[m.code]; return { but: x?.brief ?? m.rule, etapes: x?.steps ?? [], variante: (v: string) => t.variants[v] ?? [v, ""], regle: (k: string) => k }; };
const box = "flex min-h-11 items-center gap-2 border border-trait px-3 has-checked:border-ndop-700 has-checked:bg-ndop-50";

/** Préparer une partie pour sa classe : le mode, les matières et chapitres, la difficulté, le temps, les équipes. */
export function PartyForm({ classes, modes }: { classes: Klass[]; modes: Mode[] }) {
  const [pending, go] = useTransition(), [error, setError] = useState("");
  const [classId, setClass] = useState(classes[0]!.id), [key, setKey] = useState(`${modes[0]!.universe}/${modes[0]!.code}`), [subjects, setSubjects] = useState<string[]>([]), [chapters, setChapters] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState(1), [variant, setVariant] = useState(""), [short, setShort] = useState(true), [calme, setCalme] = useState(false), [seconds, setSeconds] = useState(150), [split, setSplit] = useState<"libre" | "classes" | "code">("libre"), [rival, setRival] = useState(""), [search, setSearch] = useState(""), [tune, setTune] = useState<Record<string, string>>({}), [rivals, setRivals] = useState(0), [watch, setWatch] = useState(false);
  const c = classes.find((x) => x.id === classId)!, m = modes.find((x) => `${x.universe}/${x.code}` === key)!, open = useMemo(() => c.subjects.filter((s) => subjects.includes(s.code)), [c, subjects]);
  const flip = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]), others = classes.filter((x) => x.id !== classId), t = universFr.f, dit = textes(m);
  const regle = Object.fromEntries(m.tunable.flatMap((f) => { const raw = tune[f.key], n = Number(raw); return raw === undefined || raw === "" || !Number.isFinite(n) || n === f.value ? [] : [[f.key, n]]; }));
  const send = () => go(async () => { setError(""); const r = await createPartyAction({ classId, universe: m.universe, mode: m.code, rivalClassId: m.teams && split === "classes" ? rival || others[0]?.id : null, basket: { subjects, chapters, difficulty }, config: { variant: variant && m.variants.includes(variant) ? variant : m.variants[0], short, seconds, split: m.teams && split !== "libre" ? "classes" : "libre", tune: regle, rivals: rivals as 0 | 1 | 2 | 3, watch, ...(m.universe === "cent-cartes" && calme ? { calme } : {}) } }).catch(() => undefined); if (r?.error) setError(r.error); });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Classe" htmlFor="pc"><Select id="pc" value={classId} onChange={(e) => { setClass(e.target.value); setSubjects([]); setChapters([]); }}>{classes.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.level})</option>)}</Select></Field>
        <Field label="Mode de jeu" htmlFor="pm"><Select id="pm" value={key} onChange={(e) => { setKey(e.target.value); setVariant(""); setTune({}); }}>{[...new Set(modes.map((x) => x.universeName))].map((u) => <optgroup key={u} label={u}>{modes.filter((x) => x.universeName === u).map((x) => <option key={x.code} value={`${x.universe}/${x.code}`}>{x.name}</option>)}</optgroup>)}</Select></Field>
      </div>
      <p className="max-w-prose text-encre-2">{dit.but} {dit.etapes.join(" ")} Jusqu'à {m.max} élève{m.max > 1 ? "s" : ""} dans une même partie.</p>
      <fieldset><legend className="mb-2 text-sm font-semibold text-encre-2">Matières (aucune cochée : toutes celles de la classe)</legend>
        <div className="flex flex-wrap gap-2">{c.subjects.map((s) => <label key={s.code} className={box}><input type="checkbox" checked={subjects.includes(s.code)} onChange={() => { const n = flip(subjects, s.code); setSubjects(n); setChapters(chapters.filter((x) => c.subjects.some((y) => n.includes(y.code) && y.chapters.some((k) => k.id === x)))); }} className="size-4 accent-ndop-700" />{s.name}</label>)}</div></fieldset>
      {open.length ? <details><summary className="min-h-11 cursor-pointer py-2 font-semibold text-ndop-700">Choisir des chapitres ({chapters.length || "tous"})</summary>
        <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Chercher un chapitre" aria-label="Chercher un chapitre" className="mb-2 max-w-sm" />
        <div className="max-h-72 space-y-1 overflow-y-auto">{open.flatMap((s) => s.chapters.filter((k) => k.title.toLowerCase().includes(search.toLowerCase())).map((k) => <label key={k.id} className={box}><input type="checkbox" checked={chapters.includes(k.id)} onChange={() => setChapters(flip(chapters, k.id))} className="size-4 accent-ndop-700" /><span>{k.title}<span className="ml-2 text-sm text-encre-3">{s.name}</span></span></label>))}</div></details> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Difficulté" htmlFor="pd"><Select id="pd" value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value))}>{["Facile", "Moyenne", "Difficile"].map((x, i) => <option key={x} value={i + 1}>{x}</option>)}</Select></Field>
        <Field label="Temps par manche" htmlFor="ps"><Select id="ps" value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>{([0, 90, 150, 240] as const).map((x) => <option key={x} value={x}>{t.prep.clocks[x]}</option>)}</Select></Field>
        <Field label="Durée" htmlFor="pl"><Select id="pl" value={short ? "c" : "l"} onChange={(e) => setShort(e.target.value === "c")}><option value="c">Courte</option><option value="l">Complète</option></Select></Field>
        <Field label="Variante" htmlFor="pv"><Select id="pv" value={variant || m.variants[0]} onChange={(e) => setVariant(e.target.value)}>{m.variants.map((v) => <option key={v} value={v}>{dit.variante(v)[0]}</option>)}</Select></Field>
      </div>
      <p className="text-sm text-encre-3">{dit.variante(variant || m.variants[0]!)[1]}</p>
      {m.universe === "cent-cartes" ? <label className={box}><input type="checkbox" checked={calme} onChange={() => setCalme(!calme)} className="size-4 accent-ndop-700" />Partie posée : plus de temps pour regarder, et la vitesse ne compte pas</label> : null}
      {m.teams ? <fieldset className="space-y-2"><legend className="mb-1 text-sm font-semibold text-encre-2">Équipes</legend>
        <label className={box}><input type="radio" name="eq" checked={split === "libre"} onChange={() => setSplit("libre")} className="accent-ndop-700" />Deux équipes dans la classe</label>
        {others.length ? <label className={box}><input type="radio" name="eq" checked={split === "classes"} onChange={() => setSplit("classes")} className="accent-ndop-700" />Contre une autre de mes classes{split === "classes" ? <Select aria-label="Autre classe" value={rival || others[0]!.id} onChange={(e) => setRival(e.target.value)} className="!h-10 max-w-56">{others.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select> : null}</label> : null}
        <label className={box}><input type="radio" name="eq" checked={split === "code"} onChange={() => setSplit("code")} className="accent-ndop-700" />Contre la classe d'un collègue, qui entre avec un code</label></fieldset> : null}
      {m.tunable.length ? <details><summary className="min-h-11 cursor-pointer py-2 font-semibold text-ndop-700">Adapter les règles à ma classe{Object.keys(regle).length ? ` (${Object.keys(regle).length} changée${Object.keys(regle).length > 1 ? "s" : ""})` : ""}</summary>
        <p className="mb-3 max-w-prose text-sm text-encre-2">Ces réglages ne valent que pour cette partie. Une partie aux règles changées ne compte pas dans le classement de saison.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {m.tunable.map((f) => <Field key={`${key}${f.key}`} label={dit.regle(f.key)} htmlFor={`rg-${f.key}`} hint={`De ${(f.min ?? 0).toLocaleString("fr")} à ${(f.max ?? 0).toLocaleString("fr")}`}><Input id={`rg-${f.key}`} type="number" min={f.min ?? undefined} max={f.max ?? undefined} step={f.whole ? 1 : "any"} value={tune[f.key] ?? String(f.value)} onChange={(e) => setTune({ ...tune, [f.key]: e.target.value })} /></Field>)}
          <Field label="Force des guerriers de l'arène" htmlFor="pr"><Select id="pr" value={rivals} onChange={(e) => setRivals(Number(e.target.value))}>{ecoleFr.prep.rivalsLevels.map((x, i) => <option key={x} value={i}>{x}</option>)}</Select></Field>
        </div>
        <label className={`${box} mt-4`}><input type="checkbox" checked={watch} onChange={() => setWatch(!watch)} className="size-4 accent-ndop-700" />Les élèves de la classe qui n'ont pas de place peuvent regarder</label></details> : null}
      {error ? <Alert tone="erreur">{error}</Alert> : null}
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>{pending ? "Ouverture" : "Ouvrir la partie"}</Button>
    </form>
  );
}
