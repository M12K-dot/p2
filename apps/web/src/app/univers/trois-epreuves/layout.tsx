import "@/components/univers/trois-epreuves/epreuves.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/trois-epreuves/ambiance";
import { getE } from "@/i18n/trois-epreuves-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getE(); return { title: t.name }; }
export const viewport: Viewport = { themeColor: "#a8cbbb" };
export default async function EpreuvesLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="epreuves">{children}</div></AmbianceProvider>;
}
