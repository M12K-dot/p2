-- La Loi des Barrières : alliances, propositions, accords, et les lois que les joueurs écrivent.
CREATE TABLE "barrier_alliances" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "seed" INTEGER NOT NULL,
    "members" UUID[] DEFAULT ARRAY[]::UUID[],
    "since_day" INTEGER NOT NULL,
    "end_day" INTEGER,
    "dissolved" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_alliances_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_proposals" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "from_id" UUID NOT NULL,
    "to_id" UUID NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ATTENTE',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_proposals_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_pacts" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "first_id" UUID NOT NULL,
    "second_id" UUID NOT NULL,
    "broken" BOOLEAN NOT NULL DEFAULT false,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_pacts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_laws" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "params" JSONB NOT NULL DEFAULT '{}',
    "cost" INTEGER NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ACTIVE',
    "end_day" INTEGER,
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_laws_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "barrier_alliances_campaign_id_dissolved_idx" ON "barrier_alliances"("campaign_id", "dissolved");

CREATE INDEX "barrier_proposals_campaign_id_state_idx" ON "barrier_proposals"("campaign_id", "state");

CREATE INDEX "barrier_proposals_to_id_state_idx" ON "barrier_proposals"("to_id", "state");

CREATE INDEX "barrier_proposals_from_id_idx" ON "barrier_proposals"("from_id");

CREATE INDEX "barrier_pacts_campaign_id_broken_idx" ON "barrier_pacts"("campaign_id", "broken");

CREATE INDEX "barrier_pacts_first_id_idx" ON "barrier_pacts"("first_id");

CREATE INDEX "barrier_pacts_second_id_idx" ON "barrier_pacts"("second_id");

CREATE INDEX "barrier_laws_campaign_id_state_idx" ON "barrier_laws"("campaign_id", "state");

CREATE INDEX "barrier_laws_author_id_idx" ON "barrier_laws"("author_id");

CREATE INDEX "barrier_laws_reviewed_by_user_id_idx" ON "barrier_laws"("reviewed_by_user_id");

ALTER TABLE "barrier_alliances" ADD CONSTRAINT "barrier_alliances_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_proposals" ADD CONSTRAINT "barrier_proposals_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_pacts" ADD CONSTRAINT "barrier_pacts_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_laws" ADD CONSTRAINT "barrier_laws_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_laws" ADD CONSTRAINT "barrier_laws_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "barrier_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_laws" ADD CONSTRAINT "barrier_laws_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_proposals" ADD CONSTRAINT "barrier_proposals_values_chk" CHECK ("kind" IN ('alliance', 'treve', 'partage') AND "state" IN ('ATTENTE', 'ACCEPTEE', 'REFUSEE', 'EXPIREE') AND "from_id" <> "to_id");
ALTER TABLE "barrier_pacts" ADD CONSTRAINT "barrier_pacts_values_chk" CHECK ("kind" IN ('treve', 'partage') AND "first_id" <> "second_id");
ALTER TABLE "barrier_laws" ADD CONSTRAINT "barrier_laws_values_chk" CHECK ("cost" >= 0 AND "state" IN ('RELECTURE', 'ACTIVE', 'REFUSEE', 'FINIE'));

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['barrier_alliances', 'barrier_proposals', 'barrier_pacts', 'barrier_laws'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    -- Le serveur arbitre : aucune écriture directe, sauf administration.
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t || '_delete', t);
  END LOOP;
END $$;
CREATE POLICY barrier_alliances_select ON barrier_alliances FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(campaign_id));
CREATE POLICY barrier_proposals_select ON barrier_proposals FOR SELECT TO authenticated USING (app.is_admin() OR app.plays_as(from_id) OR app.plays_as(to_id));
CREATE POLICY barrier_pacts_select ON barrier_pacts FOR SELECT TO authenticated USING (app.is_admin() OR app.plays_as(first_id) OR app.plays_as(second_id));
-- Une loi en relecture n'est connue que de son auteur et de qui la relit.
CREATE POLICY barrier_laws_select ON barrier_laws FOR SELECT TO authenticated USING (app.is_admin() OR app.plays_as(author_id) OR app.hosts_campaign(campaign_id) OR (state IN ('ACTIVE', 'FINIE') AND app.sees_campaign(campaign_id)));
