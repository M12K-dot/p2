// TEMPORAIRE : aperçu sans compte, jamais fusionné dans main.
import { notFound } from "next/navigation";
import { FlashDeck } from "@/components/memo/flash-deck";
import { memoSkill } from "@/server/memo/service";
import { Board } from "./board";
export const dynamic = "force-dynamic";
export default function P() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const cards = (["divisibilite", "somme-produit", "trigo-rapport", "quantite-mouvement"] as const).flatMap((k) => memoSkill(k, "fr", true).cards);
  const b = memoSkill("trigo-rapport", "fr").cards.concat(memoSkill("quantite-mouvement", "fr").cards.slice(-3));
  return <main className="mx-auto max-w-3xl space-y-8 p-4"><FlashDeck userId="apercu" cards={cards} /><Board cards={b.map((c) => ({ q: c.q, a: c.a }))} /></main>;
}
