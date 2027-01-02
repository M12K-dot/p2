"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Lue = { lu: string; en?: true };
/** Ce qu'une voix lit mal, écrit en mots. */
const DIT: readonly (readonly [RegExp, string, string])[] = [
  [/→/g, ", ", ", "], [/²/g, " au carré ", " squared "], [/³/g, " au cube ", " cubed "], [/√/g, " racine de ", " square root of "], [/×/g, " fois ", " times "], [/÷/g, " divisé par ", " divided by "], [/(\d)\s*\/\s*(\d)/g, "$1 sur $2", "$1 over $2"],
  [/[−–]\s?(?=[\d(a-z])/g, " moins ", " minus "], [/≤/g, " inférieur ou égal à ", " less than or equal to "], [/≥/g, " supérieur ou égal à ", " greater than or equal to "], [/</g, " inférieur à ", " less than "], [/>/g, " supérieur à ", " greater than "], [/=/g, " égale ", " equals "], [/\+/g, " plus ", " plus "], [/°C/g, " degrés Celsius", " degrees Celsius"], [/%/g, " pour cent", " per cent"],
];
export const aDire = (t: string, en: boolean) => DIT.reduce((s, [de, fr, an]) => s.replace(de, en ? an : fr), t).replace(/\s+/g, " ").trim();
const choisis = (l: readonly SpeechSynthesisVoice[], en: boolean) => { const c = l.filter((v) => v.lang.toLowerCase().startsWith(en ? "en" : "fr")); return c.find((v) => v.localService) ?? c[0] ?? null; };

/**
 * La voix de Tala : celle du téléphone, sans aucun service extérieur. `dispo` devient faux quand l'appareil n'a
 * pas de voix pour la langue lue, ou qu'elle échoue : le texte prend alors sa place.
 */
export function useVoix(lues: readonly Lue[] | null, cle: string, o: { muet: boolean; anglais: boolean; baisse: (oui: boolean) => void }) {
  const [dispo, setDispo] = useState(true), [lit, setLit] = useState(false), v = useRef({ lues, o }), tour = useRef(0); v.current = { lues, o };
  const arrete = useCallback(() => { tour.current++; try { window.speechSynthesis?.cancel(); } catch { /* rien ne lisait */ } setLit(false); v.current.o.baisse(false); }, []);
  const lis = useCallback(async () => {
    const s = window.speechSynthesis, l = v.current.lues; if (!l) return; if (!s || typeof SpeechSynthesisUtterance === "undefined") { setDispo(false); return; }
    const moi = ++tour.current; s.cancel(); let voix = s.getVoices(); for (let i = 0; i < 10 && !voix.length; i++) { await new Promise((r) => setTimeout(r, 120)); voix = s.getVoices(); } if (moi !== tour.current) return;
    const choix = l.map((x) => choisis(voix, x.en ?? v.current.o.anglais)); if (choix.some((c) => !c)) { setDispo(false); return; }
    setLit(true); v.current.o.baisse(true);
    l.forEach((x, i) => {
      const en = x.en ?? v.current.o.anglais, u = new SpeechSynthesisUtterance(aDire(x.lu, en)), fini = () => { if (moi === tour.current && i === l.length - 1) { setLit(false); v.current.o.baisse(false); } };
      u.voice = choix[i]!; u.lang = choix[i]!.lang; u.rate = 0.92; u.onend = fini; u.onerror = (e) => { if (moi !== tour.current || e.error === "canceled" || e.error === "interrupted") return; setDispo(false); setLit(false); v.current.o.baisse(false); }; s.speak(u);
    });
  }, []);
  // une nouvelle lecture se dit toute seule, sauf si l'élève a demandé le silence
  useEffect(() => { if (!lues) return; if (!v.current.o.muet) void lis(); return arrete; }, [cle, lues === null, lis, arrete]); // eslint-disable-line react-hooks/exhaustive-deps
  return { dispo, lit, lis: () => void lis(), arrete };
}
