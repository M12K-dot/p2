import "server-only";
import { citesEn, citesFr } from "./cites";
import { getLocale } from "./server";

export async function getC() { const locale = await getLocale(); return { locale, p: locale === "en" ? citesEn : citesFr }; }
