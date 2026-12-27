"use client";
import { createContext, useContext, type ReactNode } from "react";
import { MESSAGES, type Locale } from "./messages";

const Ctx = createContext<Locale>("fr");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}

/** Textes de l'interface dans la langue choisie côté serveur. */
export function useT() {
  return MESSAGES[useContext(Ctx)];
}

export const useLocale = () => useContext(Ctx);
