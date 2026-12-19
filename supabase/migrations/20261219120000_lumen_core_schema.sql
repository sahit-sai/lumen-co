-- ============================================================
-- Lumen & Co: core agency schema (sprint 1)
--
-- Covers: team & roles, website enquiries (leads) and their pipeline,
-- clients and portal contacts, contracts & services, projects and
-- deliverables with client approval, time tracking, invoicing,
-- payments, expenses, an activity timeline, site media and consent.
--
-- Conventions
--   * uuid primary keys, timestamptz created_at / updated_at
--   * money stored as bigint minor units (paise) + ISO currency, default INR
--   * enumerations as text + CHECK (easy to extend in later sprints)
--   * every foreign key is indexed
--   * RLS on every table; the app server uses the service role
--   * helper functions live in the non-exposed `private` schema
--
-- Backwards compatible with the current site code: leads, lead_events,
-- lead_tasks, lead_documents, site_media and admin_users keep the
-- column names the code reads and writes.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============================================================
-- 1. Team, roles and portal users
-- ============================================================

-- Email allowlist for the admin area (read by the app server).
create table public.admin_users (
  email extensions.citext primary key,
  role text not null default 'admin' check (role in ('owner', 'admin', 'staff')),
  created_at timestamptz not null default now()
);

-- One row per auth user. role decides what they can see.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email extensions.citext not null unique,
  full_name text not null default '',
  avatar_url text not null default '',
  phone text not null default '',
  role text not null default 'client' check (role in ('owner', 'admin', 'staff', 'client')),
  hourly_cost_paise bigint not null default 0 check (hourly_cost_paise >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Role helpers (security definer so RLS policies can call them cheaply
-- without recursing through profiles' own policies).
create or replace function private.current_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p
  where p.id = (select auth.uid()) and p.is_active
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_role() in ('owner', 'admin', 'staff'), false)
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_role() in ('owner', 'admin'), false)
$$;

grant execute on function private.current_role(), private.is_staff(), private.is_admin()
  to authenticated, service_role;

-- Create a profile for every new auth user. Emails on the admin
-- allowlist get their team role automatically.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce((select a.role from public.admin_users a where lower(a.email::text) = lower(new.email)), 'client')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============================================================
-- 2. Clients and their portal contacts
-- ============================================================
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  industry text not null default '',
  website text not null default '',
  city text not null default '',
  gstin text not null default '',
  billing_address text not null default '',
  status text not null default 'onboarding'
    check (status in ('prospect', 'onboarding', 'active', 'paused', 'churned')),
  account_manager_id uuid references public.profiles (id) on delete set null,
  health_score smallint not null default 100 check (health_score between 0 and 100),
  onboarded_on date,
  churned_on date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_account_manager_idx on public.clients (account_manager_id);
create index clients_status_idx on public.clients (status);
create trigger clients_updated_at before update on public.clients
  for each row execute function private.set_updated_at();

create table public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  full_name text not null,
  email extensions.citext not null,
  phone text not null default '',
  job_title text not null default '',
  is_primary boolean not null default false,
  can_approve boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, email)
);
create index client_contacts_profile_idx on public.client_contacts (profile_id);
create index client_contacts_email_idx on public.client_contacts (email);
create unique index client_contacts_one_primary on public.client_contacts (client_id) where is_primary;
create trigger client_contacts_updated_at before update on public.client_contacts
  for each row execute function private.set_updated_at();

-- Which clients the signed-in portal user belongs to.
create or replace function private.my_client_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cc.client_id from public.client_contacts cc
  where cc.profile_id = (select auth.uid())
$$;
grant execute on function private.my_client_ids() to authenticated, service_role;

