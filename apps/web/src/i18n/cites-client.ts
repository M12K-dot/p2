"use client";
import { useLocale } from "./client";
import { citesEn, citesFr } from "./cites";

/** Textes des Cités Libres, chargés avec leurs pages seulement. */
export const useC = () => (useLocale() === "en" ? citesEn : citesFr);
