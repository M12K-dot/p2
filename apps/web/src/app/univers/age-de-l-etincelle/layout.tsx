import "@/components/univers/age-de-l-etincelle/etincelle.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/age-de-l-etincelle/ambiance";
import { getE } from "@/i18n/etincelle-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { e } = await getE(); return { title: e.name }; }
export const viewport: Viewport = { themeColor: "#bfe0d4" };
export default async function EtincelleLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="etincelle">{children}</div></AmbianceProvider>;
}
