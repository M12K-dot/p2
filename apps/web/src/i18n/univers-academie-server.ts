import "server-only";
import { getLocale } from "./server";
import { academieEn, academieFr } from "./univers-academie";

export async function getA() { const locale = await getLocale(); return { locale, a: locale === "en" ? academieEn : academieFr }; }
