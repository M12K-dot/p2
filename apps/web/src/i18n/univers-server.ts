import "server-only";
import { getLocale } from "./server";
import { universEn, universFr } from "./univers";

export async function getU() { const locale = await getLocale(); return { locale, u: locale === "en" ? universEn : universFr }; }
