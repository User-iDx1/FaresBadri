insert into public.portal_rooms(room_type,title,description,required_plan,is_active)
select 'community', v.title, v.description, v.required_plan, true
from (values
  ('welcome','Welcome to Emory Vix. Start here and read the community guidelines.','free'),
  ('announcements','Official platform news, updates, and important notices.','free'),
  ('general','Open conversations, questions, and daily discussions.','free'),
  ('introductions','Introduce yourself and share what you are building.','free'),
  ('pro-lounge','Focused discussions and collaboration for Pro members.','pro'),
  ('elite-lounge','Private discussions and opportunities for Elite members.','elite')
) as v(title,description,required_plan)
where not exists (select 1 from public.portal_rooms r where lower(r.title)=lower(v.title));
