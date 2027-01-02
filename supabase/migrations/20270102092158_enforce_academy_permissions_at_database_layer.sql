create or replace function private.require_academy_permission(p_permission text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_role text;
begin
 if coalesce(auth.role(),'')='service_role' then return; end if;
 v_role:=private.current_team_role();
 if v_role is null then raise exception 'An active Academy team role is required.' using errcode='42501'; end if;
 if not exists(select 1 from public.academy_role_permissions p where p.role=v_role and p.permission=p_permission and p.allowed=true) then
  raise exception 'Your team role does not have permission: %',p_permission using errcode='42501';
 end if;
end;
$$;
revoke all on function private.require_academy_permission(text) from public,anon,authenticated;
create or replace function private.guard_course_mutations()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='INSERT' then
  perform private.require_academy_permission('courses.create');
  if new.price_minor>0 then perform private.require_academy_permission('courses.price'); end if;
  if new.status='published' then perform private.require_academy_permission('courses.publish'); end if;
  return new;
 elsif tg_op='UPDATE' then
  perform private.require_academy_permission('courses.edit');
  if new.price_minor is distinct from old.price_minor then perform private.require_academy_permission('courses.price'); end if;
  if new.status='published' and old.status is distinct from 'published' then perform private.require_academy_permission('courses.publish'); end if;
  return new;
 else
  perform private.require_academy_permission('content.delete');
  return old;
 end if;
end;
$$;
revoke all on function private.guard_course_mutations() from public,anon,authenticated;
create or replace function private.guard_course_section_mutations()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then perform private.require_academy_permission('content.delete'); return old; end if;
 perform private.require_academy_permission('courses.edit'); return new;
end;
$$;
revoke all on function private.guard_course_section_mutations() from public,anon,authenticated;
create or replace function private.guard_course_lesson_mutations()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='INSERT' then
  perform private.require_academy_permission('lessons.create');
  if new.status='published' then perform private.require_academy_permission('lessons.publish'); end if;
  return new;
 elsif tg_op='UPDATE' then
  perform private.require_academy_permission('lessons.edit');
  if new.status='published' and old.status is distinct from 'published' then perform private.require_academy_permission('lessons.publish'); end if;
  return new;
 else
  perform private.require_academy_permission('content.delete'); return old;
 end if;
end;
$$;
revoke all on function private.guard_course_lesson_mutations() from public,anon,authenticated;
drop trigger if exists guard_course_mutations on public.courses;
create trigger guard_course_mutations before insert or update or delete on public.courses for each row execute function private.guard_course_mutations();
drop trigger if exists guard_course_section_mutations on public.course_sections;
create trigger guard_course_section_mutations before insert or update or delete on public.course_sections for each row execute function private.guard_course_section_mutations();
drop trigger if exists guard_course_lesson_mutations on public.course_lessons;
create trigger guard_course_lesson_mutations before insert or update or delete on public.course_lessons for each row execute function private.guard_course_lesson_mutations();
