import "server-only";
import { atelierFr } from "./atelier";
import { atelierEn } from "./atelier-en";
import { getLocale } from "./server";

export async function getA() { const locale = await getLocale(); return { locale, t: locale === "en" ? atelierEn : atelierFr }; }
