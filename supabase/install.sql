-- Included from supabase/migrations/202612230001_foundation.sql
create extension if not exists "pgcrypto";

create type public.app_role as enum (
  'super_admin','director','factory_manager','production_manager','production_supervisor',
  'warehouse_staff','purchasing_staff','qc_staff','hr_staff','finance_staff','shipping_staff','operator'
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  address text,
  phone text,
  email text,
  tax_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  code text not null,
  name text not null,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, code)
);

create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references public.companies(id),
  branch_id uuid references public.branches(id),
  full_name text not null,
  role app_role not null default 'operator',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  module text not null,
  action text not null
);

create table public.role_permissions (
  role app_role not null,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key(role, permission_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  code text not null,
  name text not null,
  contact_name text,
  email text,
  phone text,
  address text,
  status text not null default 'active',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, code)
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  code text not null,
  name text not null,
  contact_name text,
  email text,
  phone text,
  address text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, code)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  sku text not null,
  name text not null,
  category text,
  uom text not null default 'pcs',
  size text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, sku)
);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  code text not null,
  name text not null,
  category text,
  uom text not null,
  minimum_stock numeric(18,4) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, code)
);

create table public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  branch_id uuid references public.branches(id),
  order_number text not null,
  customer_id uuid not null references public.customers(id),
  status text not null default 'draft',
  order_date date not null default current_date,
  deadline date,
  notes text,
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, order_number)
);

create table public.sales_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sales_orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check(quantity > 0),
  size text,
  color text,
  unit_price numeric(18,4) not null check(unit_price >= 0),
  created_at timestamptz not null default now()
);

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  sales_order_id uuid references public.sales_orders(id),
  work_order_number text not null,
  product_id uuid not null references public.products(id),
  quantity integer not null check(quantity > 0),
  line_name text,
  status text not null default 'planned',
  planned_start timestamptz,
  planned_end timestamptz,
  actual_start timestamptz,
  actual_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, work_order_number)
);

create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  material_id uuid not null references public.materials(id),
  type text not null,
  quantity numeric(18,4) not null,
  reference_type text,
  reference_id uuid,
  note text,
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.qc_inspections (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  work_order_id uuid references public.work_orders(id),
  inspection_type text not null,
  stage text,
  quantity_checked integer not null default 0,
  quantity_passed integer not null default 0,
  quantity_defect integer not null default 0,
  result text not null,
  notes text,
  inspector_id uuid references public.user_profiles(id),
  inspected_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles(id),
  title text not null,
  body text,
  category text not null default 'general',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id),
  user_id uuid references public.user_profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

