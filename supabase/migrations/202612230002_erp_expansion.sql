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
