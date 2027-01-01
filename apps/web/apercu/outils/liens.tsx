/** Dans la copie, tous les liens du bilan relancent une partie ; les leçons ne s'ouvrent pas. */
import type { ReactNode } from "react";
export const relance: { f: () => void } = { f: () => {} };
export default function Link({ href, children, ...x }: { href: string; children: ReactNode; className?: string }) { void href; return <button type="button" {...x} onClick={() => relance.f()}>{children}</button>; }
export const useRouter = () => ({ push: () => relance.f(), refresh: () => {}, replace: () => {} });
export const usePathname = () => "/", useSearchParams = () => new URLSearchParams();
