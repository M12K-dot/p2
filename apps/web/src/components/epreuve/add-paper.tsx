"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { addPaperAction } from "@/app/actions/epreuve";
import { Alert, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { DoubtfulLines, type Doubtful } from "@/components/epreuve/doubtful-lines";
import { Icon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { ReadFailure, readPaper, type Progress } from "@/lib/lire-epreuve";

const KEYS = ["x^2", "x^3", "^( )", "√", "×", "÷", "π", "≤", "≥", "≠", "∈", "ℝ", "→", "°", "Ω", "Δ", "( )/( )"] as const;
const MAX = 40_000;
type Source = "TEXT" | "PDF" | "PHOTO";
type Subject = "MATH" | "PHYSICS" | "CHEMISTRY" | "PCT";

/** Dépôt d'une épreuve : le texte est tapé, collé, ou lu sur l'appareil, puis relu par l'élève avant d'être envoyé. */
export function AddPaper({ userId, subjects, lang }: { userId: string; subjects: Subject[]; lang: "fr" | "en" }) {
  const all = useT().epreuve, t = all.add, router = useRouter();
  const [subject, setSubject] = useState<Subject>(subjects[0]!), [title, setTitle] = useState(""), [text, setText] = useState(""), [source, setSource] = useState<Source>("TEXT"), [open, setOpen] = useState(false);
  const [picture, setPicture] = useState<string | null>(null), [progress, setProgress] = useState<Progress | null>(null), [error, setError] = useState<string | null>(null), [pending, start] = useTransition();
  const [doubts, setDoubts] = useState<Doubtful[]>([]);
  const area = useRef<HTMLTextAreaElement>(null), key = `p2.epreuve.brouillon.${userId}`, reading = progress !== null;

  // le brouillon reste sur l'appareil : une coupure de réseau ne fait pas perdre ce qui a été tapé
  useEffect(() => { try { const d = localStorage.getItem(key); if (d) { setText(d); setOpen(true); } } catch { /* mémoire bloquée */ } }, [key]);
  useEffect(() => { if (!open) return; const id = setTimeout(() => { try { if (text) localStorage.setItem(key, text); else localStorage.removeItem(key); } catch { /* mémoire bloquée */ } }, 400); return () => clearTimeout(id); }, [text, open, key]);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture); }, [picture]);

  const read = async (f: File | undefined) => {
    if (!f || reading) return;
    setError(null); setDoubts([]); setProgress({ kind: "loading" });
    try {
      const r = await readPaper(f, lang, setProgress);
      const lu = r.text.slice(0, MAX), lignes = new Set(lu.split("\n"));
      setText(lu); setSource(r.source); setDoubts(r.doubts.map((d, id) => ({ ...d, line: d.line.trim(), id })).filter((d) => lignes.has(d.line))); setOpen(true); setPicture(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
      if (!title) setTitle(f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").slice(0, 80));
      requestAnimationFrame(() => area.current?.scrollIntoView({ block: "center" }));
    } catch (e) { setError(t.errors[e instanceof ReadFailure ? e.why : "failed"]); setOpen(true); }
    finally { setProgress(null); }
  };
  const insert = (k: string) => {
    const a = area.current; if (!a) return;
    const i = a.selectionStart, j = a.selectionEnd, next = `${text.slice(0, i)}${k}${text.slice(j)}`; if (next.length > MAX) return;
    setText(next);
    const hole = k.indexOf(" "), at = i + (hole < 0 ? k.length : hole);
    requestAnimationFrame(() => { a.focus(); a.setSelectionRange(at, hole < 0 ? at : at + 1); });
  };
  // la correction d'une ligne douteuse remplace la même ligne dans le texte complet
  const fix = (id: number, from: string, to: string) => {
    setDoubts((l) => l.map((d) => (d.id === id ? { ...d, line: to } : d)));
    setText((x) => { const l = x.split("\n"), i = l.indexOf(from); if (i < 0) return x; l[i] = to; return l.join("\n").slice(0, MAX); });
  };
  const settle = (id: number) => setDoubts((l) => l.filter((d) => d.id !== id));
  // une ligne reprise à la main dans le texte n'est plus à vérifier
  const retype = (v: string) => { setText(v); const l = new Set(v.split("\n")); setDoubts((d) => (d.some((x) => !l.has(x.line)) ? d.filter((x) => l.has(x.line)) : d)); };
  const send = () => { setError(null); start(async () => {
    try {
      const r = await addPaperAction({ title, subject, source, text });
      if (!r.ok) { setError(r.error); return; }
      try { localStorage.removeItem(key); } catch { /* mémoire bloquée */ }
      router.push(`/eleve/epreuve/${r.id}`);
    } catch { setError(t.errors.network); }
  }); };

  const pick = "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-ndop-700 bg-white px-4 py-2 font-bold text-ndop-700 hover:bg-ndop-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-soleil-500";
  return (
    <Card className="space-y-5 sm:p-6">
      <h2 className="text-2xl font-bold">{t.title}</h2>
      {subjects.length > 1 ? (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-encre-2">{t.subject}</legend>
          <div className="flex flex-wrap gap-2">{subjects.map((m) => (
            <button key={m} type="button" aria-pressed={m === subject} onClick={() => setSubject(m)} className={cn("min-h-11 rounded-xl border-2 px-4 font-semibold", m === subject ? "border-ndop-700 bg-ndop-700 text-white" : "border-encre-3/80 bg-white hover:border-ndop-700")}>{all.subjects[m]}</button>
          ))}</div>
        </fieldset>
      ) : null}
      <fieldset disabled={reading || pending}>
        <legend className="mb-1.5 text-sm font-semibold text-encre-2">{t.how}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          <button type="button" className={pick} onClick={() => { setOpen(true); requestAnimationFrame(() => area.current?.focus()); }}><Icon name="exercices" size={24} />{t.type}</button>
          <label className={pick}><Icon name="mission" size={24} />{t.pdf}<input type="file" accept="application/pdf,.pdf" className="sr-only" data-pdf onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <label className={pick}><Icon name="indice" size={24} />{t.photo}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" data-photo onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} /></label>
        </div>
        <p className="mt-2 text-sm text-encre-2">{t.private}</p>
      </fieldset>
      {progress ? <Alert title={t.reading}>{progress.kind === "loading" ? t.loading : t.page(progress.page, progress.pages)}</Alert> : null}
      {error ? <Alert tone="attention">{error}</Alert> : null}
      {open ? (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
          {source !== "TEXT" ? <Alert tone="attention" title={t.check}>{source === "PDF" ? t.checkPdf : t.checkPhoto}</Alert> : null}
          <DoubtfulLines lines={doubts} onChange={fix} onDone={settle} />
          <div className={cn("grid gap-4", picture && "lg:grid-cols-2")}>
            {/* aperçu local d'une photo choisie par l'élève : next/image n'a rien à optimiser ici */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {picture ? <a href={picture} target="_blank" rel="noopener" className="block max-h-[70vh] overflow-auto rounded-xl border border-trait lg:sticky lg:top-20"><img src={picture} alt={t.picture} className="w-full" /></a> : null}
            <div className="space-y-2">
              <label htmlFor="epreuve-texte" className="block text-sm font-semibold text-encre-2">{t.text}</label>
              <div role="group" aria-label={t.keys} className="flex flex-wrap gap-1.5">{KEYS.map((k) => <button key={k} type="button" onClick={() => insert(k === "x^2" ? "^2" : k === "x^3" ? "^3" : k)} className="min-h-11 min-w-11 rounded-lg border border-encre-3/60 bg-white px-2.5 font-semibold hover:border-ndop-700 hover:bg-ndop-50">{k === "x^2" ? "x²" : k === "x^3" ? "x³" : k === "^( )" ? "xⁿ" : k === "( )/( )" ? "a/b" : k}</button>)}</div>
              <textarea id="epreuve-texte" ref={area} data-texte value={text} onChange={(e) => retype(e.target.value)} placeholder={t.placeholder} rows={16} maxLength={MAX} spellCheck={false} disabled={pending} aria-describedby="epreuve-aide"
                className="w-full rounded-xl border-2 border-encre-3/80 bg-white p-4 text-base leading-relaxed focus:border-ndop-500 focus:outline-none" />
              <div id="epreuve-aide" className="flex flex-wrap justify-between gap-x-4 text-sm text-encre-3"><p className="max-w-prose">{t.hint}</p><p className="tabular-nums">{t.count(text.length)}</p></div>
            </div>
          </div>
          <Field label={t.name} htmlFor="epreuve-nom"><Input id="epreuve-nom" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t.namePlaceholder} disabled={pending} /></Field>
          {doubts.length ? <p className="text-sm font-semibold text-encre-2">{t.doubt.left(doubts.length)}</p> : null}
          <Button size="lg" data-decouper disabled={pending || reading || !text.trim()} aria-busy={pending} className="max-sm:w-full">{pending ? t.sending : t.send}</Button>
        </form>
      ) : null}
    </Card>
  );
}
