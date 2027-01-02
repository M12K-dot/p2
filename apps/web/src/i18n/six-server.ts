import "server-only";
import { getLocale } from "./server";
import { sixEn, sixFr } from "./six";

export async function getSix() { const locale = await getLocale(); return { locale, g: locale === "en" ? sixEn : sixFr }; }
