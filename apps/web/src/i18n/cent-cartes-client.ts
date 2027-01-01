"use client";
import { cartesEn, cartesFr } from "./cent-cartes";
import { useLocale } from "./client";

/** Textes des Cent Cartes, chargés avec ses pages seulement. */
export const useC = () => (useLocale() === "en" ? cartesEn : cartesFr);