-- ============================================================
-- 3. Leads (website enquiries) and the sales pipeline
-- ============================================================
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- fields the contact form writes
  name text not null,
  email extensions.citext not null,
  phone text,
  company text,
  website text,
  budget text,
  goal text,
  message text,
  source text not null default 'website'
    check (source in ('website', 'referral', 'inbound', 'instagram_dm', 'cold_outreach', 'ads', 'other')),
  utm jsonb not null default '{}'::jsonb,
  -- pipeline
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'proposal_sent', 'negotiating', 'won', 'lost')),
  lead_score smallint not null default 0 check (lead_score between 0 and 100),
  estimated_value_paise bigint not null default 0 check (estimated_value_paise >= 0),
  currency char(3) not null default 'INR',
  assigned_to uuid references public.profiles (id) on delete set null,
  next_action_at timestamptz,
  lost_reason text not null default '',
  converted_client_id uuid references public.clients (id) on delete set null,
  notes text not null default '',
  next_steps text not null default '',
  portal_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  last_activity_at timestamptz not null default now()
);
create index leads_email_idx on public.leads (email);
create index leads_status_created_idx on public.leads (status, created_at desc);
create index leads_created_idx on public.leads (created_at desc);
create index leads_assigned_idx on public.leads (assigned_to);
create index leads_converted_client_idx on public.leads (converted_client_id);
create trigger leads_updated_at before update on public.leads
  for each row execute function private.set_updated_at();

create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  kind text not null,
  detail text not null default '',
  actor text not null default 'team'
);
create index lead_events_lead_created_idx on public.lead_events (lead_id, created_at desc);

create table public.lead_tasks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  label text not null,
  done boolean not null default false,
  due_on date,
  sort_order integer not null default 0
);
create index lead_tasks_lead_idx on public.lead_tasks (lead_id, sort_order);
create trigger lead_tasks_updated_at before update on public.lead_tasks
  for each row execute function private.set_updated_at();

create table public.lead_documents (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  title text not null,
  path text not null,
  size integer not null default 0,
  client_visible boolean not null default false
);
create index lead_documents_lead_idx on public.lead_documents (lead_id);
create trigger lead_documents_updated_at before update on public.lead_documents
  for each row execute function private.set_updated_at();

-- Bump last_activity_at on the lead whenever an event is logged.
create or replace function private.touch_lead_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leads set last_activity_at = new.created_at where id = new.lead_id;
  return new;
end;
$$;
create trigger lead_events_touch_lead after insert on public.lead_events
  for each row execute function private.touch_lead_activity();

-- ============================================================
-- 4. Services, contracts (retainers) and projects
-- ============================================================
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'other'
    check (category in ('social_media', 'performance_ads', 'content_production', 'seo', 'web', 'branding', 'strategy', 'other')),
  description text not null default '',
  default_price_paise bigint not null default 0 check (default_price_paise >= 0),
  billing_type text not null default 'monthly' check (billing_type in ('monthly', 'one_off', 'hourly')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger services_updated_at before update on public.services
  for each row execute function private.set_updated_at();

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  package_name text not null,
  monthly_value_paise bigint not null default 0 check (monthly_value_paise >= 0),
  currency char(3) not null default 'INR',
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'quarterly', 'annual', 'one_off')),
  start_date date not null default current_date,
  end_date date,
  renewal_date date,
  auto_renew boolean not null default true,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'pending_renewal', 'expired', 'cancelled')),
  version integer not null default 1,
  document_path text not null default '',
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index contracts_client_idx on public.contracts (client_id);
create index contracts_renewal_idx on public.contracts (renewal_date) where status in ('active', 'pending_renewal');
create trigger contracts_updated_at before update on public.contracts
  for each row execute function private.set_updated_at();

