import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getLocale } from "@/i18n/server";
import { LocaleProvider } from "@/i18n/client";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";

export const metadata: Metadata = {
  title: { default: "P2 maths — les maths en mode aventure", template: "%s · P2 maths" },
  description: "Plateforme d'apprentissage des mathématiques interactive et gamifiée pour les lycéens.",
  icons: { icon: [{ url: "/icones/p2.svg", type: "image/svg+xml" }, { url: "/icones/p2-192.png", sizes: "192x192" }], apple: "/icones/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "P2 maths", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#212a6b", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-dvh antialiased"><LocaleProvider locale={locale}>{children}</LocaleProvider><RegisterServiceWorker /></body>
    </html>
  );
}
