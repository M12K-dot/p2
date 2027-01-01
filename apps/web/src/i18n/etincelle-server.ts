import "server-only";
import { getLocale } from "./server";
import { etincelleEn, etincelleFr } from "./etincelle";

export async function getE() { const locale = await getLocale(); return { locale, e: locale === "en" ? etincelleEn : etincelleFr }; }