create table public.contract_services (
  contract_id uuid not null references public.contracts (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  price_paise bigint not null default 0 check (price_paise >= 0),
  primary key (contract_id, service_id)
);
create index contract_services_service_idx on public.contract_services (service_id);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  contract_id uuid references public.contracts (id) on delete set null,
  name text not null,
  description text not null default '',
  status text not null default 'planned'
    check (status in ('planned', 'active', 'on_hold', 'completed', 'cancelled')),
  lead_id uuid references public.profiles (id) on delete set null,
  start_date date,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_client_idx on public.projects (client_id, status);
create index projects_contract_idx on public.projects (contract_id);
create index projects_lead_idx on public.projects (lead_id);
create trigger projects_updated_at before update on public.projects
  for each row execute function private.set_updated_at();

-- ============================================================
-- 5. Deliverables (tasks) with client approval, and time tracking
-- ============================================================
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  assignee_id uuid references public.profiles (id) on delete set null,
  title text not null,
  description text not null default '',
  deliverable_type text not null default 'other'
    check (deliverable_type in ('post', 'reel', 'ad_creative', 'blog', 'report', 'design', 'video', 'other')),
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'internal_review', 'client_approval', 'changes_requested', 'approved', 'published', 'done')),
  priority smallint not null default 2 check (priority between 1 and 4),
  due_date date,
  preview_url text not null default '',
  client_feedback text not null default '',
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  published_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_client_status_idx on public.tasks (client_id, status);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_assignee_status_idx on public.tasks (assignee_id, status);
create index tasks_approved_by_idx on public.tasks (approved_by);
create index tasks_due_idx on public.tasks (due_date) where status not in ('published', 'done');
create trigger tasks_updated_at before update on public.tasks
  for each row execute function private.set_updated_at();

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  work_date date not null default current_date,
  minutes integer not null check (minutes > 0 and minutes <= 1440),
  billable boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index time_entries_client_date_idx on public.time_entries (client_id, work_date);
create index time_entries_profile_date_idx on public.time_entries (profile_id, work_date);
create index time_entries_task_idx on public.time_entries (task_id);

-- ============================================================
-- 6. Billing: invoices, line items, payments, expenses
-- ============================================================
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  contract_id uuid references public.contracts (id) on delete set null,
  currency char(3) not null default 'INR',
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'partially_paid', 'overdue', 'void')),
  issue_date date not null default current_date,
  due_date date not null,
  subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  paid_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date >= issue_date)
);
create index invoices_client_status_idx on public.invoices (client_id, status);
create index invoices_contract_idx on public.invoices (contract_id);
create index invoices_open_due_idx on public.invoices (due_date) where status in ('sent', 'partially_paid', 'overdue');
create trigger invoices_updated_at before update on public.invoices
  for each row execute function private.set_updated_at();

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  description text not null,
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_price_paise bigint not null default 0 check (unit_price_paise >= 0),
  amount_paise bigint generated always as (round(quantity * unit_price_paise)::bigint) stored,
  sort_order integer not null default 0
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id, sort_order);
create index invoice_items_service_idx on public.invoice_items (service_id);

-- Keep invoices.subtotal_paise equal to the sum of its line items.
create or replace function private.recalc_invoice_subtotal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update public.invoices i
  set subtotal_paise = coalesce((select sum(ii.amount_paise) from public.invoice_items ii where ii.invoice_id = target), 0)
  where i.id = target;
  if tg_op = 'UPDATE' and old.invoice_id is distinct from new.invoice_id then
    update public.invoices i
    set subtotal_paise = coalesce((select sum(ii.amount_paise) from public.invoice_items ii where ii.invoice_id = old.invoice_id), 0)
    where i.id = old.invoice_id;
  end if;
  return null;
end;
$$;
create trigger invoice_items_recalc after insert or update or delete on public.invoice_items
  for each row execute function private.recalc_invoice_subtotal();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete restrict,
  amount_paise bigint not null check (amount_paise > 0),
  method text not null default 'bank_transfer' check (method in ('bank_transfer', 'upi', 'card', 'cash', 'cheque', 'other')),
  reference text not null default '',
  paid_at timestamptz not null default now(),
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_recorded_by_idx on public.payments (recorded_by);
create index payments_paid_at_idx on public.payments (paid_at desc);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete set null,
  category text not null default 'other' check (category in ('ad_spend', 'freelancer', 'tools', 'production', 'travel', 'other')),
  description text not null default '',
  amount_paise bigint not null check (amount_paise > 0),
  currency char(3) not null default 'INR',
  spent_on date not null default current_date,
  receipt_path text not null default '',
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index expenses_client_date_idx on public.expenses (client_id, spent_on);
create index expenses_recorded_by_idx on public.expenses (recorded_by);
create index expenses_spent_on_idx on public.expenses (spent_on);

