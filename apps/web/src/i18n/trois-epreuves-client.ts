"use client";
import { useLocale } from "./client";
import { epreuvesEn, epreuvesFr } from "./trois-epreuves";
/** Textes des Trois Épreuves : à part, pour ne pas les faire porter aux autres univers. */
export const useE = () => (useLocale() === "en" ? epreuvesEn : epreuvesFr);
