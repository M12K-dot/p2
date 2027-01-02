"use client";
import { useLocale } from "./client";
import { domaineEn, domaineFr } from "./domaine";

/** Textes du Domaine : à part, pour que les autres univers ne les portent pas. */
export const useD = () => (useLocale() === "en" ? domaineEn : domaineFr);
