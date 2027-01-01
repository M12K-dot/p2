"use client";
import { useLocale } from "./client";
import { royaumeEn, royaumeFr } from "./royaume";

/** Textes du Royaume des Règles, chargés avec ses pages seulement. */
export const useR = () => (useLocale() === "en" ? royaumeEn : royaumeFr);
