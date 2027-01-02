-- Abonnements offerts par l'administration, et formule Premium.
-- Ajouts seulement : l'ancien code continue de tourner avec cette base.

-- ── Formule Premium : une seule au plus, elle a toujours tous les avantages ──
ALTER TABLE "subscription_plans" ADD COLUMN "is_premium" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "subscription_plans_single_premium" ON "subscription_plans" ("is_premium") WHERE "is_premium";
ALTER TABLE "subscription_plans" ADD CONSTRAINT "plans_features_object_chk" CHECK (jsonb_typeof("features") = 'object');
ALTER TABLE "subscription_plans" ADD CONSTRAINT "plans_quotas_object_chk" CHECK (jsonb_typeof("quotas") = 'object');

-- Créée hors vente et sans prix : l'administration peut l'offrir, personne ne peut l'acheter.
INSERT INTO "subscription_plans" ("code", "name", "audience", "price_amount", "currency", "interval", "features", "quotas", "is_active", "is_premium")
VALUES ('PREMIUM', 'Premium', 'PARENT', 0, 'XAF', 'MONTH', '{}', '{}', false, true)
ON CONFLICT ("code") DO NOTHING;

-- ── Abonnements offerts : à part des abonnements payés, donc jamais dans les recettes ──
CREATE TABLE "access_grants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "plan_id" UUID NOT NULL,
    "user_id" UUID,
    "school_id" UUID,
    "starts_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "granted_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "access_grants_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "access_grants_beneficiary_chk" CHECK (("user_id" IS NOT NULL) <> ("school_id" IS NOT NULL)),
    CONSTRAINT "access_grants_period_chk" CHECK ("ends_at" > "starts_at")
);

CREATE INDEX "access_grants_user_id_ends_at_idx" ON "access_grants"("user_id", "ends_at");
CREATE INDEX "access_grants_school_id_ends_at_idx" ON "access_grants"("school_id", "ends_at");
CREATE INDEX "access_grants_plan_id_idx" ON "access_grants"("plan_id");
CREATE INDEX "access_grants_granted_by_user_id_idx" ON "access_grants"("granted_by_user_id");
CREATE INDEX "access_grants_ends_at_idx" ON "access_grants"("ends_at");

ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "access_grants" ADD CONSTRAINT "access_grants_granted_by_user_id_fkey" FOREIGN KEY ("granted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TRIGGER "access_grants_touch_updated_at" BEFORE UPDATE ON "access_grants"
  FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();

-- ── RLS : le bénéficiaire lit le sien, seule l'administration écrit ──
ALTER TABLE "access_grants" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "access_grants" FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON "access_grants" TO authenticated;
CREATE POLICY access_grants_select ON access_grants FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR (school_id IS NOT NULL AND app.is_school_admin(school_id)) OR app.is_admin());
CREATE POLICY access_grants_insert ON access_grants FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY access_grants_update ON access_grants FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY access_grants_delete ON access_grants FOR DELETE TO authenticated USING (app.is_admin());
