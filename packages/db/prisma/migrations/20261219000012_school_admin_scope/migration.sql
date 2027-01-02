-- Responsable d'établissement : voit les élèves inscrits dans une classe active
-- de son établissement, et les inscriptions de ces classes. Rien d'autre.
CREATE OR REPLACE FUNCTION app.school_admin_of_student(student uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM class_memberships cm JOIN classes c ON c.id = cm.class_id
    WHERE cm.student_id = student AND cm.status = 'ACTIVE' AND c.archived_at IS NULL
      AND c.school_id IS NOT NULL AND app.is_school_admin(c.school_id)
  );
$$;

CREATE OR REPLACE FUNCTION app.can_view_student(student uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT student = auth.uid()
      OR app.is_parent_of(student)
      OR app.teaches_student(student)
      OR app.school_admin_of_student(student)
      OR app.is_admin();
$$;

DROP POLICY cm_select ON class_memberships;
CREATE POLICY cm_select ON class_memberships FOR SELECT TO authenticated USING (
  student_id = auth.uid() OR app.teaches_class(class_id) OR app.is_parent_of(student_id) OR app.is_admin()
  OR EXISTS (SELECT 1 FROM classes c WHERE c.id = class_id AND c.school_id IS NOT NULL AND app.is_school_admin(c.school_id)));
