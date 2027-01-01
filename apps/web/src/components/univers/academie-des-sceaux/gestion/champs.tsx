import { Field, Input, Select } from "@/components/ui/field";

const box = "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-trait px-3 py-1.5 leading-tight";
export const Cases = ({ name, list, on = [] }: { name: string; list: { id: string; name: string }[]; on?: readonly string[] }) => <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{list.map((x) => <label key={x.id} className={box}><input type="checkbox" name={name} value={x.id} defaultChecked={on.includes(x.id)} className="size-5 shrink-0 accent-ndop-700" />{x.name}</label>)}</div>;
/** Ce qu'il faut pour ouvrir n'importe quelle campagne : nom, durée, départ, colonies, matières. */
export function Commun({ subjects, jours = 14, colonies = 4 }: { subjects: { code: string; name: string }[]; jours?: number; colonies?: number }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Nom de la campagne" htmlFor="b-nom" hint="Les élèves le voient."><Input id="b-nom" name="name" required minLength={2} maxLength={60} /></Field>
        <Field label="Durée, en jours" htmlFor="b-jours" hint="De 3 à 120"><Input id="b-jours" name="jours" type="number" min={3} max={120} defaultValue={jours} required /></Field>
        <Field label="Premier jour (facultatif)" htmlFor="b-debut" hint="Vide : aujourd'hui"><Input id="b-debut" name="debut" type="date" /></Field>
        <Field label="Nombre de colonies" htmlFor="b-colonies" hint="De 2 à 10"><Input id="b-colonies" name="colonies" type="number" min={2} max={10} defaultValue={colonies} required /></Field>
        <Field label="Difficulté des questions" htmlFor="b-diff"><Select id="b-diff" name="difficulte" defaultValue="1"><option value="1">Facile</option><option value="2">Moyen</option><option value="3">Difficile</option></Select></Field>
      </div>
      <fieldset><legend className="mb-1.5 text-sm font-semibold text-encre-2">Matières <span className="font-normal text-encre-3">(aucune cochée : toutes)</span></legend><Cases name="matiere" list={subjects.map((s) => ({ id: s.code, name: s.name }))} /></fieldset>
    </>
  );
}
