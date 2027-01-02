"use client";
import { useLocale } from "./client";
import { plateauEn, plateauFr } from "./plateau";

/** Textes du Grand Plateau, chargés avec ses pages seulement. */
export const useP = () => (useLocale() === "en" ? plateauEn : plateauFr);
