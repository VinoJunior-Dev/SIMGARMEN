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
