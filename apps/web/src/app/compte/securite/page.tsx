import { headers } from "next/headers";
import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { revokeSessionAction } from "@/app/actions/auth";
import { Alert, Badge, Card } from "@/components/ui/card";
import { Fold } from "@/components/ui/fold";
import { PasskeyCard } from "@/components/forms/passkey-card";
import { TotpCard } from "@/components/forms/totp-setup";
import { deviceNames } from "@/lib/device";
import { authDeps, rpOrNull } from "@/server/auth/deps";
import { isRecentLogin } from "@/server/auth/service";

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
  // Lecture sous RLS : chacun ne voit que ses propres clés.
  const passkeys = await asUser(s.user.id, (tx) =>
    tx.passkey.findMany({ where: { userId: s.user.id }, orderBy: { createdAt: "asc" }, select: { id: true, label: true, rpId: true, createdAt: true, lastUsedAt: true } }),
  );
  const isAdmin = s.user.roles.includes("ADMIN") || s.user.roles.includes("REVIEWER");

  const { method } = deviceNames((await headers()).get("user-agent"));
  const recent = isAdmin && (await isRecentLogin(authDeps(), { sessionId: s.sessionId, userId: s.user.id }));
  const here = rpOrNull()?.rpId;

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="souligne text-3xl font-extrabold">Sécurité</h1>
      {raison === "admin-2fa" && !s.user.mfaEnabled ? (
        <Alert tone="attention" title="Étape obligatoire">L'espace d'administration s'ouvre après deux vérifications : ton mot de passe, puis cet appareil. Active-le ci-dessous, une seule fois. Si cet appareil ne le permet pas, ouvre les codes plus bas.</Alert>
      ) : null}
      {raison === "relecture-2fa" && !s.user.mfaEnabled ? (
        <Alert tone="attention" title="Étape obligatoire">L'espace de relecture s'ouvre après deux vérifications, le mot de passe puis cet appareil : votre avis décide de ce que les élèves verront.</Alert>
      ) : null}

      {isAdmin && here ? (
        <Card>
          <PasskeyCard method={method} recent={recent} keys={passkeys.map((k) => ({
            id: k.id, label: k.label, added: fmt.format(k.createdAt), used: k.lastUsedAt ? fmt.format(k.lastUsedAt) : null, elsewhere: k.rpId !== here,
          }))} />
        </Card>
      ) : null}

      {isAdmin ? (
        <Fold title="Codes de secours par application" aside={s.user.totpEnabled ? "Activés" : "Facultatif"}>
          <TotpCard enabled={s.user.totpEnabled} mandatory={isAdmin} />
        </Fold>
      ) : (
        <Card>
          <TotpCard enabled={s.user.totpEnabled} mandatory={isAdmin} />
        </Card>
      )}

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
