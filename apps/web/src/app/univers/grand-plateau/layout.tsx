import "@/components/univers/grand-plateau/plateau.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/grand-plateau/ambiance";
import { getP } from "@/i18n/plateau-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { p } = await getP(); return { title: p.name }; }
export const viewport: Viewport = { themeColor: "#54321f" };
export default async function PlateauLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="plateau">{children}</div></AmbianceProvider>;
}
