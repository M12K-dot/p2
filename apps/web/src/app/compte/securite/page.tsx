import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { revokeSessionAction } from "@/app/actions/auth";
import { Alert, Badge, Card } from "@/components/ui/card";
import { TotpCard } from "@/components/forms/totp-setup";

export const metadata = { title: "Sécurité du compte" };

const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });

function device(ua: string | null) {
  if (!ua) return "Appareil inconnu";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Autre";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Navigateur";
  return `${br} · ${os}`;
}

export default async function SecuritePage({ searchParams }: { searchParams: Promise<{ raison?: string }> }) {
  const s = await requireUser();
  const { raison } = await searchParams;
  const sessions = await asUser(s.user.id, (tx) =>
    tx.session.findMany({
      where: { userId: s.user.id, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: "desc" },
      select: { id: true, userAgent: true, createdAt: true, lastSeenAt: true },
    }),
  );
  const isAdmin = s.user.roles.includes("ADMIN") || s.user.roles.includes("REVIEWER");

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="souligne text-3xl font-extrabold">Sécurité</h1>
      {raison === "admin-2fa" && !s.user.totpEnabled ? (
        <Alert tone="attention" title="Étape obligatoire">L'espace d'administration n'est accessible qu'avec la double authentification activée.</Alert>
      ) : null}
      {raison === "relecture-2fa" && !s.user.totpEnabled ? (
        <Alert tone="attention" title="Étape obligatoire">L'espace de relecture n'est accessible qu'avec la double authentification activée : votre avis décide de ce que les élèves verront.</Alert>
      ) : null}

      <Card>
        <TotpCard enabled={s.user.totpEnabled} mandatory={isAdmin} />
      </Card>

      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Sessions ouvertes</h2>
        <ul className="divide-y divide-trait">
          {sessions.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{device(x.userAgent)} {x.id === s.sessionId ? <Badge tone="ndop">Cet appareil</Badge> : null}</p>
                <p className="text-sm text-encre-3">Ouverte le {fmt.format(x.createdAt)} · dernière activité {fmt.format(x.lastSeenAt)}</p>
              </div>
              <form action={revokeSessionAction}>
                <input type="hidden" name="sessionId" value={x.id} />
                <button className="rounded-xl border border-trait px-3 py-1.5 text-sm font-semibold hover:bg-craie-2">
                  {x.id === s.sessionId ? "Se déconnecter" : "Fermer"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
