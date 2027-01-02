import "@/components/univers/furtif/furtif.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/furtif/ambiance";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { u } = await getU(); return { title: u.f.name }; }
export const viewport: Viewport = { themeColor: "#ffc61a" };
export default async function FurtifLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="furtif">{children}</div></AmbianceProvider>;
}
