-- ════════════════════════════════════════════════════════════════════════
-- P2 — Sécurité au niveau des lignes (RLS), fonctions d'autorisation,
-- triggers updated_at, journal d'audit en ajout seul, privilèges.
--
-- Modèle :
--  * Le serveur exécute les requêtes d'un utilisateur dans une transaction
--    qui fixe request.jwt.claims (sub = users.id) puis SET LOCAL ROLE
--    authenticated → toutes les policies ci-dessous s'appliquent.
--  * Le client « système » (propriétaire des tables) contourne RLS ; il n'est
--    utilisé qu'après un contrôle d'autorisation applicatif explicite
--    (webhooks, calcul des scores, jobs) et ces opérations sont journalisées.
--  * Les écritures qui touchent au score (tentatives, XP, badges, progression,
--    paiements) sont TOUJOURS système : un élève ne peut jamais écrire son
--    propre score, même avec un accès direct à la base.
--  * anon n'a aucun accès.
-- ════════════════════════════════════════════════════════════════════════

-- ── auth.uid() : natif sur Supabase ; shim ailleurs (Neon, Postgres local) ──
CREATE SCHEMA IF NOT EXISTS auth;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    EXECUTE $f$
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $b$
        SELECT nullif(coalesce(
          current_setting('request.jwt.claim.sub', true),
          (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
        ), '')::uuid
      $b$
    $f$;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN NOINHERIT; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN NOINHERIT; END IF;
END $$;

GRANT USAGE ON SCHEMA auth TO authenticated;

-- ── Fonctions d'autorisation (SECURITY DEFINER : évitent la récursion RLS) ──
CREATE SCHEMA IF NOT EXISTS app;
GRANT USAGE ON SCHEMA app TO authenticated;

CREATE OR REPLACE FUNCTION app.has_role(r "RoleCode") RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles ur JOIN roles ro ON ro.id = ur.role_id
    WHERE ur.user_id = auth.uid() AND ro.code = r
  );
$$;

CREATE OR REPLACE FUNCTION app.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app.has_role('ADMIN');
$$;

