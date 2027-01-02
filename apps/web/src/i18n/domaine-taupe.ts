/** Textes de La Taupe ajoutés avec les votes du bilan et la taupe démasquée. L'anglais fournit les mêmes clés. */
import { typographie } from "./typographie";

const s = (n: number) => (n > 1 ? "s" : "");
const fr = typographie({
  slow: "Ralentir une galerie", slowHint: "On te connaît : le gardien ne t'écoute plus. Cette galerie n'avancera que de moitié, et tout le monde verra que c'est toi.",
  found: "On sait que tu es la taupe. Tu peux encore ralentir une galerie.", leakHint: (d: string) => `Tu as l'air de creuser comme les autres. La galerie est scellée, jusqu'à ${d} de tunnel s'y effondre, et on saura qui s'y trouvait.`,
  busy: "Le gardien ne t'écoute pas deux manches de suite. Creuse en attendant.",
  title: "Les conseils", after: (n: number) => `Après la manche ${n}`, against: (b: string, me: boolean, who: string) => `${who} contre ${me ? "toi" : b}`, blank: (who: string) => `${who} sans avis`,
  seen: (me: boolean, n: number, all: number) => (n ? `${me ? "Tu étais" : "Présence"} dans ${n} galerie${s(n)} scellée${s(n)} sur ${all}.` : `Aucune galerie scellée ${me ? "ne t'accusait" : "en cause"}.`),
  saw: (who: string, me: boolean) => `${me ? "Tu avais" : `${who} avait`} vu la taupe renseigner.`, and: " et ", you: "toi", votes: (n: number, c: number) => `Tu as reçu ${n} voix en ${c} conseil${s(c)}.`, noVote: "Personne n'a voté contre toi.",
  mole: (me: boolean, b: string) => (me ? "Le conseil t'a trouvé." : `Le conseil trouve la taupe : ${b}.`), innocent: (me: boolean, b: string) => (me ? "Le conseil t'envoie au salon, à tort." : `Le conseil envoie ${b} au salon, à tort.`), split: "Le conseil ne désigne personne.",
  /** Le sous-titre de la fin, pour l'élève taupe. */ sealed: (two: boolean) => `Le tunnel n'est pas fini : ${two ? "vous avez" : "tu as"} bien joué.`, dug: (two: boolean) => `Le tunnel va jusqu'au bout : le groupe ${two ? "vous" : "t'"}${two ? " " : ""}a échappé.`,
});
const en: typeof fr = {
  slow: "Slow a gallery down", slowHint: "They know who you are: the keeper won't listen any more. This gallery will only move half as far, and everyone will see it's you.",
  found: "They know you are the mole. You can still slow a gallery down.", leakHint: (d) => `You look as if you're digging like the others. The gallery is sealed, up to ${d} of tunnel caves in, and everyone will know who was there.`,
  busy: "The keeper won't listen to you two rounds in a row. Dig while you wait.",
  title: "The councils", after: (n) => `After round ${n}`, against: (b, me, who) => `${who} against ${me ? "you" : b}`, blank: (who) => `${who} undecided`,
  seen: (me, n, all) => (n ? `${me ? "You were" : "Present"} in ${n} of ${all} sealed galler${all === 1 ? "y" : "ies"}.` : `No sealed gallery pointed to ${me ? "you" : "them"}.`),
  saw: (who, me) => `${me ? "You" : who} had seen the mole tip off the keeper.`, and: " and ", you: "you", votes: (n, c) => `You got ${n} vote${n === 1 ? "" : "s"} over ${c} council${c === 1 ? "" : "s"}.`, noVote: "Nobody voted against you.",
  mole: (me, b) => (me ? "The council found you." : `The council finds the mole: ${b}.`), innocent: (me, b) => (me ? "The council wrongly sends you to the lounge." : `The council wrongly sends ${b} to the lounge.`), split: "The council names nobody.",
  sealed: (two) => `The tunnel isn't finished: ${two ? "you both" : "you"} played it well.`, dug: (two) => `The tunnel goes all the way: the group got past ${two ? "you both" : "you"}.`,
};
/** Ce que lit l'élève taupe sous le grand titre ; `null` pour tous les autres. */
export const finTaupe = (lang: string, reason: string, w: { mole: boolean; moles: number }): string | null => (!w.mole ? null : reason === "tunnel-scelle" ? taupeTexte(lang).sealed(w.moles > 1) : reason === "tunnel-fini" ? taupeTexte(lang).dug(w.moles > 1) : null);
export const taupeTexte = (lang: string): typeof fr => (lang === "en" ? en : fr);
