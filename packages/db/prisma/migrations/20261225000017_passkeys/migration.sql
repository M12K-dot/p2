-- Clés d'accès (WebAuthn) : confirmer sa connexion avec Face ID, Touch ID ou
-- Windows Hello après le mot de passe. Second facteur, à côté des codes TOTP.
-- La base ne reçoit que la clé publique : la clé privée ne quitte pas l'appareil
-- (ou le trousseau iCloud du titulaire), et aucune image du visage n'est envoyée.
CREATE TABLE "passkeys" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "credential_id" TEXT NOT NULL,
    "public_key" TEXT NOT NULL,
    "algorithm" INTEGER NOT NULL,
    "rp_id" TEXT NOT NULL,
    "sign_count" BIGINT NOT NULL DEFAULT 0,
    "backup_eligible" BOOLEAN NOT NULL,
    "backed_up" BOOLEAN NOT NULL,
    "transports" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "label" TEXT NOT NULL,
    "last_used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "passkeys_pkey" PRIMARY KEY ("id"),
    -- Identifiant de 1 023 octets au plus (norme WebAuthn), en base64url.
    CONSTRAINT "passkeys_credential_id_chk" CHECK ("credential_id" ~ '^[A-Za-z0-9_-]+$' AND char_length("credential_id") BETWEEN 16 AND 1364),
    -- ES256 (iPhone, Android, Mac) et RS256 (Windows Hello).
    CONSTRAINT "passkeys_algorithm_chk" CHECK ("algorithm" IN (-7, -257)),
    CONSTRAINT "passkeys_sign_count_chk" CHECK ("sign_count" BETWEEN 0 AND 4294967295),
    CONSTRAINT "passkeys_backup_chk" CHECK ("backup_eligible" OR NOT "backed_up"),
    CONSTRAINT "passkeys_label_chk" CHECK (char_length("label") BETWEEN 1 AND 60)
);

-- Défis à usage unique, liés à une session et valables quelques minutes.
CREATE TYPE "WebauthnPurpose" AS ENUM ('REGISTER', 'LOGIN');

CREATE TABLE "webauthn_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "purpose" "WebauthnPurpose" NOT NULL,
    "challenge_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webauthn_challenges_pkey" PRIMARY KEY ("id"),
    -- SHA-256 en hexadécimal minuscule : un défi en clair ne peut pas entrer ici.
    CONSTRAINT "webauthn_challenges_hash_chk" CHECK ("challenge_hash" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT "webauthn_challenges_ttl_chk" CHECK ("expires_at" <= "created_at" + INTERVAL '10 minutes')
);

CREATE UNIQUE INDEX "passkeys_credential_id_key" ON "passkeys"("credential_id");
CREATE INDEX "passkeys_user_id_idx" ON "passkeys"("user_id");
CREATE UNIQUE INDEX "webauthn_challenges_challenge_hash_key" ON "webauthn_challenges"("challenge_hash");
CREATE INDEX "webauthn_challenges_user_id_idx" ON "webauthn_challenges"("user_id");
CREATE INDEX "webauthn_challenges_session_id_idx" ON "webauthn_challenges"("session_id");
CREATE INDEX "webauthn_challenges_expires_at_idx" ON "webauthn_challenges"("expires_at");

ALTER TABLE "passkeys" ADD CONSTRAINT "passkeys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "webauthn_challenges" ADD CONSTRAINT "webauthn_challenges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "webauthn_challenges" ADD CONSTRAINT "webauthn_challenges_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TRIGGER "passkeys_touch_updated_at" BEFORE UPDATE ON "passkeys"
  FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
CREATE TRIGGER "webauthn_challenges_touch_updated_at" BEFORE UPDATE ON "webauthn_challenges"
  FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();

-- passkeys : chacun lit la liste de ses propres clés, même un administrateur ne
-- lit que les siennes. Aucun droit d'ajout, de modification ou de suppression :
-- une ligne écrite directement serait une clé jamais vérifiée. Seul le serveur
-- écrit, après avoir contrôlé la signature et l'ancienneté de la connexion.
ALTER TABLE "passkeys" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "passkeys" FROM anon, authenticated;
GRANT SELECT ON TABLE "passkeys" TO authenticated;
CREATE POLICY passkeys_select ON "passkeys" FOR SELECT TO authenticated USING (user_id = auth.uid());

-- webauthn_challenges : aucune policy, serveur uniquement (comme totp_factors).
ALTER TABLE "webauthn_challenges" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "webauthn_challenges" FROM anon, authenticated;
