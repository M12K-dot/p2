import "server-only";
import { getLocale } from "./server";
import { epreuvesEn, epreuvesFr } from "./trois-epreuves";
import { universEn, universFr } from "./univers";
export async function getE() { const locale = await getLocale(); return { locale, t: locale === "en" ? epreuvesEn : epreuvesFr, portal: (locale === "en" ? universEn : universFr).portal }; }