create index on public.customers(company_id, deleted_at);
create index on public.sales_orders(company_id, status, deadline);
create index on public.work_orders(company_id, status);
create index on public.inventory_transactions(company_id, material_id, created_at desc);
create index on public.audit_logs(company_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger companies_updated_at before update on public.companies for each row execute function public.set_updated_at();
create trigger branches_updated_at before update on public.branches for each row execute function public.set_updated_at();
create trigger user_profiles_updated_at before update on public.user_profiles for each row execute function public.set_updated_at();
create trigger customers_updated_at before update on public.customers for each row execute function public.set_updated_at();
create trigger suppliers_updated_at before update on public.suppliers for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger materials_updated_at before update on public.materials for each row execute function public.set_updated_at();
create trigger sales_orders_updated_at before update on public.sales_orders for each row execute function public.set_updated_at();
create trigger work_orders_updated_at before update on public.work_orders for each row execute function public.set_updated_at();

alter table public.companies enable row level security;
alter table public.branches enable row level security;
alter table public.user_profiles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.materials enable row level security;
alter table public.sales_orders enable row level security;
alter table public.sales_order_items enable row level security;
alter table public.work_orders enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.qc_inspections enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.current_company_id()
returns uuid language sql stable security definer set search_path = public as $$
  select company_id from public.user_profiles where id = auth.uid()
$$;

create policy "company isolation" on public.customers
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.suppliers
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.products
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.materials
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.sales_orders
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.work_orders
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.inventory_transactions
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company isolation" on public.qc_inspections
for all using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "own profile" on public.user_profiles
for select using (id = auth.uid() or company_id = public.current_company_id());

create policy "own notifications" on public.notifications
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Included from supabase/migrations/202612230002_erp_expansion.sql
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz, unique(company_id, code)
);
create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  department_id uuid references public.departments(id), code text not null, name text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  branch_id uuid references public.branches(id), code text not null, name text not null, address text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(company_id, code)
);
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.measurement_units (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.product_sizes (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.product_colors (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, hex_code text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.expeditions (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, phone text, email text, status text not null default 'active',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, machine_type text, location text,
  status text not null default 'operational', last_maintenance_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  supplier_id uuid references public.suppliers(id), po_number text not null, status text not null default 'draft',
  order_date date not null default current_date, expected_date date, total_amount numeric(18,4) not null default 0,
  created_by uuid references public.user_profiles(id), created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(company_id, po_number)
);
create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  material_id uuid not null references public.materials(id),
  quantity numeric(18,4) not null check(quantity > 0),
  received_quantity numeric(18,4) not null default 0 check(received_quantity >= 0 and received_quantity <= quantity),
  unit_price numeric(18,4) not null default 0 check(unit_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create table if not exists public.purchase_requisitions (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  requisition_number text not null, status text not null default 'draft', requested_date date not null default current_date,
  required_date date, notes text, created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  nik text not null, full_name text not null, gender text, phone text, address text,
  position text, department_id uuid references public.departments(id), join_date date,
  employment_status text not null default 'active', created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(company_id, nik)
);

create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  employee_id uuid not null references public.employees(id), attendance_date date not null,
  check_in timestamptz, check_out timestamptz, status text not null default 'present', notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(employee_id, attendance_date)
);
create table if not exists public.payroll_periods (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  period_name text not null, start_date date not null, end_date date not null,
  status text not null default 'draft', created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.payroll_records (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  payroll_period_id uuid not null references public.payroll_periods(id),
  employee_id uuid not null references public.employees(id), base_salary numeric(18,4) not null default 0,
  allowances numeric(18,4) not null default 0, deductions numeric(18,4) not null default 0,
  overtime numeric(18,4) not null default 0, bonus numeric(18,4) not null default 0,
  net_salary numeric(18,4) not null default 0, status text not null default 'draft',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.product_boms (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  product_id uuid not null references public.products(id), material_id uuid not null references public.materials(id),
  quantity numeric(18,4) not null check(quantity >= 0), uom text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.production_stages (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  work_order_id uuid not null references public.work_orders(id), stage_name text not null,
  processed_quantity integer not null default 0, completed_quantity integer not null default 0,
  defect_quantity integer not null default 0, responsible_id uuid references public.user_profiles(id),
  started_at timestamptz, finished_at timestamptz, status text not null default 'pending', notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  sales_order_id uuid references public.sales_orders(id), expedition_id uuid references public.expeditions(id),
  shipment_number text not null, tracking_number text, status text not null default 'draft',
  shipped_at timestamptz, delivered_at timestamptz, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(company_id, shipment_number)
);
create table if not exists public.chart_of_accounts (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  code text not null, name text not null, account_type text not null, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique(company_id, code)
);
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  account_id uuid not null references public.chart_of_accounts(id), entry_number text not null,
  entry_date date not null default current_date, description text, debit numeric(18,4) not null default 0,
  credit numeric(18,4) not null default 0, reference_type text, reference_id uuid,
  created_by uuid references public.user_profiles(id), created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  title text not null, document_type text not null, storage_path text not null, version integer not null default 1,
  status text not null default 'active', uploaded_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  entity_type text not null, entity_id uuid not null, status text not null default 'pending',
  requested_by uuid references public.user_profiles(id), approved_by uuid references public.user_profiles(id),
  requested_at timestamptz not null default now(), resolved_at timestamptz, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create trigger departments_updated_at before update on public.departments for each row execute function public.set_updated_at();
create trigger divisions_updated_at before update on public.divisions for each row execute function public.set_updated_at();
create trigger warehouses_updated_at before update on public.warehouses for each row execute function public.set_updated_at();
create trigger product_categories_updated_at before update on public.product_categories for each row execute function public.set_updated_at();
create trigger measurement_units_updated_at before update on public.measurement_units for each row execute function public.set_updated_at();
create trigger product_sizes_updated_at before update on public.product_sizes for each row execute function public.set_updated_at();
create trigger product_colors_updated_at before update on public.product_colors for each row execute function public.set_updated_at();
create trigger expeditions_updated_at before update on public.expeditions for each row execute function public.set_updated_at();
create trigger machines_updated_at before update on public.machines for each row execute function public.set_updated_at();
create trigger purchase_orders_updated_at before update on public.purchase_orders for each row execute function public.set_updated_at();
create trigger purchase_order_items_updated_at before update on public.purchase_order_items for each row execute function public.set_updated_at();
create trigger purchase_requisitions_updated_at before update on public.purchase_requisitions for each row execute function public.set_updated_at();
create trigger employees_updated_at before update on public.employees for each row execute function public.set_updated_at();
create trigger attendances_updated_at before update on public.attendances for each row execute function public.set_updated_at();
create trigger payroll_periods_updated_at before update on public.payroll_periods for each row execute function public.set_updated_at();
create trigger payroll_records_updated_at before update on public.payroll_records for each row execute function public.set_updated_at();
create trigger product_boms_updated_at before update on public.product_boms for each row execute function public.set_updated_at();
create trigger production_stages_updated_at before update on public.production_stages for each row execute function public.set_updated_at();
create trigger shipments_updated_at before update on public.shipments for each row execute function public.set_updated_at();
create trigger chart_of_accounts_updated_at before update on public.chart_of_accounts for each row execute function public.set_updated_at();
create trigger journal_entries_updated_at before update on public.journal_entries for each row execute function public.set_updated_at();
create trigger documents_updated_at before update on public.documents for each row execute function public.set_updated_at();
create trigger approvals_updated_at before update on public.approvals for each row execute function public.set_updated_at();

alter table public.departments enable row level security;
alter table public.divisions enable row level security;
alter table public.warehouses enable row level security;
alter table public.product_categories enable row level security;
alter table public.measurement_units enable row level security;
alter table public.product_sizes enable row level security;
alter table public.product_colors enable row level security;
alter table public.expeditions enable row level security;
alter table public.machines enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;
alter table public.purchase_requisitions enable row level security;
alter table public.employees enable row level security;
alter table public.attendances enable row level security;
alter table public.payroll_periods enable row level security;
alter table public.payroll_records enable row level security;
alter table public.product_boms enable row level security;
alter table public.production_stages enable row level security;
alter table public.shipments enable row level security;
alter table public.chart_of_accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.documents enable row level security;
alter table public.approvals enable row level security;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'departments','divisions','warehouses','product_categories','measurement_units','product_sizes','product_colors',
    'expeditions','machines','purchase_orders','purchase_order_items','purchase_requisitions','employees','attendances','payroll_periods',
    'payroll_records','product_boms','production_stages','shipments','chart_of_accounts','journal_entries','documents','approvals'
  ] loop
    execute format('create policy "company isolation" on public.%I for all using (company_id = public.current_company_id()) with check (company_id = public.current_company_id())', table_name);
  end loop;
end $$;

-- Included from supabase/migrations/202612230003_seed.sql
insert into public.companies (code, name, address)
values ('SGR', 'SIMGARMEN Garment', 'Indonesia')
on conflict (code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.branches (company_id, code, name, address)
select id, 'PAB01', 'Pabrik Utama', 'Indonesia' from company
on conflict (company_id, code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.departments (company_id, code, name)
select id, 'PROD', 'Produksi' from company
on conflict (company_id, code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.customers (company_id, code, name, contact_name, email, phone, status)
select id, 'CUS001', 'PT Fashion Indonesia', 'Purchasing Manager', 'purchasing@example.com', '0215551001', 'active'
from company on conflict (company_id, code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.suppliers (company_id, code, name, contact_name, email, phone, status)
select id, 'SUP001', 'PT Tekstil Nusantara', 'Sales Manager', 'sales@example.com', '0215552001', 'active'
from company on conflict (company_id, code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.products (company_id, sku, name, category, uom, size, color)
select id, 'PROD001', 'Kaos Polo', 'Pakaian Atas', 'pcs', 'M', 'Navy'
from company on conflict (company_id, sku) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.materials (company_id, code, name, category, uom, minimum_stock)
select id, 'MAT001', 'Kain Cotton Combed', 'Fabric', 'm', 100
from company on conflict (company_id, code) do nothing;

with company as (select id from public.companies where code = 'SGR')
insert into public.chart_of_accounts (company_id, code, name, account_type)
select id, '1001', 'Kas', 'asset' from company
on conflict (company_id, code) do nothing;

insert into public.permissions (code, module, action)
select module_name || ':' || action_name, module_name, action_name
from unnest(array[
  'master','divisions','warehouses','products','categories','units','sizes','colors','movements',
  'orders','production','inventory','procurement','quality','customers','hr','attendance',
  'payroll','shipping','finance','journals','documents','maintenance','users','requisitions',
  'bom','approvals','suppliers','expeditions','notifications','audit'
]) as modules(module_name)
cross join unnest(array['read','create','update','delete']) as actions(action_name)
on conflict (code) do nothing;

insert into public.role_permissions (role, permission_id)
select 'super_admin'::public.app_role, id from public.permissions
on conflict do nothing;

insert into public.role_permissions (role, permission_id)
select 'director'::public.app_role, id from public.permissions where action = 'read'
on conflict do nothing;

with role_modules(role_name, module_names) as (
  values
    ('factory_manager', array['master','divisions','warehouses','products','categories','units','sizes','colors','orders','production','inventory','movements','procurement','quality','customers','shipping','maintenance','requisitions','bom','suppliers','expeditions','approvals','documents']),
    ('production_manager', array['orders','production','inventory','movements','quality','bom','documents']),
    ('production_supervisor', array['production','quality','documents']),
    ('warehouse_staff', array['inventory','movements','warehouses','shipping','documents']),
    ('purchasing_staff', array['procurement','requisitions','suppliers','inventory','movements','documents']),
    ('qc_staff', array['quality','documents']),
    ('hr_staff', array['hr','attendance','payroll','documents']),
    ('finance_staff', array['finance','journals','payroll','documents']),
    ('shipping_staff', array['shipping','orders','expeditions','products','documents']),
    ('operator', array['production','attendance','documents'])
)
insert into public.role_permissions(role, permission_id)
select role_name::public.app_role, p.id
from role_modules rm
join public.permissions p on p.module = any(rm.module_names)
where p.action in (
  'read',
  case when rm.role_name in ('factory_manager','production_manager','purchasing_staff','hr_staff','finance_staff') then 'create' else 'read' end,
  case when rm.role_name in ('factory_manager','production_manager','production_supervisor','warehouse_staff','purchasing_staff','qc_staff','hr_staff','finance_staff','shipping_staff','operator') then 'update' else 'read' end
)
on conflict do nothing;

insert into public.role_permissions(role, permission_id)
select role_name::public.app_role, p.id
from (values
  ('production_supervisor', 'products'),
  ('production_supervisor', 'orders'),
  ('shipping_staff', 'products'),
  ('qc_staff', 'production'),
  ('qc_staff', 'products'),
  ('finance_staff', 'hr')
) as required_lookup(role_name, module_name)
join public.permissions p on p.module = required_lookup.module_name and p.action = 'read'
on conflict do nothing;

insert into public.role_permissions(role, permission_id)
select 'director'::public.app_role, id
from public.permissions
where module = 'approvals' and action in ('create','update')
on conflict do nothing;

insert into public.role_permissions(role, permission_id)
select role_name::public.app_role, p.id
from unnest(enum_range(null::public.app_role)) as roles(role_name)
join public.permissions p on p.module = 'notifications' and p.action in ('read','create','update')
on conflict do nothing;

-- Included from supabase/migrations/202612230004_security_workflows.sql
create or replace function public.has_role_permission(
  requested_role public.app_role,
  requested_code text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.role_permissions rp
    join public.permissions p on p.id = rp.permission_id
    where rp.role = requested_role and p.code = requested_code
  )
$$;

create or replace function public.can_access_module(requested_module text, requested_action text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles up
    where up.id = auth.uid()
      and up.is_active
      and (
        up.role = 'super_admin'
        or public.has_role_permission(up.role, requested_module || ':' || requested_action)
      )
  )
$$;

insert into public.role_permissions(role, permission_id)
select role_name::public.app_role, p.id
from (values
  ('warehouse_staff', 'movements'),
  ('qc_staff', 'quality'),
  ('shipping_staff', 'shipping')
) as required_workflow_permissions(role_name, module_name)
join public.permissions p
  on p.module = required_workflow_permissions.module_name
 and p.action = 'create'
on conflict do nothing;

create table if not exists public.payroll_payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  payroll_record_id uuid not null unique references public.payroll_records(id),
  amount numeric(18,4) not null check (amount >= 0),
  payment_method text not null check (payment_method in ('bank_transfer','cash','other')),
  reference text,
  paid_at timestamptz not null default now(),
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);
alter table public.payroll_payments enable row level security;

create table if not exists public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  machine_id uuid not null references public.machines(id),
  maintenance_type text not null,
  description text,
  scheduled_at timestamptz,
  completed_at timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','cancelled')),
  cost numeric(18,4) not null default 0 check (cost >= 0),
  technician text,
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (completed_at is null or scheduled_at is null or completed_at >= scheduled_at)
);
alter table public.maintenance_records enable row level security;
create index if not exists maintenance_records_machine_date_idx
  on public.maintenance_records(company_id, machine_id, scheduled_at desc);
create trigger maintenance_records_updated_at
before update on public.maintenance_records
for each row execute function public.set_updated_at();

create or replace function public.guard_maintenance_record()
returns trigger
language plpgsql
as $$
declare status_change_allowed boolean;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'scheduled' then raise exception 'New maintenance records must begin as scheduled'; end if;
  elsif new.status is distinct from old.status then
    status_change_allowed :=
      (old.status = 'scheduled' and new.status in ('in_progress','completed','cancelled'))
      or (old.status = 'in_progress' and new.status in ('completed','cancelled'));
    if not coalesce(status_change_allowed, false) then
      raise exception 'Invalid maintenance status transition: % -> %', old.status, new.status;
    end if;
  end if;
  if new.status = 'completed' and new.completed_at is null then
    new.completed_at := now();
  end if;
  return new;
end;
$$;

create trigger maintenance_record_status_guard
before insert or update on public.maintenance_records
for each row execute function public.guard_maintenance_record();

create or replace function public.sync_machine_maintenance_date()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare target_machine uuid;
begin
  if tg_op = 'UPDATE' and old.machine_id is distinct from new.machine_id then
    target_machine := old.machine_id;
    update public.machines
    set last_maintenance_at = (
      select max(completed_at) from public.maintenance_records
      where machine_id = target_machine and status = 'completed' and deleted_at is null
    )
    where id = target_machine and company_id = old.company_id;
  end if;
  target_machine := new.machine_id;
  update public.machines
  set last_maintenance_at = (
    select max(completed_at) from public.maintenance_records
    where machine_id = target_machine and status = 'completed' and deleted_at is null
  )
  where id = target_machine and company_id = new.company_id;
  return new;
end;
$$;

create trigger maintenance_record_machine_sync
after insert or update on public.maintenance_records
for each row execute function public.sync_machine_maintenance_date();

create table if not exists public.customer_contracts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  customer_id uuid not null references public.customers(id),
  contract_number text not null,
  title text not null,
  start_date date not null,
  end_date date,
  status text not null default 'draft' check (status in ('draft','active','expired','terminated')),
  payment_terms text,
  delivery_terms text,
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique(company_id, contract_number),
  check (end_date is null or end_date >= start_date)
);
alter table public.customer_contracts enable row level security;
create index if not exists customer_contracts_customer_idx
  on public.customer_contracts(company_id, customer_id, end_date);
create trigger customer_contracts_updated_at
before update on public.customer_contracts
for each row execute function public.set_updated_at();

create table if not exists public.shipment_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  package_count integer not null default 1 check (package_count > 0),
  gross_weight numeric(18,4) not null default 0 check (gross_weight >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.shipment_items enable row level security;
create index if not exists shipment_items_shipment_idx
  on public.shipment_items(company_id, shipment_id);
create trigger shipment_items_updated_at
before update on public.shipment_items
for each row execute function public.set_updated_at();

create or replace function public.create_document_version(
  target_title text,
  target_document_type text,
  target_storage_path text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_company uuid := public.current_company_id();
  next_version integer;
  document_id uuid;
begin
  if not public.can_access_module('documents','create') then
    raise exception 'Document create permission required';
  end if;
  if target_title is null or length(trim(target_title)) < 2
     or target_document_type is null or length(trim(target_document_type)) < 2 then
    raise exception 'Document title and type must contain at least two characters';
  end if;
  if target_company is null or target_storage_path is null
     or split_part(target_storage_path, '/', 1) <> target_company::text
     or position('/' in target_storage_path) = 0 then
    raise exception 'Document storage path must belong to the active company';
  end if;
  perform pg_advisory_xact_lock(hashtext(
    target_company::text || ':' || lower(trim(target_title)) || ':' || lower(trim(target_document_type))
  ));
  select coalesce(max(version), 0) + 1 into next_version
  from public.documents
  where company_id = target_company
    and lower(title) = lower(trim(target_title))
    and lower(document_type) = lower(trim(target_document_type));

  insert into public.documents(company_id, title, document_type, storage_path, version, status, uploaded_by)
  values (target_company, trim(target_title), trim(target_document_type), target_storage_path, next_version, 'active', auth.uid())
  returning id into document_id;
  return document_id;
end;
$$;

create index if not exists documents_version_lookup_idx
  on public.documents(company_id, lower(title), lower(document_type), version desc);

revoke all on function public.create_document_version(text, text, text) from public;
grant execute on function public.create_document_version(text, text, text) to authenticated;

create or replace function public.create_balanced_journal_entry(
  target_entry_number text,
  target_entry_date date,
  target_description text,
  target_lines jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_company uuid := public.current_company_id();
  journal_line record;
  debit_total numeric(18,4) := 0;
  credit_total numeric(18,4) := 0;
begin
  if not public.can_access_module('journals','create') then
    raise exception 'Journal create permission required';
  end if;
  if target_company is null or target_entry_number is null or length(trim(target_entry_number)) < 2
     or length(trim(target_entry_number)) > 80 then
    raise exception 'Active company and a valid journal number are required';
  end if;
  if target_entry_date is null then raise exception 'Journal date is required'; end if;
  if length(coalesce(target_description, '')) > 500 then raise exception 'Journal description is too long'; end if;
  if target_lines is null or jsonb_typeof(target_lines) <> 'array' or jsonb_array_length(target_lines) < 2 or jsonb_array_length(target_lines) > 30 then
    raise exception 'A journal must contain 2 to 30 lines';
  end if;

  perform pg_advisory_xact_lock(hashtext(target_company::text || ':' || lower(trim(target_entry_number))));
  if exists (
    select 1 from public.journal_entries
    where company_id = target_company and lower(trim(entry_number)) = lower(trim(target_entry_number))
  ) then
    raise exception 'Journal number already exists in this company';
  end if;

  for journal_line in
    select account_id, debit, credit
    from jsonb_to_recordset(target_lines) as line(account_id uuid, debit numeric, credit numeric)
  loop
    if journal_line.account_id is null or journal_line.debit is null or journal_line.credit is null then
      raise exception 'Each journal line requires an account, debit, and credit amount';
    end if;
    if journal_line.debit::text in ('NaN','Infinity','-Infinity')
       or journal_line.credit::text in ('NaN','Infinity','-Infinity')
       or journal_line.debit < 0 or journal_line.credit < 0
       or (journal_line.debit = 0 and journal_line.credit = 0)
       or (journal_line.debit > 0 and journal_line.credit > 0) then
      raise exception 'Each journal line must have exactly one positive debit or credit amount';
    end if;
    if not exists (
      select 1 from public.chart_of_accounts
      where id = journal_line.account_id and company_id = target_company
        and is_active and deleted_at is null
    ) then
      raise exception 'Journal account is inactive or does not belong to this company';
    end if;
    debit_total := debit_total + journal_line.debit;
    credit_total := credit_total + journal_line.credit;
  end loop;
  if debit_total <> credit_total then
    raise exception 'Journal debit and credit totals must match';
  end if;

  insert into public.journal_entries(
    company_id, entry_number, entry_date, description, account_id, debit, credit, created_by
  )
  select target_company, trim(target_entry_number), target_entry_date, nullif(trim(target_description), ''),
    line.account_id, line.debit, line.credit, auth.uid()
  from jsonb_to_recordset(target_lines) as line(account_id uuid, debit numeric, credit numeric);
end;
$$;

revoke all on function public.create_balanced_journal_entry(text, date, text, jsonb) from public;
grant execute on function public.create_balanced_journal_entry(text, date, text, jsonb) to authenticated;

create or replace function public.prevent_journal_entry_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Journal entries are immutable; create a correcting journal instead';
end;
$$;

drop trigger if exists journal_entries_immutable on public.journal_entries;
create trigger journal_entries_immutable
before update or delete on public.journal_entries
for each row execute function public.prevent_journal_entry_mutation();

create policy "authenticated can read permission catalog"
on public.permissions for select to authenticated using (true);

create policy "authenticated can read role grants"
on public.role_permissions for select to authenticated using (true);

create policy "super admins manage role grants"
on public.role_permissions for all to authenticated
using (exists (
  select 1 from public.user_profiles up
  where up.id = auth.uid() and up.role = 'super_admin' and up.is_active
))
with check (exists (
  select 1 from public.user_profiles up
  where up.id = auth.uid() and up.role = 'super_admin' and up.is_active
));

create or replace function public.replace_role_permissions(
  target_role public.app_role,
  permission_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role = 'super_admin' and is_active
  ) then
    raise exception 'Only an active Super Admin can manage role permissions';
  end if;
  if target_role = 'super_admin' then
    raise exception 'Super Admin permissions cannot be removed';
  end if;
  delete from public.role_permissions where role = target_role;
  insert into public.role_permissions(role, permission_id)
  select target_role, requested.permission_id
  from unnest(coalesce(permission_ids, array[]::uuid[])) as requested(permission_id)
  join public.permissions p on p.id = requested.permission_id
  on conflict do nothing;
end;
$$;

revoke all on function public.replace_role_permissions(public.app_role, uuid[]) from public;
grant execute on function public.replace_role_permissions(public.app_role, uuid[]) to authenticated;

create policy "company can read own company"
on public.companies for select to authenticated
using (id = public.current_company_id());

create policy "company manages own branches"
on public.branches for all to authenticated
using (company_id = public.current_company_id())
with check (company_id = public.current_company_id());

create policy "company can read audit log"
on public.audit_logs for select to authenticated
using (company_id = public.current_company_id() and public.can_access_module('audit','read'));

create policy "sales order items company isolation"
on public.sales_order_items for all to authenticated
using (exists (
  select 1 from public.sales_orders so
  where so.id = order_id and so.company_id = public.current_company_id()
    and public.can_access_module('orders','read')
))
with check (exists (
  select 1 from public.sales_orders so
  where so.id = order_id and so.company_id = public.current_company_id()
    and public.can_access_module('orders','create')
));

drop policy if exists "company isolation" on public.inventory_transactions;
create policy "company can read inventory ledger"
on public.inventory_transactions for select to authenticated
using (company_id = public.current_company_id() and public.can_access_module('movements','read'));
create policy "company can append inventory ledger"
on public.inventory_transactions for insert to authenticated
with check (company_id = public.current_company_id() and public.can_access_module('movements','create'));

create or replace function public.enforce_inventory_ledger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  available numeric(18,4);
begin
  if tg_op <> 'INSERT' then
    raise exception 'Inventory ledger entries are immutable; record a compensating transaction instead';
  end if;

  if new.quantity <= 0 then
    raise exception 'Inventory transaction quantity must be greater than zero';
  end if;

  if new.type not in ('in','out','adjustment_in','adjustment_out','transfer_in','transfer_out','purchase_receipt','production_issue','production_return') then
    raise exception 'Unsupported inventory transaction type: %', new.type;
  end if;
  if new.type = 'purchase_receipt'
     and coalesce(current_setting('app.receiving_purchase_order', true), 'false') <> 'true' then
    raise exception 'Purchase receipts can only be recorded through the purchase order receiving workflow';
  end if;

  if new.type in ('out','adjustment_out','transfer_out','production_issue') then
    perform pg_advisory_xact_lock(hashtext(new.company_id::text || ':' || new.material_id::text));
    select coalesce(sum(
      case
        when type in ('in','adjustment_in','transfer_in','purchase_receipt','production_return') then quantity
        when type in ('out','adjustment_out','transfer_out','production_issue') then -quantity
        else 0
      end
    ), 0)
    into available
    from public.inventory_transactions
    where company_id = new.company_id and material_id = new.material_id;

    if available < new.quantity then
      raise exception 'Insufficient material stock. Available: %, requested: %', available, new.quantity;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists inventory_ledger_guard on public.inventory_transactions;
create trigger inventory_ledger_guard
before insert or update or delete on public.inventory_transactions
for each row execute function public.enforce_inventory_ledger();

create or replace function public.enforce_payroll_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare payroll public.payroll_records%rowtype;
begin
  if tg_op <> 'INSERT' then
    raise exception 'Payroll payment records are immutable';
  end if;
  if coalesce(current_setting('app.recording_payroll_payment', true), 'false') <> 'true' then
    raise exception 'Payroll payments can only be recorded through the payment workflow';
  end if;
  select * into payroll from public.payroll_records
  where id = new.payroll_record_id and company_id = new.company_id
  for update;
  if not found or payroll.status <> 'approved' then
    raise exception 'Only approved payroll records can be paid';
  end if;
  if new.amount is distinct from payroll.net_salary then
    raise exception 'Payment amount must match the approved net salary';
  end if;
  return new;
end;
$$;

create trigger payroll_payment_guard
before insert or update or delete on public.payroll_payments
for each row execute function public.enforce_payroll_payment();

create policy "company can read payroll payments"
on public.payroll_payments for select to authenticated
using (company_id = public.current_company_id() and public.can_access_module('payroll','read'));

create or replace function public.record_payroll_payment(
  target_payroll_record uuid,
  target_payment_method text,
  target_reference text default null,
  target_paid_at timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  payroll public.payroll_records%rowtype;
  payment_id uuid;
begin
  if not public.can_access_module('payroll','update') then
    raise exception 'Payroll update permission required';
  end if;
  if target_payment_method not in ('bank_transfer','cash','other') then
    raise exception 'Unsupported payroll payment method';
  end if;
  select * into payroll
  from public.payroll_records
  where id = target_payroll_record and company_id = public.current_company_id()
  for update;
  if not found or payroll.status <> 'approved' then
    raise exception 'Only approved payroll records can be paid';
  end if;

  perform set_config('app.recording_payroll_payment', 'true', true);
  insert into public.payroll_payments(
    company_id, payroll_record_id, amount, payment_method, reference, paid_at, created_by
  ) values (
    payroll.company_id, payroll.id, payroll.net_salary, target_payment_method,
    nullif(trim(target_reference), ''), coalesce(target_paid_at, now()), auth.uid()
  ) returning id into payment_id;
  update public.payroll_records set status = 'paid'
  where id = payroll.id and company_id = payroll.company_id;
  return payment_id;
end;
$$;

revoke all on function public.record_payroll_payment(uuid, text, text, timestamptz) from public;
grant execute on function public.record_payroll_payment(uuid, text, text, timestamptz) to authenticated;

create or replace view public.inventory_stock_balances
with (security_invoker = true)
as
select
  m.id as material_id,
  m.company_id,
  m.code,
  m.name,
  m.uom,
  m.minimum_stock,
  coalesce(sum(
    case
      when t.type in ('in','adjustment_in','transfer_in','purchase_receipt','production_return') then t.quantity
      when t.type in ('out','adjustment_out','transfer_out','production_issue') then -t.quantity
      else 0
    end
  ), 0)::numeric(18,4) as quantity_on_hand
from public.materials m
left join public.inventory_transactions t
  on t.material_id = m.id and t.company_id = m.company_id
where m.deleted_at is null
group by m.id, m.company_id, m.code, m.name, m.uom, m.minimum_stock;

create or replace view public.trial_balance
with (security_invoker = true)
as
select
  account.company_id,
  account.id as account_id,
  account.code as account_code,
  account.name as account_name,
  account.account_type,
  coalesce(sum(entry.debit), 0)::numeric(18,4) as debit_total,
  coalesce(sum(entry.credit), 0)::numeric(18,4) as credit_total,
  greatest(coalesce(sum(entry.debit - entry.credit), 0), 0)::numeric(18,4) as debit_balance,
  greatest(coalesce(sum(entry.credit - entry.debit), 0), 0)::numeric(18,4) as credit_balance
from public.chart_of_accounts account
left join public.journal_entries entry
  on entry.account_id = account.id
  and entry.company_id = account.company_id
  and entry.deleted_at is null
where account.deleted_at is null and account.is_active
group by account.company_id, account.id, account.code, account.name, account.account_type;

create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  row_data jsonb;
  record_company_id uuid;
begin
  row_data := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  record_company_id := nullif(row_data ->> 'company_id', '')::uuid;
  if record_company_id is null and tg_table_name = 'sales_order_items' then
    select company_id into record_company_id
    from public.sales_orders
    where id = (row_data ->> 'order_id')::uuid;
  end if;

  insert into public.audit_logs(company_id, user_id, action, entity_type, entity_id, old_data, new_data)
  values (
    record_company_id,
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    coalesce((row_data ->> 'id')::uuid, null),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

do $$
declare
  target_table text;
  audited_tables text[] := array[
    'branches','customers','suppliers','products','materials','sales_orders','sales_order_items','purchase_order_items','payroll_payments','maintenance_records','customer_contracts','shipment_items',
    'work_orders','qc_inspections','inventory_transactions','departments','divisions','warehouses',
    'product_categories','measurement_units','product_sizes','product_colors','expeditions','machines',
    'purchase_orders','purchase_requisitions','employees','attendances','payroll_periods','payroll_records',
    'product_boms','production_stages','shipments','chart_of_accounts','journal_entries','documents','approvals'
  ];
begin
  foreach target_table in array audited_tables loop
    execute format('drop trigger if exists audit_%I on public.%I', target_table, target_table);
    execute format(
      'create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.write_audit_log()',
      target_table, target_table
    );
  end loop;
end
$$;

create index if not exists inventory_transactions_material_company_idx
on public.inventory_transactions(company_id, material_id);
create index if not exists sales_orders_customer_idx
on public.sales_orders(company_id, customer_id);
create index if not exists work_orders_product_idx
on public.work_orders(company_id, product_id);
create index if not exists purchase_order_items_order_idx
on public.purchase_order_items(company_id, purchase_order_id);
create index if not exists journal_entries_account_date_idx
on public.journal_entries(company_id, account_id, entry_date);

alter table public.sales_orders
  add column if not exists total_amount numeric(18,4) not null default 0;

alter table public.qc_inspections
  add constraint qc_quantity_integrity
  check (quantity_checked >= 0 and quantity_passed >= 0 and quantity_defect >= 0
    and quantity_passed + quantity_defect <= quantity_checked);

alter table public.journal_entries
  add constraint journal_debit_credit_integrity
  check (debit >= 0 and credit >= 0 and ((debit > 0) <> (credit > 0)));

create or replace function public.recalculate_sales_order_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order_id uuid;
begin
  if tg_op in ('UPDATE','DELETE') then
    update public.sales_orders so
    set total_amount = coalesce((
      select sum(quantity * unit_price)
      from public.sales_order_items
      where order_id = old.order_id
    ), 0)
    where so.id = old.order_id;
  end if;
  if tg_op in ('INSERT','UPDATE') then
    update public.sales_orders so
    set total_amount = coalesce((
      select sum(quantity * unit_price)
      from public.sales_order_items
      where order_id = new.order_id
    ), 0)
    where so.id = new.order_id;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists sales_order_items_total on public.sales_order_items;
create trigger sales_order_items_total
after insert or update or delete on public.sales_order_items
for each row execute function public.recalculate_sales_order_total();

create or replace function public.recalculate_purchase_order_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE','DELETE') then
    update public.purchase_orders po
    set total_amount = coalesce((
      select sum(quantity * unit_price)
      from public.purchase_order_items
      where purchase_order_id = old.purchase_order_id and deleted_at is null
    ), 0)
    where po.id = old.purchase_order_id;
  end if;
  if tg_op in ('INSERT','UPDATE') then
    update public.purchase_orders po
    set total_amount = coalesce((
      select sum(quantity * unit_price)
      from public.purchase_order_items
      where purchase_order_id = new.purchase_order_id and deleted_at is null
    ), 0)
    where po.id = new.purchase_order_id;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists purchase_order_items_total on public.purchase_order_items;
create trigger purchase_order_items_total
after insert or update or delete on public.purchase_order_items
for each row execute function public.recalculate_purchase_order_total();

create or replace function public.receive_purchase_order(
  target_purchase_order uuid,
  receipt_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  purchase_order_company uuid;
  purchase_order_status text;
  line record;
  order_line public.purchase_order_items%rowtype;
  remaining boolean;
begin
  if not public.can_access_module('movements','create') then
    raise exception 'Role Anda tidak memiliki izin penerimaan barang';
  end if;
  if jsonb_typeof(receipt_items) <> 'array' or jsonb_array_length(receipt_items) = 0 then
    raise exception 'Penerimaan harus berisi minimal satu baris barang';
  end if;

  select company_id, status into purchase_order_company, purchase_order_status
  from public.purchase_orders
  where id = target_purchase_order and company_id = public.current_company_id()
  for update;
  if purchase_order_company is null then raise exception 'Purchase order tidak ditemukan'; end if;
  if purchase_order_status not in ('approved','ordered','partially_received') then
    raise exception 'Purchase order belum disetujui atau tidak dapat diterima';
  end if;
  perform set_config('app.receiving_purchase_order', 'true', true);

  for line in
    select item_id, quantity
    from jsonb_to_recordset(receipt_items) as entry(item_id uuid, quantity numeric)
  loop
    if line.quantity <= 0 then raise exception 'Jumlah penerimaan harus lebih besar dari nol'; end if;
    select * into order_line
    from public.purchase_order_items
    where id = line.item_id and purchase_order_id = target_purchase_order and deleted_at is null
    for update;
    if not found then raise exception 'Baris purchase order tidak ditemukan'; end if;
    if order_line.received_quantity + line.quantity > order_line.quantity then
      raise exception 'Jumlah penerimaan melebihi sisa kuantitas purchase order';
    end if;

    insert into public.inventory_transactions(
      company_id, material_id, type, quantity, reference_type, reference_id, note, created_by
    ) values (
      purchase_order_company, order_line.material_id, 'purchase_receipt', line.quantity,
      'purchase_order', target_purchase_order, 'Penerimaan purchase order', auth.uid()
    );
    update public.purchase_order_items
    set received_quantity = received_quantity + line.quantity
    where id = line.item_id;
  end loop;

  select exists (
    select 1 from public.purchase_order_items
    where purchase_order_id = target_purchase_order and deleted_at is null and received_quantity < quantity
  ) into remaining;
  update public.purchase_orders
  set status = case when remaining then 'partially_received' else 'received' end
  where id = target_purchase_order;
end;
$$;

revoke all on function public.receive_purchase_order(uuid, jsonb) from public;
grant execute on function public.receive_purchase_order(uuid, jsonb) to authenticated;

create or replace function public.calculate_payroll_net()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.net_salary := new.base_salary + new.allowances + new.overtime + new.bonus - new.deductions;
  if new.net_salary < 0 then
    raise exception 'Net salary cannot be negative';
  end if;
  return new;
end;
$$;

drop trigger if exists payroll_net_salary on public.payroll_records;
create trigger payroll_net_salary
before insert or update on public.payroll_records
for each row execute function public.calculate_payroll_net();

create or replace function public.validate_work_order_link()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.sales_order_id is not null and not exists (
    select 1
    from public.sales_orders so
    join public.sales_order_items soi on soi.order_id = so.id
    where so.id = new.sales_order_id
      and so.company_id = new.company_id
      and soi.product_id = new.product_id
  ) then
    raise exception 'Work order product must exist on its linked sales order';
  end if;
  return new;
end;
$$;

drop trigger if exists work_order_link_guard on public.work_orders;
create trigger work_order_link_guard
before insert or update on public.work_orders
for each row execute function public.validate_work_order_link();

create or replace function public.validate_business_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then return new; end if;

  case tg_table_name
    when 'sales_orders' then
      allowed :=
        (old.status = 'draft' and new.status in ('pending_approval','cancelled'))
        or (old.status = 'pending_approval' and new.status in ('approved','cancelled'))
        or (old.status = 'approved' and new.status in ('waiting_material','in_production','cancelled'))
        or (old.status = 'waiting_material' and new.status in ('in_production','cancelled'))
        or (old.status = 'in_production' and new.status = 'quality_control')
        or (old.status = 'quality_control' and new.status in ('completed','in_production'))
        or (old.status = 'completed' and new.status = 'ready_to_ship')
        or (old.status = 'ready_to_ship' and new.status = 'shipped')
        or (old.status = 'shipped' and new.status = 'completed');
    when 'purchase_orders' then
      allowed :=
        (old.status = 'draft' and new.status = 'pending_approval')
        or (old.status = 'pending_approval' and new.status in ('approved','cancelled'))
        or (old.status = 'approved' and new.status = 'ordered')
        or (old.status = 'ordered' and new.status in ('partially_received','received'))
        or (old.status = 'partially_received' and new.status = 'received');
    when 'work_orders' then
      allowed :=
        (old.status = 'planned' and new.status in ('in_production','cancelled'))
        or (old.status = 'in_production' and new.status in ('quality_control','cancelled'))
        or (old.status = 'quality_control' and new.status in ('completed','in_production'))
        or (old.status = 'completed' and new.status = 'completed');
    when 'shipments' then
      allowed :=
        (old.status = 'draft' and new.status = 'ready')
        or (old.status = 'ready' and new.status = 'shipped')
        or (old.status = 'shipped' and new.status in ('delivered','returned'));
    when 'payroll_records' then
      allowed :=
        (old.status = 'draft' and new.status = 'pending_approval')
        or (old.status = 'pending_approval' and new.status in ('approved','rejected'))
        or (old.status = 'approved' and new.status = 'paid');
    when 'approvals' then
      allowed := old.status = 'pending' and new.status in ('approved','rejected');
    else
      allowed := true;
  end case;

  if not allowed then
    raise exception 'Invalid status transition for %: % -> %', tg_table_name, old.status, new.status;
  end if;

  if tg_table_name = 'sales_orders' and new.status = 'shipped' and not exists (
    select 1 from public.shipments
    where sales_order_id = new.id and company_id = new.company_id and status = 'shipped'
  ) then
    raise exception 'A linked shipment must be marked shipped before updating the sales order';
  end if;
  if tg_table_name = 'sales_orders' and old.status = 'shipped' and new.status = 'completed' and not exists (
    select 1 from public.shipments
    where sales_order_id = new.id and company_id = new.company_id and status = 'delivered'
  ) then
    raise exception 'A linked shipment must be delivered before completing the sales order';
  end if;

  if tg_table_name in ('sales_orders','purchase_orders','payroll_records') and new.status = 'pending_approval' then
    if not exists (
      select 1 from public.approvals
      where company_id = new.company_id
        and entity_id = new.id
        and entity_type = case tg_table_name
          when 'sales_orders' then 'sales_order'
          when 'purchase_orders' then 'purchase_order'
          else 'payroll_record'
        end
        and status = 'pending'
    ) then
      raise exception 'Create an approval request before submitting this record';
    end if;
  end if;

  if tg_table_name in ('sales_orders','purchase_orders','payroll_records') and new.status = 'approved' then
    if not exists (
      select 1 from public.approvals
      where company_id = new.company_id
        and entity_id = new.id
        and entity_type = case tg_table_name
          when 'sales_orders' then 'sales_order'
          when 'purchase_orders' then 'purchase_order'
          else 'payroll_record'
        end
        and status = 'approved'
    ) then
      raise exception 'Resolve the linked approval before approving this record';
    end if;
  end if;

  if tg_table_name = 'payroll_records' and new.status = 'paid' and not exists (
    select 1 from public.payroll_payments where payroll_record_id = new.id
  ) then
    raise exception 'Record payroll payment before marking this record paid';
  end if;

  if tg_table_name = 'purchase_orders'
     and new.status in ('partially_received','received')
     and coalesce(current_setting('app.receiving_purchase_order', true), 'false') <> 'true' then
    raise exception 'Purchase order receiving status can only be updated by the receipt workflow';
  end if;

  if tg_table_name in ('sales_orders','purchase_orders','payroll_records','approvals')
     and ((old.status in ('pending_approval','pending') and new.status in ('approved','rejected'))
       or (tg_table_name = 'payroll_records' and old.status = 'draft' and new.status = 'approved'))
     and new.status in ('approved','rejected')
     and not public.can_access_module('approvals','update') then
    raise exception 'Approval permission required to resolve this status';
  end if;

  return new;
end;
$$;

create or replace function public.validate_initial_business_status()
returns trigger
language plpgsql
as $$
declare expected_status text;
begin
  expected_status := case tg_table_name
    when 'sales_orders' then 'draft'
    when 'purchase_orders' then 'draft'
    when 'work_orders' then 'planned'
    when 'shipments' then 'draft'
    when 'payroll_records' then 'draft'
    when 'approvals' then 'pending'
  end;
  if expected_status is not null and new.status <> expected_status then
    raise exception 'New % records must begin in status %', tg_table_name, expected_status;
  end if;
  return new;
end;
$$;

create or replace function public.validate_payroll_period_transition()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then raise exception 'New payroll periods must begin in draft status'; end if;
    if new.end_date < new.start_date then raise exception 'Payroll period end date must not precede its start date'; end if;
    return new;
  end if;

  if new.end_date < new.start_date then raise exception 'Payroll period end date must not precede its start date'; end if;
  if old.status <> 'draft' and (
    new.period_name is distinct from old.period_name
    or new.start_date is distinct from old.start_date
    or new.end_date is distinct from old.end_date
  ) then
    raise exception 'Payroll period details cannot be changed after it is opened';
  end if;
  if new.status is not distinct from old.status then return new; end if;
  if old.status = 'draft' and new.status = 'open' then return new; end if;
  if old.status = 'open' and new.status = 'closed' then
    if exists (
      select 1 from public.payroll_records
      where payroll_period_id = old.id and status not in ('paid','rejected')
    ) then
      raise exception 'All payroll records must be paid or rejected before closing the period';
    end if;
    return new;
  end if;
  raise exception 'Invalid payroll period transition: % -> %', old.status, new.status;
end;
$$;

create trigger payroll_period_transition_guard
before insert or update on public.payroll_periods
for each row execute function public.validate_payroll_period_transition();

create or replace function public.validate_payroll_record_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare period_status text;
begin
  select status into period_status
  from public.payroll_periods
  where id = new.payroll_period_id and company_id = new.company_id
  for update;
  if not found then raise exception 'Payroll period not found for this company'; end if;
  if period_status <> 'open' then raise exception 'Payroll records can only be modified in an open payroll period'; end if;

  if tg_op = 'UPDATE' and old.status <> 'draft' and (
    new.employee_id is distinct from old.employee_id
    or new.payroll_period_id is distinct from old.payroll_period_id
    or new.base_salary is distinct from old.base_salary
    or new.allowances is distinct from old.allowances
    or new.deductions is distinct from old.deductions
    or new.overtime is distinct from old.overtime
    or new.bonus is distinct from old.bonus
  ) then
    raise exception 'Payroll amounts and employee cannot change after approval is requested';
  end if;
  return new;
end;
$$;

create trigger payroll_record_write_guard
before insert or update on public.payroll_records
for each row execute function public.validate_payroll_record_write();

do $$
declare target_table text;
begin
  foreach target_table in array array['sales_orders','purchase_orders','work_orders','shipments','payroll_records','approvals'] loop
    execute format('drop trigger if exists initial_status_guard on public.%I', target_table);
    execute format(
      'create trigger initial_status_guard before insert on public.%I for each row execute function public.validate_initial_business_status()',
      target_table
    );
    execute format('drop trigger if exists status_transition_guard on public.%I', target_table);
    execute format(
      'create trigger status_transition_guard before update on public.%I for each row execute function public.validate_business_status_transition()',
      target_table
    );
  end loop;
end
$$;

create or replace function public.stamp_shipment_status_dates()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'ready' and not exists (
    select 1 from public.shipment_items
    where shipment_id = new.id and deleted_at is null
  ) then
    raise exception 'Add at least one packing-list item before preparing shipment';
  end if;
  if new.status = 'shipped' and new.shipped_at is null then
    new.shipped_at := now();
  end if;
  if new.status = 'delivered' then
    new.shipped_at := coalesce(new.shipped_at, now());
    new.delivered_at := coalesce(new.delivered_at, now());
  end if;
  return new;
end;
$$;

create or replace function public.guard_shipment_item_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare shipment_status text;
begin
  if tg_op = 'DELETE' then
    select status into shipment_status from public.shipments where id = old.shipment_id and company_id = old.company_id;
    if not found or shipment_status <> 'draft' then raise exception 'Packing-list items are locked after shipment preparation'; end if;
    return old;
  end if;
  select status into shipment_status from public.shipments where id = new.shipment_id and company_id = new.company_id;
  if not found or shipment_status <> 'draft' then
    raise exception 'Packing-list items can only be changed while shipment is draft';
  end if;
  return new;
end;
$$;

create trigger shipment_item_write_guard
before insert or update or delete on public.shipment_items
for each row execute function public.guard_shipment_item_write();

create trigger shipment_status_dates
before update of status on public.shipments
for each row execute function public.stamp_shipment_status_dates();

create or replace function public.sync_sales_order_shipment_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is not distinct from old.status or new.sales_order_id is null then
    return new;
  end if;
  if new.status = 'shipped' then
    update public.sales_orders set status = 'shipped'
    where id = new.sales_order_id and company_id = new.company_id and status = 'ready_to_ship';
    if not found then raise exception 'Linked sales order must be ready to ship'; end if;
  elsif new.status = 'delivered' then
    update public.sales_orders set status = 'completed'
    where id = new.sales_order_id and company_id = new.company_id and status = 'shipped';
    if not found then raise exception 'Linked sales order must be marked shipped before delivery'; end if;
  end if;
  return new;
end;
$$;

create trigger shipment_sales_order_sync
after update of status on public.shipments
for each row execute function public.sync_sales_order_shipment_status();

create or replace function public.submit_for_approval(
  entity_type text,
  entity_id uuid,
  notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_company uuid := public.current_company_id();
  target_status text;
  approval_id uuid;
begin
  if entity_type = 'sales_order' then
    if not public.can_access_module('orders','update') then raise exception 'Order update permission required'; end if;
    select status into target_status from public.sales_orders
      where id = entity_id and company_id = target_company for update;
    if not found or target_status <> 'draft' then raise exception 'Only draft orders can be submitted'; end if;
    if not exists (select 1 from public.sales_order_items where order_id = entity_id) then
      raise exception 'Add at least one product before submitting the order';
    end if;
  elsif entity_type = 'purchase_order' then
    if not public.can_access_module('procurement','update') then raise exception 'Procurement update permission required'; end if;
    select status into target_status from public.purchase_orders
      where id = entity_id and company_id = target_company for update;
    if not found or target_status <> 'draft' then raise exception 'Only draft purchase orders can be submitted'; end if;
    if not exists (select 1 from public.purchase_order_items where purchase_order_id = entity_id and deleted_at is null) then
      raise exception 'Add at least one material before submitting the purchase order';
    end if;
  elsif entity_type = 'payroll_record' then
    if not public.can_access_module('payroll','update') then raise exception 'Payroll update permission required'; end if;
    select status into target_status from public.payroll_records
      where id = entity_id and company_id = target_company for update;
    if not found or target_status <> 'draft' then raise exception 'Only draft payroll records can be submitted'; end if;
  else
    raise exception 'Unsupported approval document type';
  end if;

  insert into public.approvals(company_id, entity_type, entity_id, status, requested_by, notes)
  values (target_company, entity_type, entity_id, 'pending', auth.uid(), notes)
  returning id into approval_id;

  if entity_type = 'sales_order' then
    update public.sales_orders set status = 'pending_approval' where id = entity_id;
  elsif entity_type = 'purchase_order' then
    update public.purchase_orders set status = 'pending_approval' where id = entity_id;
  else
    update public.payroll_records set status = 'pending_approval' where id = entity_id;
  end if;
  return approval_id;
end;
$$;

revoke all on function public.submit_for_approval(text, uuid, text) from public;
grant execute on function public.submit_for_approval(text, uuid, text) to authenticated;

create or replace function public.resolve_approval(
  target_approval uuid,
  decision text,
  resolution_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  approval public.approvals%rowtype;
  target_status text;
begin
  if decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected'; end if;
  if not public.can_access_module('approvals','update') then raise exception 'Approval permission required'; end if;
  select * into approval
  from public.approvals
  where id = target_approval and company_id = public.current_company_id()
  for update;
  if not found or approval.status <> 'pending' then raise exception 'Pending approval not found'; end if;

  update public.approvals
  set status = decision, approved_by = auth.uid(), resolved_at = now(), notes = coalesce(resolution_notes, notes)
  where id = target_approval;

  target_status := case when decision = 'approved' then 'approved' else 'cancelled' end;
  if approval.entity_type = 'sales_order' then
    update public.sales_orders set status = target_status
    where id = approval.entity_id and company_id = approval.company_id and status = 'pending_approval';
    if not found then raise exception 'Linked sales order no longer awaits approval'; end if;
  elsif approval.entity_type = 'purchase_order' then
    update public.purchase_orders set status = target_status
    where id = approval.entity_id and company_id = approval.company_id and status = 'pending_approval';
    if not found then raise exception 'Linked purchase order no longer awaits approval'; end if;
  elsif approval.entity_type = 'payroll_record' then
    target_status := decision;
    update public.payroll_records set status = target_status
    where id = approval.entity_id and company_id = approval.company_id and status = 'pending_approval';
    if not found then raise exception 'Linked payroll record no longer awaits approval'; end if;
  end if;
end;
$$;

revoke all on function public.resolve_approval(uuid, text, text) from public;
grant execute on function public.resolve_approval(uuid, text, text) to authenticated;

create or replace function public.assert_company_reference(
  referenced_table text,
  referenced_id uuid,
  expected_company_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  reference_exists boolean;
begin
  if referenced_id is null then return; end if;
  if referenced_table not in (
    'branches','customers','suppliers','products','materials','sales_orders','work_orders','machines','shipments',
    'departments','expeditions','employees','payroll_periods','payroll_records','chart_of_accounts','purchase_orders','user_profiles'
  ) then
    raise exception 'Unsupported company reference table';
  end if;
  execute format('select exists(select 1 from public.%I where id = $1 and company_id = $2)', referenced_table)
    into reference_exists using referenced_id, expected_company_id;
  if not reference_exists then
    raise exception 'Referenced % record does not belong to this company', referenced_table;
  end if;
end;
$$;

create or replace function public.validate_company_references()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  row_json jsonb := to_jsonb(new);
  company_id_value uuid;
  reference_id uuid;
begin
  company_id_value := nullif(row_json ->> 'company_id', '')::uuid;
  if tg_table_name = 'sales_order_items' then
    select company_id into company_id_value from public.sales_orders where id = (row_json ->> 'order_id')::uuid;
    perform public.assert_company_reference('products', (row_json ->> 'product_id')::uuid, company_id_value);
    return new;
  end if;

  case tg_table_name
    when 'sales_orders' then
      perform public.assert_company_reference('customers', (row_json ->> 'customer_id')::uuid, company_id_value);
      perform public.assert_company_reference('branches', (row_json ->> 'branch_id')::uuid, company_id_value);
    when 'work_orders' then
      perform public.assert_company_reference('products', (row_json ->> 'product_id')::uuid, company_id_value);
      perform public.assert_company_reference('sales_orders', (row_json ->> 'sales_order_id')::uuid, company_id_value);
    when 'inventory_transactions' then
      perform public.assert_company_reference('materials', (row_json ->> 'material_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
      if row_json ->> 'type' = 'purchase_receipt' then
        if row_json ->> 'reference_type' <> 'purchase_order' then
          raise exception 'Purchase receipt must reference a purchase order';
        end if;
        perform public.assert_company_reference('purchase_orders', (row_json ->> 'reference_id')::uuid, company_id_value);
      end if;
    when 'qc_inspections' then
      perform public.assert_company_reference('work_orders', (row_json ->> 'work_order_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'inspector_id')::uuid, company_id_value);
    when 'divisions' then
      perform public.assert_company_reference('departments', (row_json ->> 'department_id')::uuid, company_id_value);
    when 'warehouses' then
      perform public.assert_company_reference('branches', (row_json ->> 'branch_id')::uuid, company_id_value);
    when 'purchase_orders' then
      perform public.assert_company_reference('suppliers', (row_json ->> 'supplier_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'purchase_order_items' then
      perform public.assert_company_reference('purchase_orders', (row_json ->> 'purchase_order_id')::uuid, company_id_value);
      perform public.assert_company_reference('materials', (row_json ->> 'material_id')::uuid, company_id_value);
    when 'purchase_requisitions' then
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'employees' then
      perform public.assert_company_reference('departments', (row_json ->> 'department_id')::uuid, company_id_value);
    when 'attendances' then
      perform public.assert_company_reference('employees', (row_json ->> 'employee_id')::uuid, company_id_value);
    when 'payroll_records' then
      perform public.assert_company_reference('employees', (row_json ->> 'employee_id')::uuid, company_id_value);
      perform public.assert_company_reference('payroll_periods', (row_json ->> 'payroll_period_id')::uuid, company_id_value);
    when 'payroll_payments' then
      perform public.assert_company_reference('payroll_records', (row_json ->> 'payroll_record_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'maintenance_records' then
      perform public.assert_company_reference('machines', (row_json ->> 'machine_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'customer_contracts' then
      perform public.assert_company_reference('customers', (row_json ->> 'customer_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'shipment_items' then
      perform public.assert_company_reference('shipments', (row_json ->> 'shipment_id')::uuid, company_id_value);
      perform public.assert_company_reference('products', (row_json ->> 'product_id')::uuid, company_id_value);
      if exists (
        select 1 from public.shipments s
        where s.id = (row_json ->> 'shipment_id')::uuid
          and s.sales_order_id is not null
          and not exists (
            select 1 from public.sales_order_items soi
            where soi.order_id = s.sales_order_id and soi.product_id = (row_json ->> 'product_id')::uuid
          )
      ) then
        raise exception 'Shipment product must be included in the linked sales order';
      end if;
    when 'product_boms' then
      perform public.assert_company_reference('products', (row_json ->> 'product_id')::uuid, company_id_value);
      perform public.assert_company_reference('materials', (row_json ->> 'material_id')::uuid, company_id_value);
    when 'production_stages' then
      perform public.assert_company_reference('work_orders', (row_json ->> 'work_order_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'responsible_id')::uuid, company_id_value);
    when 'shipments' then
      perform public.assert_company_reference('sales_orders', (row_json ->> 'sales_order_id')::uuid, company_id_value);
      perform public.assert_company_reference('expeditions', (row_json ->> 'expedition_id')::uuid, company_id_value);
    when 'journal_entries' then
      perform public.assert_company_reference('chart_of_accounts', (row_json ->> 'account_id')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'created_by')::uuid, company_id_value);
    when 'documents' then
      perform public.assert_company_reference('user_profiles', (row_json ->> 'uploaded_by')::uuid, company_id_value);
    when 'approvals' then
      perform public.assert_company_reference('user_profiles', (row_json ->> 'requested_by')::uuid, company_id_value);
      perform public.assert_company_reference('user_profiles', (row_json ->> 'approved_by')::uuid, company_id_value);
  end case;
  return new;
end;
$$;

do $$
declare target_table text;
begin
  foreach target_table in array array[
    'sales_orders','sales_order_items','work_orders','inventory_transactions','qc_inspections',
    'purchase_order_items',
    'divisions','warehouses','purchase_orders','purchase_requisitions','employees','attendances',
    'payroll_records','payroll_payments','maintenance_records','customer_contracts','shipment_items','product_boms','production_stages','shipments','journal_entries','documents','approvals'
  ] loop
    execute format('drop trigger if exists company_reference_guard on public.%I', target_table);
    execute format(
      'create trigger company_reference_guard before insert or update on public.%I for each row execute function public.validate_company_references()',
      target_table
    );
  end loop;
end
$$;

do $$
declare
  item record;
  module_tables record;
begin
  drop policy if exists "company manages own branches" on public.branches;

  for item in
    select * from (values
      ('branches','master'),('customers','customers'),('customer_contracts','customers'),('suppliers','suppliers'),
      ('products','products'),('materials','inventory'),('sales_orders','orders'),
      ('work_orders','production'),('qc_inspections','quality'),('departments','master'),
      ('divisions','divisions'),('warehouses','warehouses'),('product_categories','categories'),
      ('measurement_units','units'),('product_sizes','sizes'),('product_colors','colors'),
      ('expeditions','expeditions'),('machines','maintenance'),('maintenance_records','maintenance'),('shipment_items','shipping'),('purchase_orders','procurement'),
      ('purchase_order_items','procurement'),('purchase_requisitions','requisitions'),('employees','hr'),('attendances','attendance'),
      ('payroll_periods','payroll'),('payroll_records','payroll'),('payroll_payments','payroll'),('product_boms','bom'),
      ('production_stages','production'),('shipments','shipping'),('chart_of_accounts','finance'),
      ('journal_entries','journals'),('documents','documents'),('approvals','approvals')
    ) as mapped(table_name, module_name)
  loop
    execute format('drop policy if exists "company isolation" on public.%I', item.table_name);
    execute format('drop policy if exists "tenant select" on public.%I', item.table_name);
    execute format('drop policy if exists "tenant insert" on public.%I', item.table_name);
    execute format('drop policy if exists "tenant update" on public.%I', item.table_name);
    execute format('drop policy if exists "tenant delete" on public.%I', item.table_name);

    execute format(
      'create policy "tenant select" on public.%I for select to authenticated using (company_id = public.current_company_id() and public.can_access_module(%L,''read''))',
      item.table_name, item.module_name
    );
    execute format(
      'create policy "tenant insert" on public.%I for insert to authenticated with check (company_id = public.current_company_id() and public.can_access_module(%L,''create''))',
      item.table_name, item.module_name
    );
    execute format(
      'create policy "tenant update" on public.%I for update to authenticated using (company_id = public.current_company_id() and public.can_access_module(%L,''update'')) with check (company_id = public.current_company_id() and public.can_access_module(%L,''update''))',
      item.table_name, item.module_name, item.module_name
    );
    execute format(
      'create policy "tenant delete" on public.%I for delete to authenticated using (company_id = public.current_company_id() and public.can_access_module(%L,''delete''))',
      item.table_name, item.module_name
    );
  end loop;

  drop policy if exists "sales order items company isolation" on public.sales_order_items;
  create policy "sales order items tenant select" on public.sales_order_items for select to authenticated
    using (exists (select 1 from public.sales_orders so where so.id = order_id and so.company_id = public.current_company_id() and public.can_access_module('orders','read')));
  create policy "sales order items tenant insert" on public.sales_order_items for insert to authenticated
    with check (exists (select 1 from public.sales_orders so where so.id = order_id and so.company_id = public.current_company_id() and public.can_access_module('orders','update')));
  create policy "sales order items tenant update" on public.sales_order_items for update to authenticated
    using (exists (select 1 from public.sales_orders so where so.id = order_id and so.company_id = public.current_company_id() and public.can_access_module('orders','update')))
    with check (exists (select 1 from public.sales_orders so where so.id = order_id and so.company_id = public.current_company_id() and public.can_access_module('orders','update')));
  create policy "sales order items tenant delete" on public.sales_order_items for delete to authenticated
    using (exists (select 1 from public.sales_orders so where so.id = order_id and so.company_id = public.current_company_id() and public.can_access_module('orders','delete')));

  drop policy if exists "tenant insert" on public.purchase_order_items;
  create policy "tenant insert" on public.purchase_order_items for insert to authenticated
    with check (company_id = public.current_company_id() and public.can_access_module('procurement','update'));

  drop policy if exists "tenant insert" on public.shipment_items;
  create policy "tenant insert" on public.shipment_items for insert to authenticated
    with check (company_id = public.current_company_id() and public.can_access_module('shipping','update'));

  drop policy if exists "tenant insert" on public.payroll_payments;
  drop policy if exists "tenant update" on public.payroll_payments;
  drop policy if exists "tenant delete" on public.payroll_payments;

  drop policy if exists "tenant insert" on public.journal_entries;
  drop policy if exists "tenant update" on public.journal_entries;
  drop policy if exists "tenant delete" on public.journal_entries;
end
$$;

-- Included from supabase/migrations/202612230005_hidden_bug_fixes.sql
create or replace function public.receive_purchase_order(
  target_purchase_order uuid,
  receipt_items jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  purchase_order_company uuid;
  purchase_order_status text;
  line record;
  order_line public.purchase_order_items%rowtype;
  remaining boolean;
begin
  if not public.can_access_module('movements','create') then
    raise exception 'Role Anda tidak memiliki izin penerimaan barang';
  end if;
  if jsonb_typeof(receipt_items) is distinct from 'array' then
    raise exception 'Penerimaan harus berisi minimal satu baris barang';
  end if;
  if jsonb_array_length(receipt_items) = 0 then
    raise exception 'Penerimaan harus berisi minimal satu baris barang';
  end if;

  select company_id, status into purchase_order_company, purchase_order_status
  from public.purchase_orders
  where id = target_purchase_order and company_id = public.current_company_id()
  for update;
  if purchase_order_company is null then raise exception 'Purchase order tidak ditemukan'; end if;
  if purchase_order_status not in ('approved','ordered','partially_received') then
    raise exception 'Purchase order belum disetujui atau tidak dapat diterima';
  end if;

  perform set_config('app.receiving_purchase_order', 'true', true);
  if purchase_order_status = 'approved' then
    update public.purchase_orders
    set status = 'ordered'
    where id = target_purchase_order and company_id = purchase_order_company;
  end if;

  for line in
    select item_id, quantity
    from jsonb_to_recordset(receipt_items) as entry(item_id uuid, quantity numeric)
  loop
    if line.quantity <= 0 then raise exception 'Jumlah penerimaan harus lebih besar dari nol'; end if;
    select * into order_line
    from public.purchase_order_items
    where id = line.item_id and purchase_order_id = target_purchase_order and deleted_at is null
    for update;
    if not found then raise exception 'Baris purchase order tidak ditemukan'; end if;
    if order_line.received_quantity + line.quantity > order_line.quantity then
      raise exception 'Jumlah penerimaan melebihi sisa kuantitas purchase order';
    end if;

    insert into public.inventory_transactions(
      company_id, material_id, type, quantity, reference_type, reference_id, note, created_by
    ) values (
      purchase_order_company, order_line.material_id, 'purchase_receipt', line.quantity,
      'purchase_order', target_purchase_order, 'Penerimaan purchase order', auth.uid()
    );
    update public.purchase_order_items
    set received_quantity = received_quantity + line.quantity
    where id = line.item_id;
  end loop;

  select exists (
    select 1 from public.purchase_order_items
    where purchase_order_id = target_purchase_order and deleted_at is null and received_quantity < quantity
  ) into remaining;
  update public.purchase_orders
  set status = case when remaining then 'partially_received' else 'received' end
  where id = target_purchase_order;
end;
$$;

revoke all on function public.receive_purchase_order(uuid, jsonb) from public;
grant execute on function public.receive_purchase_order(uuid, jsonb) to authenticated;

create or replace function public.prevent_orphaned_approval_cancellation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  entity_kind text;
begin
  if new.status = 'cancelled' and old.status is distinct from new.status then
    entity_kind := case tg_table_name
      when 'sales_orders' then 'sales_order'
      when 'purchase_orders' then 'purchase_order'
    end;
    if exists (
      select 1
      from public.approvals
      where company_id = new.company_id
        and entity_type = entity_kind
        and entity_id = new.id
        and status = 'pending'
    ) then
      raise exception 'Selesaikan persetujuan yang tertunda sebelum membatalkan dokumen';
    end if;
  end if;
  return new;
end;
$$;

create trigger prevent_orphaned_approval_cancellation
before update of status on public.sales_orders
for each row execute function public.prevent_orphaned_approval_cancellation();

create trigger prevent_orphaned_approval_cancellation
before update of status on public.purchase_orders
for each row execute function public.prevent_orphaned_approval_cancellation();

create or replace view public.production_daily_totals
with (security_invoker = true)
as
select
  company_id,
  (created_at at time zone 'UTC')::date as activity_date,
  coalesce(sum(processed_quantity), 0)::bigint as processed,
  coalesce(sum(completed_quantity), 0)::bigint as completed
from public.production_stages
where deleted_at is null
group by company_id, (created_at at time zone 'UTC')::date;

revoke all on public.production_daily_totals from public, anon;
grant select on public.production_daily_totals to authenticated;

