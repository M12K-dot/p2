"use client";
import { useLocale } from "./client";
import { universEn, universFr } from "./univers";

/** Textes des univers : à part, pour ne pas les faire porter à toutes les autres pages. */
export const useU = () => (useLocale() === "en" ? universEn : universFr);
