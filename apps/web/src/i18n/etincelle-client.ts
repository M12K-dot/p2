"use client";
import { useLocale } from "./client";
import { etincelleEn, etincelleFr } from "./etincelle";

/** Textes de L'Âge de l'Étincelle : à part, pour que les autres univers ne les portent pas. */
export const useE = () => (useLocale() === "en" ? etincelleEn : etincelleFr);
