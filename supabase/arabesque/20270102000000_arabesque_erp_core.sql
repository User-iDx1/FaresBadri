-- ARABESQUE ERP 2027
-- Apply ONLY to a dedicated ARABESQUE Supabase project.
-- This migration is intentionally not applied to the existing EmoryVix project.
create extension if not exists pgcrypto;

create table if not exists public.arabesque_user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','hr_manager','accountant','warehouse','production','sales','viewer')),
  created_at timestamptz not null default now()
);

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.arabesque_has_role(allowed text[])
returns boolean
language sql stable security definer
set search_path = ''
as $arabesque$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.arabesque_user_roles r
       where r.user_id = (select auth.uid()) and r.role = any(allowed)
     );
$arabesque$;
revoke all on function private.arabesque_has_role(text[]) from public, anon;
grant execute on function private.arabesque_has_role(text[]) to authenticated;

create table if not exists public.arabesque_employees (
 id uuid primary key default gen_random_uuid(),
 employee_no text not null unique,
 full_name text not null,
 phone text,
 email text,
 department text not null,
 job_title text not null,
 hire_date date not null,
 contract_type text not null default 'دوام كامل',
 base_salary numeric(14,2) not null default 0 check (base_salary >= 0),
 status text not null default 'نشط' check (status in ('نشط','إجازة','موقوف','منتهي')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.arabesque_attendance (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.arabesque_employees(id),
 work_date date not null,
 check_in time,
 check_out time,
 hours_worked numeric(6,2),
 status text not null check (status in ('حاضر','متأخر','غائب','إجازة')),
 notes text,
 created_by uuid default auth.uid(),
 created_at timestamptz not null default now(),
 unique(employee_id,work_date)
);

create table if not exists public.arabesque_leave_requests (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.arabesque_employees(id),
 leave_type text not null,
 start_date date not null,
 end_date date not null,
 days_count integer not null check(days_count > 0),
 reason text,
 status text not null default 'بانتظار الاعتماد' check(status in ('بانتظار الاعتماد','معتمد','مرفوض','ملغي')),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 check(end_date >= start_date)
);

create table if not exists public.arabesque_employee_advances (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.arabesque_employees(id),
 amount numeric(14,2) not null check(amount > 0),
 remaining_amount numeric(14,2) not null check(remaining_amount >= 0 and remaining_amount <= amount),
 installments integer not null default 1 check(installments > 0),
 installment_amount numeric(14,2) not null check(installment_amount > 0),
 reason text not null,
 request_date date not null default current_date,
 status text not null default 'بانتظار الاعتماد' check(status in ('بانتظار الاعتماد','معتمد','مرفوض','مسدد')),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_payroll_runs (
 id uuid primary key default gen_random_uuid(),
 period_month date not null unique,
 employee_count integer not null default 0,
 gross_total numeric(14,2) not null default 0,
 allowances_total numeric(14,2) not null default 0,
 overtime_total numeric(14,2) not null default 0,
 deductions_total numeric(14,2) not null default 0,
 advances_total numeric(14,2) not null default 0,
 net_total numeric(14,2) not null default 0,
 status text not null default 'مسودة' check(status in ('مسودة','بانتظار الاعتماد','معتمد','مدفوع','ملغي')),
 notes text,
 created_by uuid default auth.uid(),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 paid_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_payroll_items (
 id uuid primary key default gen_random_uuid(),
 payroll_run_id uuid not null references public.arabesque_payroll_runs(id) on delete cascade,
 employee_id uuid not null references public.arabesque_employees(id),
 base_salary numeric(14,2) not null default 0,
 allowances numeric(14,2) not null default 0,
 overtime numeric(14,2) not null default 0,
 deductions numeric(14,2) not null default 0,
 advance_deduction numeric(14,2) not null default 0,
 net_salary numeric(14,2) not null,
 created_at timestamptz not null default now(),
 unique(payroll_run_id,employee_id)
);

create table if not exists public.arabesque_inventory_items (
 id uuid primary key default gen_random_uuid(),
 sku text not null unique,
 name text not null,
 category text not null,
 unit text not null,
 warehouse_name text not null default 'المستودع الرئيسي',
 quantity_on_hand numeric(14,3) not null default 0 check(quantity_on_hand >= 0),
 reorder_level numeric(14,3) not null default 0 check(reorder_level >= 0),
 unit_cost numeric(14,2) not null default 0 check(unit_cost >= 0),
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_sales_orders (
 id uuid primary key default gen_random_uuid(),
 order_no text not null unique,
 customer_name text not null,
 channel text,
 order_date date not null default current_date,
 total_amount numeric(14,2) not null check(total_amount >= 0),
 status text not null default 'جديد',
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_production_orders (
 id uuid primary key default gen_random_uuid(),
 order_no text not null unique,
 product_name text not null,
 quantity numeric(14,3) not null check(quantity > 0),
 due_date date,
 stage text,
 status text not null default 'مخطط',
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_purchase_orders (
 id uuid primary key default gen_random_uuid(),
 order_no text not null unique,
 supplier_name text not null,
 material_name text not null,
 quantity numeric(14,3) not null check(quantity > 0),
 total_amount numeric(14,2) not null default 0,
 status text not null default 'مسودة',
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_quality_checks (
 id uuid primary key default gen_random_uuid(),
 check_no text not null unique,
 batch_no text not null,
 check_type text not null,
 result text not null,
 inspector_name text,
 checked_at date default current_date,
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_ledger_entries (
 id uuid primary key default gen_random_uuid(),
 reference_no text,
 description text not null,
 debit numeric(14,2) not null default 0 check(debit >= 0),
 credit numeric(14,2) not null default 0 check(credit >= 0),
 entry_date date not null default current_date,
 status text not null default 'مسودة',
 created_by uuid default auth.uid(),
 created_at timestamptz not null default now(),
 check (debit = 0 or credit = 0)
);

create table if not exists public.arabesque_notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete cascade,
 title text not null,
 body text,
 severity text not null default 'info' check(severity in ('info','warning','critical','success')),
 read_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.arabesque_audit_log (
 id uuid primary key default gen_random_uuid(),
 actor uuid default auth.uid(),
 action text not null,
 module text not null,
 reference text,
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

-- RLS on every exposed table. Authorization is role-based, never user_metadata-based.
do $$
declare t text;
begin
 foreach t in array array[
 'arabesque_user_roles','arabesque_employees','arabesque_attendance','arabesque_leave_requests',
 'arabesque_employee_advances','arabesque_payroll_runs','arabesque_payroll_items',
 'arabesque_inventory_items','arabesque_sales_orders','arabesque_production_orders',
 'arabesque_purchase_orders','arabesque_quality_checks','arabesque_ledger_entries',
 'arabesque_notifications','arabesque_audit_log'
 ] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

create policy "role records visible to self" on public.arabesque_user_roles
 for select to authenticated using (user_id=(select auth.uid()));
create policy "owner manages role records" on public.arabesque_user_roles
 for all to authenticated using (private.arabesque_has_role(array['owner'])) with check (private.arabesque_has_role(array['owner']));

create policy "employees read by authorized staff" on public.arabesque_employees
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "hr manages employees" on public.arabesque_employees
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager']));

create policy "attendance read by hr" on public.arabesque_attendance
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "hr manages attendance" on public.arabesque_attendance
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager']));

create policy "leave read by hr" on public.arabesque_leave_requests
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager']));
create policy "hr manages leave" on public.arabesque_leave_requests
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager']));

create policy "advances read by hr finance" on public.arabesque_employee_advances
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "hr finance manages advances" on public.arabesque_employee_advances
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));

create policy "payroll read by authorized" on public.arabesque_payroll_runs
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "payroll managed by hr finance" on public.arabesque_payroll_runs
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "payroll items read by authorized" on public.arabesque_payroll_items
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));
create policy "payroll items managed by hr finance" on public.arabesque_payroll_items
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','hr_manager','accountant'])) with check (private.arabesque_has_role(array['owner','admin','hr_manager','accountant']));

create policy "inventory read by operations" on public.arabesque_inventory_items
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','warehouse','production']));
create policy "inventory managed by warehouse" on public.arabesque_inventory_items
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','warehouse'])) with check (private.arabesque_has_role(array['owner','admin','warehouse']));

create policy "sales read" on public.arabesque_sales_orders
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','sales','accountant']));
create policy "sales managed" on public.arabesque_sales_orders
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','sales'])) with check (private.arabesque_has_role(array['owner','admin','sales']));

create policy "production read" on public.arabesque_production_orders
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','production','warehouse']));
create policy "production managed" on public.arabesque_production_orders
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','production'])) with check (private.arabesque_has_role(array['owner','admin','production']));

create policy "purchases read" on public.arabesque_purchase_orders
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','warehouse','accountant']));
create policy "purchases managed" on public.arabesque_purchase_orders
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','warehouse'])) with check (private.arabesque_has_role(array['owner','admin','warehouse']));

create policy "quality read" on public.arabesque_quality_checks
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','production','warehouse']));
create policy "quality managed" on public.arabesque_quality_checks
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','production'])) with check (private.arabesque_has_role(array['owner','admin','production']));

create policy "ledger read by finance" on public.arabesque_ledger_entries
 for select to authenticated using (private.arabesque_has_role(array['owner','admin','accountant']));
create policy "ledger managed by finance" on public.arabesque_ledger_entries
 for all to authenticated using (private.arabesque_has_role(array['owner','admin','accountant'])) with check (private.arabesque_has_role(array['owner','admin','accountant']));

create policy "notifications own or owner" on public.arabesque_notifications
 for select to authenticated using (user_id=(select auth.uid()) or private.arabesque_has_role(array['owner','admin']));
create policy "notifications own update" on public.arabesque_notifications
 for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "audit read by owner" on public.arabesque_audit_log
 for select to authenticated using (private.arabesque_has_role(array['owner','admin']));
create policy "audit insert authenticated" on public.arabesque_audit_log
 for insert to authenticated with check (actor=(select auth.uid()));

-- Do not grant anon access. Authenticated users still require role rows.
grant select,insert,update,delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;


-- Enable Supabase Realtime for the operational tables where available.
do $$
declare t text;
begin
 if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
  foreach t in array array[
   'arabesque_employees','arabesque_attendance','arabesque_leave_requests',
   'arabesque_employee_advances','arabesque_payroll_runs','arabesque_inventory_items',
   'arabesque_sales_orders','arabesque_production_orders','arabesque_purchase_orders',
   'arabesque_quality_checks','arabesque_ledger_entries','arabesque_notifications'
  ] loop
   if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename=t
   ) then
    execute format('alter publication supabase_realtime add table public.%I',t);
   end if;
  end loop;
 end if;
end $$;
