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
