"use client";
import { atelierFr } from "./atelier";
import { atelierEn } from "./atelier-en";
import { useLocale } from "./client";

/** Textes de L'Atelier d'Or, chargés avec ses pages seulement. */
export const useA = () => (useLocale() === "en" ? atelierEn : atelierFr);
