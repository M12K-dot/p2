"use client";
import { useLocale } from "@/i18n/client";
import { selEn, selFr } from "@/i18n/univers-selection";

export const useS = () => (useLocale() === "en" ? selEn : selFr);