-- ============================================================
-- 7. Activity timeline (calls, emails, meetings, internal notes)
-- ============================================================
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  channel text not null default 'note' check (channel in ('note', 'email', 'whatsapp', 'call', 'meeting', 'system')),
  summary text not null,
  is_internal boolean not null default true,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (client_id is not null or lead_id is not null)
);
create index activities_client_idx on public.activities (client_id, occurred_at desc);
create index activities_lead_idx on public.activities (lead_id, occurred_at desc);
create index activities_actor_idx on public.activities (actor_id);

-- ============================================================
-- 8. Public website media (reels, creatives, brand logos)
-- ============================================================
create table public.site_media (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null check (kind in ('reel', 'creative', 'brand')),
  src text not null default '',
  title text not null default '',
  subtitle text not null default '',
  poster text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true
);
create index site_media_kind_order_idx on public.site_media (kind, sort_order) where is_published;
create trigger site_media_updated_at before update on public.site_media
  for each row execute function private.set_updated_at();

-- ============================================================
-- 9. Privacy consent records (DPDP Act)
-- ============================================================
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete cascade,
  email extensions.citext,
  policy_version text not null,
  purpose text not null default 'marketing',
  granted boolean not null,
  ip_address inet,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  check (profile_id is not null or email is not null)
);
create index consent_records_profile_idx on public.consent_records (profile_id, created_at desc);
create index consent_records_email_idx on public.consent_records (email);

-- ============================================================
-- 10. Reporting views (security_invoker so RLS still applies)
-- ============================================================
create view public.invoice_balances with (security_invoker = true) as
select
  i.id as invoice_id,
  i.client_id,
  i.invoice_number,
  i.status,
  i.due_date,
  i.total_paise,
  coalesce(sum(p.amount_paise), 0)::bigint as paid_paise,
  (i.total_paise - coalesce(sum(p.amount_paise), 0))::bigint as balance_paise
from public.invoices i
left join public.payments p on p.invoice_id = i.id
group by i.id;

create view public.pipeline_summary with (security_invoker = true) as
select
  status,
  count(*)::int as lead_count,
  sum(estimated_value_paise)::bigint as estimated_value_paise
from public.leads
group by status;

-- ============================================================
-- 11. Grants and row level security
-- ============================================================
-- Start from nothing, then grant only what each role needs.
revoke all on all tables in schema public from anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant insert on public.leads to anon;
grant insert on public.consent_records to anon;
grant select on public.site_media to anon;

alter table public.admin_users enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
alter table public.leads enable row level security;
alter table public.lead_events enable row level security;
alter table public.lead_tasks enable row level security;
alter table public.lead_documents enable row level security;
alter table public.services enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_services enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.time_entries enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.activities enable row level security;
alter table public.site_media enable row level security;
alter table public.consent_records enable row level security;

