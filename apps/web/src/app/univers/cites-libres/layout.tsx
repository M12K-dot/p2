import "@/components/univers/cites-libres/cites.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/cites-libres/ambiance";
import { getC } from "@/i18n/cites-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { p } = await getC(); return { title: p.name }; }
export const viewport: Viewport = { themeColor: "#2b2150" };
export default async function CitesLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="cites">{children}</div></AmbianceProvider>;
}
