"use client";
import { useLocale } from "./client";
import { academieEn, academieFr } from "./univers-academie";

export const useA = () => (useLocale() === "en" ? academieEn : academieFr);
