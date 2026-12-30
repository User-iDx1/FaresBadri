
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table if not exists private.admin_emails (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_emails_lowercase check (email = lower(trim(email)))
);
alter table private.admin_emails enable row level security;
revoke all on private.admin_emails from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.admin_emails a
    where a.email = lower(coalesce((select auth.jwt())->>'email',''))
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  contact text not null,
  contact_key text not null unique,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  booking_date date not null,
  booking_time text not null check (booking_time in ('10:00','12:00','14:00','16:00','18:00','20:00')),
  topics_json jsonb not null default '[]'::jsonb,
  meeting_method text not null check (meeting_method in ('Google Meet','Zoom','Phone call','Written message')),
  budget text not null default '',
  details text not null check (char_length(details) between 1 and 1200),
  status text not null default 'new' check (status in ('new','confirmed','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists one_confirmed_booking_per_slot on public.bookings(booking_date,booking_time) where status='confirmed';
create index if not exists bookings_date_idx on public.bookings(booking_date,booking_time);
create index if not exists bookings_person_idx on public.bookings(person_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  channel text not null default 'whatsapp' check (channel='whatsapp'),
  language text not null default 'ar' check (language in ('ar','en')),
  message text not null,
  status text not null default 'pending' check (status in ('pending','sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_status_idx on public.notifications(status,created_at);

create table if not exists public.services (
  id text primary key,
  icon text not null default '◈',
  name_en text not null,
  name_ar text not null,
  summary_en text not null default '',
  summary_ar text not null default '',
  deliverables_en text not null default '',
  deliverables_ar text not null default '',
  audience_en text not null default '',
  audience_ar text not null default '',
  price_en text not null default '',
  price_ar text not null default '',
  price_note_en text not null default '',
  price_note_ar text not null default '',
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.projects (
  id text primary key,
  title text not null,
  category text not null check (category in ('Games','E-commerce','Applications')),
  status text not null check (status in ('Concept','In development','Live','Archived')),
  description text not null default '',
  description_ar text not null default '',
  features text not null default '',
  features_ar text not null default '',
  tools text not null default '',
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  entity text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);
create index if not exists activity_created_idx on public.activity(created_at desc);

create table if not exists public.booking_requests (
  id text primary key default gen_random_uuid()::text,
  name text not null check (length(trim(name)) between 1 and 100),
  contact text not null check (length(trim(contact)) between 7 and 254),
  booking_date date not null check (booking_date >= current_date and extract(dow from booking_date) <> 5),
  booking_time text not null check (booking_time in ('10:00','12:00','14:00','16:00','18:00','20:00')),
  topics_json text not null check (jsonb_typeof(topics_json::jsonb)='array' and jsonb_array_length(topics_json::jsonb) between 1 and 14),
  meeting_method text not null check (meeting_method in ('Google Meet','Zoom','Phone call','Written message')),
  budget text not null default '' check (length(budget)<=100),
  details text not null check (length(trim(details)) between 1 and 1200),
  consent boolean not null check (consent=true),
  language text not null default 'ar' check (language in ('ar','en')),
  created_at timestamptz not null default now()
);

create or replace function private.process_public_booking()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  person_key text;
  person_record_id uuid;
  booking_record_id uuid;
  notification_text text;
begin
  if exists (
    select 1 from jsonb_array_elements_text(new.topics_json::jsonb) topic
    where topic not in (
      'Website development','Online store','Web application','Mobile application',
      'AI integration','Game development','Video editing','Content creation',
      'UI/UX design','Brand identity','Digital consulting','Technical support','Partnership','Other'
    )
  ) then raise exception 'Invalid topics'; end if;

  person_key := lower(trim(new.contact));
  insert into public.people(name,contact,contact_key,created_at,updated_at)
  values(trim(new.name),trim(new.contact),person_key,now(),now())
  on conflict(contact_key) do update
    set name=excluded.name,contact=excluded.contact,updated_at=now()
  returning id into person_record_id;

  booking_record_id := gen_random_uuid();
  insert into public.bookings(id,person_id,booking_date,booking_time,topics_json,meeting_method,budget,details,status,created_at,updated_at)
  values(booking_record_id,person_record_id,new.booking_date,new.booking_time,new.topics_json::jsonb,new.meeting_method,new.budget,trim(new.details),'new',now(),now());

  notification_text := case when new.language='en'
    then 'Hi '||trim(new.name)||', I received your appointment request for '||new.booking_date::text||' at '||new.booking_time||'. I will review the details and contact you to confirm. Fares'
    else 'مرحباً '||trim(new.name)||'، وصلني طلبك لموعد '||new.booking_date::text||' الساعة '||new.booking_time||'. سأراجع التفاصيل وأتواصل معك لتأكيد الموعد. فارس'
  end;
  insert into public.notifications(booking_id,message,language,status)
  values(booking_record_id,notification_text,new.language,'pending');
  insert into public.activity(actor,action,entity,entity_id,summary)
  values('visitor','created','booking',booking_record_id::text,'New booking request received');
  return new;
end;
$$;
revoke all on function private.process_public_booking() from public, anon, authenticated;
drop trigger if exists process_public_booking on public.booking_requests;
create trigger process_public_booking after insert on public.booking_requests
for each row execute function private.process_public_booking();

create or replace function public.is_site_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.is_admin(); $$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

alter table public.people enable row level security;
alter table public.bookings enable row level security;
alter table public.notifications enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.activity enable row level security;
alter table public.booking_requests enable row level security;

revoke all on public.people,public.bookings,public.notifications,public.activity,public.booking_requests from anon,authenticated;
revoke all on public.services,public.projects from anon,authenticated;
grant select on public.services,public.projects to anon,authenticated;
grant insert on public.booking_requests to anon,authenticated;
grant select,insert,update,delete on public.people,public.bookings,public.notifications,public.services,public.projects,public.activity to authenticated;

drop policy if exists "Admins manage people" on public.people;
create policy "Admins manage people" on public.people for all to authenticated using(private.is_admin()) with check(private.is_admin());
drop policy if exists "Admins manage bookings" on public.bookings;
create policy "Admins manage bookings" on public.bookings for all to authenticated using(private.is_admin()) with check(private.is_admin());
drop policy if exists "Admins manage notifications" on public.notifications;
create policy "Admins manage notifications" on public.notifications for all to authenticated using(private.is_admin()) with check(private.is_admin());
drop policy if exists "Admins manage services" on public.services;
create policy "Admins manage services" on public.services for all to authenticated using(private.is_admin()) with check(private.is_admin());
drop policy if exists "Admins manage projects" on public.projects;
create policy "Admins manage projects" on public.projects for all to authenticated using(private.is_admin()) with check(private.is_admin());
drop policy if exists "Admins manage activity" on public.activity;
create policy "Admins manage activity" on public.activity for all to authenticated using(private.is_admin()) with check(private.is_admin());

drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services" on public.services for select to anon using(active=true);
drop policy if exists "Public can read active projects" on public.projects;
create policy "Public can read active projects" on public.projects for select to anon using(active=true);

drop policy if exists "Visitors can submit booking requests" on public.booking_requests;
create policy "Visitors can submit booking requests" on public.booking_requests for insert to anon,authenticated
with check(consent=true and booking_date>=current_date and extract(dow from booking_date)<>5);

insert into public.services(id,icon,name_en,name_ar,summary_en,summary_ar,deliverables_en,deliverables_ar,audience_en,audience_ar,price_en,price_ar,price_note_en,price_note_ar,sort_order,active)
values
('svc-website','◈','Website development','تطوير المواقع','Responsive landing pages, business websites and online stores.','صفحات هبوط ومواقع شركات ومتاجر إلكترونية متجاوبة.','Design and development for mobile and desktop; contact forms; basic SEO; one revision round.','تصميم وتطوير للموبايل والكمبيوتر؛ نماذج تواصل؛ SEO أساسي؛ جولة تعديلات واحدة.','Businesses, creators and small shops.','الشركات وصنّاع المحتوى والمتاجر الصغيرة.','150–650 JOD per website','150–650 ديناراً للموقع','Small landing pages may start lower; shops and custom integrations are quoted separately.','قد تبدأ صفحة الهبوط البسيطة بسعر أقل؛ المتاجر والتكاملات المخصصة تسعّر منفصلة.',1,true),
('svc-ai','✳','AI features and integrations','مزايا وتكاملات الذكاء الاصطناعي','AI chat, content-assisted answers and workflow prototypes.','محادثة ذكية وإجابات من المحتوى ونماذج سير عمل.','One defined AI feature, a simple interface and integration planning; API usage fees are not included.','ميزة AI محددة وواجهة بسيطة وتخطيط للتكامل؛ رسوم استخدام واجهات AI غير مشمولة.','Teams seeking a focused AI feature or workflow proof of concept.','الفرق التي تريد ميزة ذكاء اصطناعي محددة أو نموذجاً أولياً لسير العمل.','250–900 JOD per prototype','250–900 دينار للنموذج الأولي','Production AI systems and paid provider usage require a separate scope and budget.','أنظمة الإنتاج ورسوم مزودي الذكاء الاصطناعي تحتاج نطاقاً وميزانية منفصلة.',2,true),
('svc-game','⌘','Game prototypes','نماذج الألعاب الأولية','A small playable 2D/3D prototype built around one core game loop.','نموذج 2D أو 3D صغير قابل للعب يركز على فكرة لعب أساسية واحدة.','Core mechanic, basic controls, one test scene and a handoff build for feedback.','آلية اللعب الأساسية وتحكم مبدئي ومشهد تجريبي ونسخة للمراجعة.','Indie creators validating a game concept before full production.','مطورو الألعاب المستقلون لاختبار الفكرة قبل الإنتاج الكامل.','250–1,200 JOD per prototype','250–1,200 دينار للنموذج','Art assets, multiple levels and store publishing are quoted separately.','الأصول الفنية والمراحل المتعددة والنشر على المتاجر تسعّر منفصلة.',3,true),
('svc-video','▧','Video editing and content','مونتاج الفيديو وصناعة المحتوى','Short-form edits, captions, simple motion graphics and promotional clips.','مونتاج مقاطع قصيرة وترجمة وموشن بسيط وفيديوهات ترويجية.','Editing from supplied footage, one aspect ratio and one revision round per clip.','مونتاج من لقطات توفرها، ومقاس فيديو واحد وجولة تعديلات لكل مقطع.','Creators and businesses publishing short-form social content.','صنّاع المحتوى والشركات التي تنشر مقاطع قصيرة.','25–70 JOD per short clip','25–70 ديناراً للمقطع القصير','Multi-video packages can be estimated after agreeing on length and quantity.','يمكن تسعير حزم الفيديو بعد تحديد المدة والعدد.',4,true),
('svc-design','✧','UI/UX and digital design','تصميم UI/UX والهوية الرقمية','Clear mobile/web screens, clickable prototypes and visual direction.','واجهات واضحة للموبايل والويب ونماذج تفاعلية وتوجه بصري.','A defined set of screens, a reusable style direction and one feedback round.','عدد محدد من الشاشات وتوجه تصميم قابل لإعادة الاستخدام وجولة مراجعة.','New product concepts, redesigns and teams preparing a build.','الأفكار الجديدة وإعادة التصميم والفرق التي تجهز للتطوير.','120–500 JOD per design scope','120–500 دينار لنطاق التصميم','Final price depends on screen count and prototype detail.','السعر النهائي يعتمد على عدد الشاشات وتفاصيل النموذج.',5,true),
('svc-consult','◎','Digital consulting','الاستشارات الرقمية','Practical guidance on websites, product planning and AI tools.','توجيه عملي للمواقع وتخطيط المنتجات وأدوات الذكاء الاصطناعي.','A focused remote session, action notes and agreed next steps.','جلسة عن بُعد مركزة وملاحظات تنفيذ وخطوات متفق عليها.','Individuals and small teams who need a clear technical direction.','الأفراد والفرق الصغيرة التي تحتاج توجهاً تقنياً واضحاً.','20–40 JOD per hour','20–40 ديناراً للساعة','A minimum session length is agreed before booking.','يُتفق على الحد الأدنى لمدة الجلسة قبل الحجز.',6,true)
on conflict(id) do nothing;

insert into public.projects(id,title,category,status,description,description_ar,features,features_ar,tools,sort_order,active)
values
('prj-street-rush','STREET RUSH','Games','In development','Original 3D endless car runner, Android first.','لعبة سيارات ثلاثية الأبعاد بلا نهاية، للأندرويد أولاً.','Three lanes, car upgrades, missions and unlockable worlds.','ثلاثة مسارات وتطوير سيارات ومهمات وعوالم قابلة للفتح.','3D · Mobile',1,true),
('prj-zero-trace','ZERO//TRACE: ECHO SHIFT','Games','In development','Third-person sci-fi mystery set in 2097.','مغامرة غموض خيال علمي بمنظور الشخص الثالث.','Record your movement and replay it as an echo to solve puzzles.','سجّل حركتك وأعدها كصدى لحل الألغاز.','Godot · GDScript',2,true),
('prj-axoviden','AXOVIDEN OMEGA','E-commerce','In development','3D fashion commerce concept, Jordan first.','تصور لمتجر أزياء ثلاثي الأبعاد، يبدأ من الأردن.','3D showroom, Arabic and English, AI support concept.','معرض ثلاثي الأبعاد ودعم العربية والإنجليزية وفكرة مساعد ذكي.','Next.js · Three.js · Shopify',3,true),
('prj-nova-os','NOVA OS 2027','Applications','Concept','AI-native desktop experiment in the browser.','تجربة سطح مكتب ذكية داخل المتصفح.','Files, apps, coding tools, games, accessibility and Arabic RTL.','ملفات وتطبيقات وأدوات برمجة وألعاب وإمكانية وصول وواجهة عربية RTL.','Web · AI concepts',4,true)
on conflict(id) do nothing;
