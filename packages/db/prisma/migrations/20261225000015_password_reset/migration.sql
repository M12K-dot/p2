-- Liens à usage unique pour choisir un mot de passe (oubli, lien créé par un
-- administrateur, premier mot de passe d'un compte créé par un administrateur).
CREATE TYPE "PasswordResetPurpose" AS ENUM ('EMAIL', 'ADMIN', 'INVITATION');

CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "purpose" "PasswordResetPurpose" NOT NULL,
    "created_by_user_id" UUID,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id"),
    -- SHA-256 en hexadécimal minuscule : un jeton en clair ne peut pas entrer ici.
    CONSTRAINT "password_reset_tokens_hash_chk" CHECK ("token_hash" ~ '^[0-9a-f]{64}$'),
    -- Aucun lien ne vit plus de 7 jours.
    CONSTRAINT "password_reset_tokens_ttl_chk" CHECK ("expires_at" <= "created_at" + INTERVAL '7 days 5 minutes')
);

CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");
CREATE INDEX "password_reset_tokens_created_by_user_id_idx" ON "password_reset_tokens"("created_by_user_id");
CREATE INDEX "password_reset_tokens_expires_at_idx" ON "password_reset_tokens"("expires_at");

ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TRIGGER "password_reset_tokens_touch_updated_at" BEFORE UPDATE ON "password_reset_tokens"
  FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();

-- RLS active et aucune policy, comme totp_factors : aucun utilisateur, même
-- administrateur ou titulaire du compte, ne lit ni n'écrit cette table
-- directement. Seul le serveur y accède, après ses propres contrôles.
ALTER TABLE "password_reset_tokens" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "password_reset_tokens" FROM anon, authenticated;
