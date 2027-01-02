import "server-only";
import { cartesEn, cartesFr } from "./cent-cartes";
import { getLocale } from "./server";

export async function getC() { const locale = await getLocale(); return { locale, g: locale === "en" ? cartesEn : cartesFr }; }