CREATE OR REPLACE FUNCTION app.is_parent_of(student uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM parent_student_links l
    WHERE l.parent_id = auth.uid() AND l.student_id = student AND l.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION app.teaches_class(cls uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM classes c WHERE c.id = cls AND c.teacher_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION app.teaches_student(student uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM class_memberships cm JOIN classes c ON c.id = cm.class_id
    WHERE cm.student_id = student AND cm.status = 'ACTIVE' AND c.teacher_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION app.is_class_member(cls uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM class_memberships cm
    WHERE cm.class_id = cls AND cm.student_id = auth.uid() AND cm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION app.is_school_admin(school uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM school_memberships sm
    WHERE sm.school_id = school AND sm.user_id = auth.uid()
      AND sm.role = 'SCHOOL_ADMIN' AND sm.status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION app.is_school_member(school uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM school_memberships sm
    WHERE sm.school_id = school AND sm.user_id = auth.uid() AND sm.status = 'ACTIVE'
  );
$$;

-- Qui peut voir les données d'apprentissage d'un élève : lui-même, un parent lié
-- (lien actif), un enseignant d'une de ses classes, un administrateur.
CREATE OR REPLACE FUNCTION app.can_view_student(student uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT student = auth.uid()
      OR app.is_parent_of(student)
      OR app.teaches_student(student)
      OR app.is_admin();
$$;

-- Abonnements : helpers SECURITY DEFINER (évitent la récursion subscriptions ↔ seats)
CREATE OR REPLACE FUNCTION app.manages_subscription(sub uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM subscriptions s WHERE s.id = sub
      AND (s.owner_user_id = auth.uid() OR (s.school_id IS NOT NULL AND app.is_school_admin(s.school_id)))
  );
$$;

CREATE OR REPLACE FUNCTION app.holds_seat(sub uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM subscription_seats s WHERE s.subscription_id = sub AND s.student_id = auth.uid());
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app TO authenticated;

-- ── updated_at maintenu aussi par la base (filet de sécurité) ──
CREATE OR REPLACE FUNCTION app.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- ── Journal d'audit : aucune modification après écriture ──
CREATE OR REPLACE FUNCTION app.audit_logs_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs est en ajout seul';
END $$;
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION app.audit_logs_immutable();

-- ── Activation RLS + trigger updated_at sur toutes les tables publiques ──
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema='public' AND table_name=t.tablename AND column_name='updated_at') THEN
      EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()',
                     t.tablename || '_touch_updated_at', t.tablename);
    END IF;
  END LOOP;
END $$;

-- ── Privilèges : authenticated passe par RLS ; anon n'a rien ──
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON TABLE public._prisma_migrations FROM authenticated;

-- ════════════════════════ Policies ════════════════════════
-- Convention : <table>_<op>. Une opération sans policy est refusée.

-- users
CREATE POLICY users_select ON users FOR SELECT TO authenticated USING (id = auth.uid() OR app.is_admin());
CREATE POLICY users_insert ON users FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY users_update ON users FOR UPDATE TO authenticated USING (id = auth.uid() OR app.is_admin()) WITH CHECK (id = auth.uid() OR app.is_admin());
CREATE POLICY users_delete ON users FOR DELETE TO authenticated USING (app.is_admin());

-- user_profiles (un parent / enseignant habilité voit le nom affiché de l'élève)
CREATE POLICY user_profiles_select ON user_profiles FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.can_view_student(user_id));
CREATE POLICY user_profiles_insert ON user_profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR app.is_admin());
CREATE POLICY user_profiles_update ON user_profiles FOR UPDATE TO authenticated USING (user_id = auth.uid() OR app.is_admin()) WITH CHECK (user_id = auth.uid() OR app.is_admin());
CREATE POLICY user_profiles_delete ON user_profiles FOR DELETE TO authenticated USING (app.is_admin());

-- roles (référentiel)
CREATE POLICY roles_select ON roles FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY roles_insert ON roles FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY roles_update ON roles FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY roles_delete ON roles FOR DELETE TO authenticated USING (app.is_admin());

-- user_roles : un utilisateur ne peut jamais s'attribuer un rôle
CREATE POLICY user_roles_select ON user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.is_admin());
CREATE POLICY user_roles_insert ON user_roles FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY user_roles_update ON user_roles FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY user_roles_delete ON user_roles FOR DELETE TO authenticated USING (app.is_admin());

-- sessions : lecture et révocation de ses propres sessions
CREATE POLICY sessions_select ON sessions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY sessions_delete ON sessions FOR DELETE TO authenticated USING (user_id = auth.uid() OR app.is_admin());
-- sessions INSERT/UPDATE : système uniquement.

-- totp_factors, totp_recovery_codes, rate_limit_buckets :
-- aucune policy → inaccessibles hors client système (secrets chiffrés, compteurs).

-- students : écriture système (XP, niveau, séries ne sont jamais modifiables par l'élève)
CREATE POLICY students_select ON students FOR SELECT TO authenticated USING (app.can_view_student(user_id));
CREATE POLICY students_insert ON students FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY students_update ON students FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY students_delete ON students FOR DELETE TO authenticated USING (app.is_admin());

-- parents
CREATE POLICY parents_select ON parents FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.is_admin());
CREATE POLICY parents_insert ON parents FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR app.is_admin());
CREATE POLICY parents_update ON parents FOR UPDATE TO authenticated USING (user_id = auth.uid() OR app.is_admin()) WITH CHECK (user_id = auth.uid() OR app.is_admin());
CREATE POLICY parents_delete ON parents FOR DELETE TO authenticated USING (app.is_admin());

-- parent_student_links : création système (code d'association), révocation par le parent
CREATE POLICY psl_select ON parent_student_links FOR SELECT TO authenticated USING (parent_id = auth.uid() OR student_id = auth.uid() OR app.is_admin());
CREATE POLICY psl_insert ON parent_student_links FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY psl_update ON parent_student_links FOR UPDATE TO authenticated USING (parent_id = auth.uid() OR app.is_admin()) WITH CHECK (parent_id = auth.uid() OR app.is_admin());
CREATE POLICY psl_delete ON parent_student_links FOR DELETE TO authenticated USING (app.is_admin());

-- parental_consents
CREATE POLICY consents_select ON parental_consents FOR SELECT TO authenticated USING (student_id = auth.uid() OR parent_id = auth.uid() OR app.is_admin());
CREATE POLICY consents_insert ON parental_consents FOR INSERT TO authenticated WITH CHECK ((parent_id = auth.uid() AND app.is_parent_of(student_id)) OR app.is_admin());
CREATE POLICY consents_update ON parental_consents FOR UPDATE TO authenticated USING (parent_id = auth.uid() OR app.is_admin()) WITH CHECK ((parent_id = auth.uid() AND app.is_parent_of(student_id)) OR app.is_admin());
CREATE POLICY consents_delete ON parental_consents FOR DELETE TO authenticated USING (app.is_admin());

-- teachers (un élève voit les enseignants de ses classes)
CREATE POLICY teachers_select ON teachers FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR app.is_admin()
  OR EXISTS (SELECT 1 FROM classes c WHERE c.teacher_id = teachers.user_id AND app.is_class_member(c.id)));
CREATE POLICY teachers_insert ON teachers FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY teachers_update ON teachers FOR UPDATE TO authenticated USING (user_id = auth.uid() OR app.is_admin()) WITH CHECK (user_id = auth.uid() OR app.is_admin());
CREATE POLICY teachers_delete ON teachers FOR DELETE TO authenticated USING (app.is_admin());

-- schools (isolation entre établissements)
CREATE POLICY schools_select ON schools FOR SELECT TO authenticated USING (app.is_school_member(id) OR app.is_admin());
CREATE POLICY schools_insert ON schools FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY schools_update ON schools FOR UPDATE TO authenticated USING (app.is_school_admin(id) OR app.is_admin()) WITH CHECK (app.is_school_admin(id) OR app.is_admin());
CREATE POLICY schools_delete ON schools FOR DELETE TO authenticated USING (app.is_admin());

-- school_memberships
CREATE POLICY sm_select ON school_memberships FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.is_school_admin(school_id) OR app.is_admin());
CREATE POLICY sm_insert ON school_memberships FOR INSERT TO authenticated WITH CHECK (app.is_school_admin(school_id) OR app.is_admin());
CREATE POLICY sm_update ON school_memberships FOR UPDATE TO authenticated USING (app.is_school_admin(school_id) OR app.is_admin()) WITH CHECK (app.is_school_admin(school_id) OR app.is_admin());
CREATE POLICY sm_delete ON school_memberships FOR DELETE TO authenticated USING (app.is_school_admin(school_id) OR app.is_admin());

