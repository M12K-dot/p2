import "server-only";
import { plateauEn, plateauFr } from "./plateau";
import { getLocale } from "./server";

export async function getP() { const locale = await getLocale(); return { locale, p: locale === "en" ? plateauEn : plateauFr }; }