-- Staff can manage all business data.
do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'client_contacts', 'leads', 'lead_events', 'lead_tasks', 'lead_documents',
    'services', 'contracts', 'contract_services', 'projects', 'tasks', 'time_entries',
    'invoices', 'invoice_items', 'payments', 'expenses', 'activities', 'site_media', 'consent_records'
  ] loop
    execute format(
      'create policy "Staff manage %1$s" on public.%1$I for all to authenticated
         using ((select private.is_staff())) with check ((select private.is_staff()))', t);
  end loop;
end $$;

-- admin_users: only admins.
create policy "Admins manage admin list" on public.admin_users for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- profiles: everyone sees and edits themselves; staff see the team; admins manage roles.
create policy "Read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_staff()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = (select private.current_role()));
create policy "Admins manage profiles" on public.profiles for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Website visitors can submit an enquiry (but cannot pre-set pipeline fields).
create policy "Anyone can send an enquiry" on public.leads for insert to anon, authenticated
  with check (status = 'new' and assigned_to is null and converted_client_id is null);

-- Website visitors can record consent.
create policy "Anyone can record consent" on public.consent_records for insert to anon, authenticated
  with check (true);
create policy "Read own consent" on public.consent_records for select to authenticated
  using (profile_id = (select auth.uid()));

-- Public media list.
create policy "Published media is public" on public.site_media for select to anon, authenticated
  using (is_published);

-- Client portal: read-only access to their own company's data.
create policy "Clients read own company" on public.clients for select to authenticated
  using (id in (select private.my_client_ids()));
create policy "Clients read own contacts" on public.client_contacts for select to authenticated
  using (client_id in (select private.my_client_ids()));
create policy "Clients read own contracts" on public.contracts for select to authenticated
  using (client_id in (select private.my_client_ids()));
create policy "Clients read own projects" on public.projects for select to authenticated
  using (client_id in (select private.my_client_ids()));
create policy "Clients read own deliverables" on public.tasks for select to authenticated
  using (client_id in (select private.my_client_ids())
         and status in ('client_approval', 'changes_requested', 'approved', 'published', 'done'));
create policy "Clients read own invoices" on public.invoices for select to authenticated
  using (client_id in (select private.my_client_ids()) and status <> 'draft');
create policy "Clients read own invoice items" on public.invoice_items for select to authenticated
  using (invoice_id in (select i.id from public.invoices i
                        where i.client_id in (select private.my_client_ids()) and i.status <> 'draft'));
create policy "Clients read own payments" on public.payments for select to authenticated
  using (invoice_id in (select i.id from public.invoices i where i.client_id in (select private.my_client_ids())));
create policy "Clients read shared activity" on public.activities for select to authenticated
  using (not is_internal and client_id in (select private.my_client_ids()));
create policy "Services catalogue readable" on public.services for select to authenticated
  using (is_active);

-- Approvals go through a function so clients can only change approval fields.
create or replace function public.review_deliverable(p_task_id uuid, p_approve boolean, p_feedback text default '')
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.tasks;
begin
  update public.tasks t
  set status = case when p_approve then 'approved' else 'changes_requested' end,
      client_feedback = coalesce(p_feedback, ''),
      approved_by = case when p_approve then (select auth.uid()) else null end,
      approved_at = case when p_approve then now() else null end
  where t.id = p_task_id
    and t.status in ('client_approval', 'changes_requested')
    and t.client_id in (
      select cc.client_id from public.client_contacts cc
      where cc.profile_id = (select auth.uid()) and cc.can_approve)
  returning t.* into result;

  if result.id is null then
    raise exception 'Deliverable not found or not awaiting your approval';
  end if;
  return result;
end;
$$;
revoke execute on function public.review_deliverable(uuid, boolean, text) from public, anon;
grant execute on function public.review_deliverable(uuid, boolean, text) to authenticated;

-- ============================================================
-- 12. Storage buckets (private; served through signed URLs)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('site-videos', 'site-videos', false),
       ('client-files', 'client-files', false)
on conflict (id) do nothing;

create policy "Staff manage site videos" on storage.objects for all to authenticated
  using (bucket_id = 'site-videos' and (select private.is_staff()))
  with check (bucket_id = 'site-videos' and (select private.is_staff()));

create policy "Staff manage client files" on storage.objects for all to authenticated
  using (bucket_id = 'client-files' and (select private.is_staff()))
  with check (bucket_id = 'client-files' and (select private.is_staff()));

-- Client files are stored as <client_id>/<file>; clients can read their own folder.
create policy "Clients read own files" on storage.objects for select to authenticated
  using (bucket_id = 'client-files'
         and (storage.foldername(name))[1] in (select c::text from private.my_client_ids() c));
