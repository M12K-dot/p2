"use client";
import { useLocale } from "./client";
import { sixEn, sixFr } from "./six";

/** Textes de Six sur le Terrain, chargés avec ses pages seulement. */
export const useSix = () => (useLocale() === "en" ? sixEn : sixFr);
