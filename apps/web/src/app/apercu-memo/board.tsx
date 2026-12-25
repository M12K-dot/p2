"use client";
import { useState } from "react";
import { MemoryAnswer } from "@/components/learning/card-answers";
export function Board({ cards }: { cards: { q: string; a: string }[] }) {
  const four = [cards[0]!, cards[1]!, cards.at(-1)!, cards.at(-4)!], choices = four.map((c, i) => ({ id: `r${i}`, label: c.a })).reverse();
  const parts = four.map((c, i) => ({ id: `p${i}`, label: c.q, choices }));
  const [v, set] = useState<Record<string, string>>(Object.fromEntries(parts.map((p) => [p.id, ""])));
  return <MemoryAnswer parts={parts} values={v} onChange={set} disabled={false} />;
}
