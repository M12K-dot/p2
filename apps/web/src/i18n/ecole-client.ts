"use client";
import { useLocale } from "./client";
import { ecoleEn, ecoleFr } from "./ecole";

/** Textes du lycée : à part, pour ne pas les faire porter aux autres pages. */
export const useE = () => (useLocale() === "en" ? ecoleEn : ecoleFr);
