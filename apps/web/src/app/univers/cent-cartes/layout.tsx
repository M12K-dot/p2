import "@/components/univers/cent-cartes/perles.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/cent-cartes/ambiance";
import { getC } from "@/i18n/cent-cartes-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { g } = await getC(); return { title: g.nom }; }
export const viewport: Viewport = { themeColor: "#f7f0e1" };
export default async function CartesLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="cartes">{children}</div></AmbianceProvider>;
}
