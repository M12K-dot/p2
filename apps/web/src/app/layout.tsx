import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getLocale } from "@/i18n/server";
import { LocaleProvider } from "@/i18n/client";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";

export const metadata: Metadata = {
  title: { default: "P2 : les maths de ta classe, en jeux", template: "%s · P2" },
  description: "Leçons, exercices corrigés pas à pas et jeux de maths pour les élèves du Cameroun.",
  icons: { icon: [{ url: "/icones/p2.svg", type: "image/svg+xml" }, { url: "/icones/p2-192.png", sizes: "192x192" }], apple: "/icones/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "P2", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-dvh antialiased"><LocaleProvider locale={locale}>{children}</LocaleProvider><RegisterServiceWorker /></body>
    </html>
  );
}
