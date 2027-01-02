import "@/components/univers/selection/selection.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/selection/ambiance";
import { getS } from "@/components/univers/selection/text-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getS(); return { title: t.name }; }
export const viewport: Viewport = { themeColor: "#10142e" };
export default async function SelectionLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="cratere">{children}</div></AmbianceProvider>;
}
