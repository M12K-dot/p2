import "@/components/univers/six-sur-le-terrain/hangar.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/six-sur-le-terrain/ambiance";
import { getSix } from "@/i18n/six-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { g } = await getSix(); return { title: g.nom }; }
export const viewport: Viewport = { themeColor: "#1c1a4a" };
export default async function HangarLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="hangar">{children}</div></AmbianceProvider>;
}
