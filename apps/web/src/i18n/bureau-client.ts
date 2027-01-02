"use client";
import { bureauEn, bureauFr } from "./bureau-des-ombres";
import { useLocale } from "./client";

/** Textes du Bureau des Ombres, chargés avec ses pages seulement. */
export const useB = () => (useLocale() === "en" ? bureauEn : bureauFr);
