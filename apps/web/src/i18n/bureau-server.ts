import "server-only";
import { bureauEn, bureauFr } from "./bureau-des-ombres";
import { getLocale } from "./server";

export async function getB() { const locale = await getLocale(); return { locale, b: locale === "en" ? bureauEn : bureauFr }; }
