-- Staff writes are still constrained by the table RLS policies.
grant insert, update, delete on public.courses, public.course_sections, public.course_lessons to authenticated;
