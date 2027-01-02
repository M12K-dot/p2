-- Quotas sans abonnement (offre gratuite) : une ligne par élève, clé et période.
-- L'index unique du schéma ne couvre pas subscription_id NULL (NULL distincts).
CREATE UNIQUE INDEX "usage_quotas_free_unique" ON "usage_quotas" ("user_id", "quota_key", "period_key") WHERE "subscription_id" IS NULL;

-- Montants positifs, remises bornées.
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "subscription_plans" ADD CONSTRAINT "plans_price_nonnegative" CHECK ("price_amount" >= 0);
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_discount_valid" CHECK (
  ("percent_off" IS NULL OR ("percent_off" BETWEEN 1 AND 100)) AND ("amount_off" IS NULL OR "amount_off" > 0)
  AND (("percent_off" IS NULL) <> ("amount_off" IS NULL)));
CREATE INDEX "payments_status_created_idx" ON "payments" ("status", "created_at");