-- classes
CREATE POLICY classes_select ON classes FOR SELECT TO authenticated USING (
  teacher_id = auth.uid() OR app.is_class_member(id)
  OR (school_id IS NOT NULL AND app.is_school_admin(school_id)) OR app.is_admin());
CREATE POLICY classes_insert ON classes FOR INSERT TO authenticated WITH CHECK (
  (teacher_id = auth.uid() AND app.has_role('TEACHER')
   AND (school_id IS NULL OR app.is_school_member(school_id))) OR app.is_admin());
CREATE POLICY classes_update ON classes FOR UPDATE TO authenticated USING (teacher_id = auth.uid() OR app.is_admin()) WITH CHECK (teacher_id = auth.uid() OR app.is_admin());
CREATE POLICY classes_delete ON classes FOR DELETE TO authenticated USING (teacher_id = auth.uid() OR app.is_admin());

-- class_memberships (l'adhésion par code passe par le serveur)
CREATE POLICY cm_select ON class_memberships FOR SELECT TO authenticated USING (
  student_id = auth.uid() OR app.teaches_class(class_id) OR app.is_parent_of(student_id) OR app.is_admin());
CREATE POLICY cm_insert ON class_memberships FOR INSERT TO authenticated WITH CHECK (app.teaches_class(class_id) OR app.is_admin());
CREATE POLICY cm_update ON class_memberships FOR UPDATE TO authenticated USING (app.teaches_class(class_id) OR app.is_admin()) WITH CHECK (app.teaches_class(class_id) OR app.is_admin());
CREATE POLICY cm_delete ON class_memberships FOR DELETE TO authenticated USING (app.teaches_class(class_id) OR app.is_admin());

-- invitations
CREATE POLICY inv_select ON invitations FOR SELECT TO authenticated USING (created_by = auth.uid() OR app.is_admin());
CREATE POLICY inv_insert ON invitations FOR INSERT TO authenticated WITH CHECK (
  created_by = auth.uid() AND (class_id IS NULL OR app.teaches_class(class_id))
  AND (student_id IS NULL OR student_id = auth.uid() OR app.is_parent_of(student_id)));
CREATE POLICY inv_update ON invitations FOR UPDATE TO authenticated USING (created_by = auth.uid() OR app.is_admin()) WITH CHECK (created_by = auth.uid() OR app.is_admin());
CREATE POLICY inv_delete ON invitations FOR DELETE TO authenticated USING (created_by = auth.uid() OR app.is_admin());

-- ── Contenus pédagogiques : lecture des contenus publiés, écriture admin ──
DO $$
DECLARE t text;
BEGIN
  -- tables avec colonne status (ContentStatus)
  FOREACH t IN ARRAY ARRAY['curricula','chapters','lessons','exercises','diagnostic_tests','games','missions'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (status = ''PUBLISHED'' OR app.is_admin())', t||'_select', t);
  END LOOP;
  -- référentiels sans statut, lisibles par tout utilisateur connecté
  FOREACH t IN ARRAY ARRAY['academic_levels','subjects','skills','skill_prerequisites','diagnostic_test_items','boss_battles','badges'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL)', t||'_select', t);
  END LOOP;
  -- configuration réservée à l'administration
  FOREACH t IN ARRAY ARRAY['adaptive_rule_sets','promotions','app_settings'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (app.is_admin())', t||'_select', t);
  END LOOP;
  EXECUTE 'CREATE POLICY rewards_select ON rewards FOR SELECT TO authenticated USING (active OR app.is_admin())';
  EXECUTE 'CREATE POLICY subscription_plans_select ON subscription_plans FOR SELECT TO authenticated USING (is_active OR app.is_admin())';
  -- écriture admin pour tout le catalogue
  FOREACH t IN ARRAY ARRAY['curricula','chapters','lessons','exercises','diagnostic_tests','games','missions',
                           'academic_levels','subjects','skills','skill_prerequisites','diagnostic_test_items',
                           'boss_battles','badges','adaptive_rule_sets','promotions','app_settings','rewards',
                           'subscription_plans'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
END $$;

-- ── Données d'apprentissage : lecture par les personnes habilitées,
--    écriture système uniquement (scores calculés par le serveur) ──
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['exercise_attempts','lesson_progress','learning_progress','diagnostic_results',
                           'game_sessions','xp_transactions','student_missions','student_assignments'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (app.can_view_student(student_id))', t||'_select', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
END $$;

-- user_badges
CREATE POLICY user_badges_select ON user_badges FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.can_view_student(user_id));
CREATE POLICY user_badges_insert ON user_badges FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY user_badges_update ON user_badges FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY user_badges_delete ON user_badges FOR DELETE TO authenticated USING (app.is_admin());

-- assignments
CREATE POLICY assignments_select ON assignments FOR SELECT TO authenticated USING (
  app.teaches_class(class_id) OR app.is_class_member(class_id) OR app.is_admin()
  OR EXISTS (SELECT 1 FROM class_memberships cm WHERE cm.class_id = assignments.class_id
             AND cm.status = 'ACTIVE' AND app.is_parent_of(cm.student_id)));
CREATE POLICY assignments_insert ON assignments FOR INSERT TO authenticated WITH CHECK ((teacher_id = auth.uid() AND app.teaches_class(class_id)) OR app.is_admin());
CREATE POLICY assignments_update ON assignments FOR UPDATE TO authenticated USING (teacher_id = auth.uid() OR app.is_admin()) WITH CHECK ((teacher_id = auth.uid() AND app.teaches_class(class_id)) OR app.is_admin());
CREATE POLICY assignments_delete ON assignments FOR DELETE TO authenticated USING (teacher_id = auth.uid() OR app.is_admin());

-- leaderboards : visibles selon la portée (classes privées par défaut)
CREATE POLICY leaderboards_select ON leaderboards FOR SELECT TO authenticated USING (
  app.is_admin()
  OR (scope = 'GLOBAL' AND visibility = 'PUBLIC_PSEUDONYM')
  OR (scope = 'CLASS' AND (app.is_class_member(scope_id) OR app.teaches_class(scope_id)))
  OR (scope = 'SCHOOL' AND app.is_school_member(scope_id)));
CREATE POLICY leaderboard_entries_select ON leaderboard_entries FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM leaderboards lb WHERE lb.id = leaderboard_entries.leaderboard_id));
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['leaderboards','leaderboard_entries'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
END $$;

-- ── Commercial : lecture par le titulaire, écriture système ──
CREATE POLICY subscriptions_select ON subscriptions FOR SELECT TO authenticated USING (
  app.manages_subscription(id) OR app.holds_seat(id) OR app.is_admin());
CREATE POLICY subscription_seats_select ON subscription_seats FOR SELECT TO authenticated USING (
  student_id = auth.uid() OR app.manages_subscription(subscription_id) OR app.is_admin());
CREATE POLICY payments_select ON payments FOR SELECT TO authenticated USING (payer_user_id = auth.uid() OR app.is_admin());
CREATE POLICY payment_transactions_select ON payment_transactions FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY usage_quotas_select ON usage_quotas FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR app.is_admin()
  OR (subscription_id IS NOT NULL AND app.manages_subscription(subscription_id)));
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['subscriptions','subscription_seats','payments','payment_transactions','usage_quotas'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
END $$;

-- notifications
CREATE POLICY notifications_select ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY notifications_insert ON notifications FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY notifications_update ON notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY notifications_delete ON notifications FOR DELETE TO authenticated USING (user_id = auth.uid());

-- audit_logs (ajout seul ; lecture admin, ou admin d'établissement pour son établissement)
CREATE POLICY audit_logs_select ON audit_logs FOR SELECT TO authenticated USING (app.is_admin() OR (school_id IS NOT NULL AND app.is_school_admin(school_id)));
-- audit_logs INSERT/UPDATE/DELETE : système uniquement (UPDATE bloqué par trigger).

-- data_requests (export / suppression des données personnelles)
CREATE POLICY data_requests_select ON data_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR app.is_admin());
CREATE POLICY data_requests_insert ON data_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY data_requests_update ON data_requests FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY data_requests_delete ON data_requests FOR DELETE TO authenticated USING (app.is_admin());

-- ── Index complémentaires (colonnes filtrées par les policies) ──
CREATE INDEX IF NOT EXISTS classes_teacher_id_id_idx ON classes (teacher_id, id);
CREATE INDEX IF NOT EXISTS class_memberships_class_status_idx ON class_memberships (class_id, status);
CREATE INDEX IF NOT EXISTS parent_student_links_parent_status_idx ON parent_student_links (parent_id, status);
CREATE INDEX IF NOT EXISTS school_memberships_school_user_idx ON school_memberships (school_id, user_id, status);
CREATE INDEX IF NOT EXISTS leaderboards_scope_idx ON leaderboards (scope, scope_id);
CREATE INDEX IF NOT EXISTS audit_logs_school_idx ON audit_logs (school_id, created_at);
-- Unicité réelle des quotas (NULL ≠ NULL dans un index unique classique)
CREATE UNIQUE INDEX IF NOT EXISTS usage_quotas_scope_uniq
  ON usage_quotas (coalesce(subscription_id, '00000000-0000-0000-0000-000000000000'::uuid),
                   coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), quota_key, period_key);
-- Un seul abonnement actif par souscripteur et par offre
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_one_live_per_owner
  ON subscriptions (plan_id, coalesce(owner_user_id::text, school_id::text))
  WHERE status IN ('TRIALING','ACTIVE','PENDING_PAYMENT','PAST_DUE');

-- ── Contraintes d'intégrité métier ──
ALTER TABLE exercises ADD CONSTRAINT exercises_difficulty_chk CHECK (difficulty BETWEEN 1 AND 5);
ALTER TABLE subscription_plans ADD CONSTRAINT plans_price_chk CHECK (price_amount >= 0);
ALTER TABLE subscription_plans ADD CONSTRAINT plans_interval_count_chk CHECK (interval_count >= 1);
ALTER TABLE payments ADD CONSTRAINT payments_amount_chk CHECK (amount > 0);
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_owner_chk CHECK ((owner_user_id IS NOT NULL) <> (school_id IS NOT NULL));
ALTER TABLE promotions ADD CONSTRAINT promotions_discount_chk CHECK (
  (percent_off IS NOT NULL AND percent_off BETWEEN 1 AND 100 AND amount_off IS NULL)
  OR (amount_off IS NOT NULL AND amount_off > 0 AND percent_off IS NULL));
ALTER TABLE users ADD CONSTRAINT users_identifier_chk CHECK (email IS NOT NULL OR username IS NOT NULL);
ALTER TABLE exercise_attempts ADD CONSTRAINT attempts_score_chk CHECK (score >= 0 AND score <= 1);
ALTER TABLE learning_progress ADD CONSTRAINT progress_mastery_chk CHECK (mastery >= 0 AND mastery <= 1);
ALTER TABLE usage_quotas ADD CONSTRAINT quotas_used_chk CHECK (used >= 0 AND limit_value >= 0);
ALTER TABLE boss_battles ADD CONSTRAINT boss_hp_chk CHECK (max_hp > 0 AND player_hp > 0);
