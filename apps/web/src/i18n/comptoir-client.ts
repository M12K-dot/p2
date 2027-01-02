"use client";
import { useLocale } from "./client";
import { comptoirEn, comptoirFr } from "./comptoir";

/** Textes du Grand Comptoir, chargés avec ses pages seulement. */
export const useG = () => (useLocale() === "en" ? comptoirEn : comptoirFr);
