import "server-only";
import { ecoleEn, ecoleFr } from "./ecole";
import { getLocale } from "./server";

export async function getE() { const locale = await getLocale(); return { locale, t: locale === "en" ? ecoleEn : ecoleFr }; }
