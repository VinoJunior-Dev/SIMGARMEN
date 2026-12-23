-- Run after supabase/install.sql and after creating the first active super_admin profile.
-- This script is safe to run repeatedly; it only inserts fixed DUMMY records and does not delete data.
-- The Users menu uses the required existing Auth-backed super_admin profile; no fake Auth user is created.
-- The document row is metadata only. Upload a real file from the Documents menu to test downloads.

do $dummy$
declare
  v_company_id uuid;
  v_user_id uuid;

  v_branch_id uuid := 'd0000000-0000-4000-8000-000000000001';
  v_department_id uuid := 'd0000000-0000-4000-8000-000000000002';
  v_division_id uuid := 'd0000000-0000-4000-8000-000000000003';
  v_warehouse_id uuid := 'd0000000-0000-4000-8000-000000000004';
  v_category_id uuid := 'd0000000-0000-4000-8000-000000000005';
  v_unit_id uuid := 'd0000000-0000-4000-8000-000000000006';
  v_size_id uuid := 'd0000000-0000-4000-8000-000000000007';
  v_color_id uuid := 'd0000000-0000-4000-8000-000000000008';
  v_customer_id uuid := 'd0000000-0000-4000-8000-000000000009';
  v_supplier_id uuid := 'd0000000-0000-4000-8000-000000000010';
  v_product_id uuid := 'd0000000-0000-4000-8000-000000000011';
  v_material_id uuid := 'd0000000-0000-4000-8000-000000000012';
  v_expedition_id uuid := 'd0000000-0000-4000-8000-000000000013';
  v_machine_id uuid := 'd0000000-0000-4000-8000-000000000014';
  v_order_id uuid := 'd0000000-0000-4000-8000-000000000015';
  v_order_item_id uuid := 'd0000000-0000-4000-8000-000000000016';
  v_work_order_id uuid := 'd0000000-0000-4000-8000-000000000017';
  v_stage_id uuid := 'd0000000-0000-4000-8000-000000000018';
  v_inventory_transaction_id uuid := 'd0000000-0000-4000-8000-000000000019';
  v_qc_id uuid := 'd0000000-0000-4000-8000-000000000020';
  v_purchase_order_id uuid := 'd0000000-0000-4000-8000-000000000021';
  v_purchase_item_id uuid := 'd0000000-0000-4000-8000-000000000022';
  v_requisition_id uuid := 'd0000000-0000-4000-8000-000000000023';
  v_employee_id uuid := 'd0000000-0000-4000-8000-000000000024';
  v_attendance_id uuid := 'd0000000-0000-4000-8000-000000000025';
  v_payroll_period_id uuid := 'd0000000-0000-4000-8000-000000000026';
  v_payroll_record_id uuid := 'd0000000-0000-4000-8000-000000000027';
  v_bom_id uuid := 'd0000000-0000-4000-8000-000000000028';
  v_shipment_id uuid := 'd0000000-0000-4000-8000-000000000029';
  v_shipment_item_id uuid := 'd0000000-0000-4000-8000-000000000030';
  v_cash_account_id uuid := 'd0000000-0000-4000-8000-000000000031';
  v_expense_account_id uuid := 'd0000000-0000-4000-8000-000000000032';
  v_journal_debit_id uuid := 'd0000000-0000-4000-8000-000000000033';
  v_journal_credit_id uuid := 'd0000000-0000-4000-8000-000000000034';
  v_document_id uuid := 'd0000000-0000-4000-8000-000000000035';
  v_approval_id uuid := 'd0000000-0000-4000-8000-000000000036';
  v_contract_id uuid := 'd0000000-0000-4000-8000-000000000037';
  v_maintenance_id uuid := 'd0000000-0000-4000-8000-000000000038';
  v_notification_id uuid := 'd0000000-0000-4000-8000-000000000039';
  v_payroll_start date := date_trunc('month', current_date::timestamp)::date;
  v_payroll_end date := (date_trunc('month', current_date::timestamp) + interval '1 month' - interval '1 day')::date;
begin
  select id into v_company_id
  from public.companies
  where code = 'SGR' and deleted_at is null;

  if v_company_id is null then
    raise exception 'Perusahaan SGR tidak ditemukan. Jalankan supabase/install.sql terlebih dahulu.';
  end if;

  select id into v_user_id
  from public.user_profiles
  where company_id = v_company_id
    and role = 'super_admin'
    and is_active
    and deleted_at is null
  order by created_at
  limit 1;

  if v_user_id is null then
    raise exception 'Profil super_admin aktif belum ada. Buat profil admin sebelum mengisi data dummy.';
  end if;

  insert into public.branches (id, company_id, code, name, address)
  values (v_branch_id, v_company_id, 'DUMMY-BR-001', 'Cabang Uji', 'Alamat Dummy')
  on conflict (id) do nothing;

  insert into public.departments (id, company_id, code, name)
  values (v_department_id, v_company_id, 'DUMMY-DPT-001', 'Departemen Uji')
  on conflict (id) do nothing;

  insert into public.divisions (id, company_id, department_id, code, name)
  values (v_division_id, v_company_id, v_department_id, 'DUMMY-DIV-001', 'Divisi Uji')
  on conflict (id) do nothing;

  insert into public.warehouses (id, company_id, branch_id, code, name, address)
  values (v_warehouse_id, v_company_id, v_branch_id, 'DUMMY-WH-001', 'Gudang Uji', 'Alamat Gudang Dummy')
  on conflict (id) do nothing;

  insert into public.product_categories (id, company_id, code, name)
  values (v_category_id, v_company_id, 'DUMMY-CAT-001', 'Kategori Uji')
  on conflict (id) do nothing;

  insert into public.measurement_units (id, company_id, code, name)
  values (v_unit_id, v_company_id, 'DUMMY-UNIT-001', 'Meter Uji')
  on conflict (id) do nothing;

  insert into public.product_sizes (id, company_id, code, name, sort_order)
  values (v_size_id, v_company_id, 'DUMMY-SIZE-001', 'Uji-M', 1)
  on conflict (id) do nothing;

  insert into public.product_colors (id, company_id, code, name, hex_code)
  values (v_color_id, v_company_id, 'DUMMY-COLOR-001', 'Biru Uji', '#2875B9')
  on conflict (id) do nothing;

  insert into public.customers (
    id, company_id, code, name, contact_name, email, phone, address, status, notes
  )
  values (
    v_customer_id, v_company_id, 'DUMMY-CUS-001', 'Pelanggan Uji',
    'Kontak Uji', 'customer@example.com', '080000000001', 'Alamat Pelanggan Uji',
    'active', 'Data dummy untuk pengujian.'
  )
  on conflict (id) do nothing;

  insert into public.suppliers (
    id, company_id, code, name, contact_name, email, phone, address, status
  )
  values (
    v_supplier_id, v_company_id, 'DUMMY-SUP-001', 'Supplier Uji',
    'Kontak Supplier Uji', 'supplier@example.com', '080000000002', 'Alamat Supplier Uji',
    'active'
  )
  on conflict (id) do nothing;

  insert into public.products (id, company_id, sku, name, category, uom, size, color)
  values (v_product_id, v_company_id, 'DUMMY-SKU-001', 'Kaos Uji', 'Kategori Uji', 'pcs', 'Uji-M', 'Biru Uji')
  on conflict (id) do nothing;

  insert into public.materials (id, company_id, code, name, category, uom, minimum_stock)
  values (v_material_id, v_company_id, 'DUMMY-MAT-001', 'Kain Uji', 'Bahan Uji', 'm', 50)
  on conflict (id) do nothing;

  insert into public.expeditions (id, company_id, code, name, phone, email, status)
  values (v_expedition_id, v_company_id, 'DUMMY-EXP-001', 'Ekspedisi Uji', '080000000003', 'expedition@example.com', 'active')
  on conflict (id) do nothing;

  insert into public.machines (id, company_id, code, name, machine_type, location, status)
  values (v_machine_id, v_company_id, 'DUMMY-MCH-001', 'Mesin Jahit Uji', 'Mesin Jahit', 'Lini Uji', 'operational')
  on conflict (id) do nothing;

  insert into public.sales_orders (
    id, company_id, branch_id, order_number, customer_id, status,
    order_date, deadline, notes, created_by
  )
  values (
    v_order_id, v_company_id, v_branch_id, 'DUMMY-SO-001', v_customer_id, 'draft',
    current_date, current_date + 30, 'Pesanan dummy untuk pengujian menu.', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.sales_order_items (id, order_id, product_id, quantity, size, color, unit_price)
  values (v_order_item_id, v_order_id, v_product_id, 100, 'Uji-M', 'Biru Uji', 75000)
  on conflict (id) do nothing;

  insert into public.work_orders (
    id, company_id, sales_order_id, work_order_number, product_id, quantity,
    line_name, status, planned_start, planned_end
  )
  values (
    v_work_order_id, v_company_id, v_order_id, 'DUMMY-WO-001', v_product_id, 100,
    'Lini Uji', 'planned', now(), now() + interval '3 days'
  )
  on conflict (id) do nothing;

  insert into public.production_stages (
    id, company_id, work_order_id, stage_name, processed_quantity,
    completed_quantity, defect_quantity, responsible_id, started_at, status, notes
  )
  values (
    v_stage_id, v_company_id, v_work_order_id, 'Cutting', 100,
    80, 2, v_user_id, now() - interval '2 hours', 'in_progress', 'Tahapan produksi dummy.'
  )
  on conflict (id) do nothing;

  update public.work_orders
  set status = 'in_production', actual_start = now()
  where id = v_work_order_id and status = 'planned';

  insert into public.inventory_transactions (
    id, company_id, material_id, type, quantity, reference_type, note, created_by
  )
  values (
    v_inventory_transaction_id, v_company_id, v_material_id, 'in', 25,
    'dummy', 'Stok awal dummy untuk pengujian.', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.qc_inspections (
    id, company_id, work_order_id, inspection_type, stage,
    quantity_checked, quantity_passed, quantity_defect, result, notes, inspector_id
  )
  values (
    v_qc_id, v_company_id, v_work_order_id, 'inline', 'Cutting',
    100, 98, 2, 'pass', 'Pemeriksaan QC dummy.', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.purchase_orders (
    id, company_id, supplier_id, po_number, status, order_date,
    expected_date, created_by
  )
  values (
    v_purchase_order_id, v_company_id, v_supplier_id, 'DUMMY-PO-001', 'draft',
    current_date, current_date + 7, v_user_id
  )
  on conflict (id) do nothing;

  insert into public.purchase_order_items (
    id, company_id, purchase_order_id, material_id, quantity, received_quantity, unit_price
  )
  values (v_purchase_item_id, v_company_id, v_purchase_order_id, v_material_id, 500, 0, 25000)
  on conflict (id) do nothing;

  insert into public.purchase_requisitions (
    id, company_id, requisition_number, status, requested_date, required_date, notes, created_by
  )
  values (
    v_requisition_id, v_company_id, 'DUMMY-PR-001', 'draft', current_date,
    current_date + 7, 'Permintaan pembelian dummy.', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.employees (
    id, company_id, nik, full_name, gender, phone, address, position,
    department_id, join_date, employment_status
  )
  values (
    v_employee_id, v_company_id, 'DUMMY-NIK-001', 'Karyawan Uji', 'other',
    '080000000004', 'Alamat Karyawan Uji', 'Operator Produksi',
    v_department_id, current_date - 30, 'active'
  )
  on conflict (id) do nothing;

  insert into public.attendances (
    id, company_id, employee_id, attendance_date, check_in, check_out, status, notes
  )
  values (
    v_attendance_id, v_company_id, v_employee_id, current_date,
    date_trunc('day', now()) + interval '8 hours',
    date_trunc('day', now()) + interval '17 hours',
    'present', 'Absensi dummy.'
  )
  on conflict (id) do nothing;

  insert into public.payroll_periods (id, company_id, period_name, start_date, end_date, status)
  values (
    v_payroll_period_id, v_company_id,
    'Periode Uji ' || to_char(current_date, 'YYYY-MM'),
    v_payroll_start, v_payroll_end, 'draft'
  )
  on conflict (id) do nothing;

  update public.payroll_periods
  set status = 'open'
  where id = v_payroll_period_id and status = 'draft';

  insert into public.payroll_records (
    id, company_id, payroll_period_id, employee_id, base_salary,
    allowances, overtime, deductions, bonus, status
  )
  values (
    v_payroll_record_id, v_company_id, v_payroll_period_id, v_employee_id,
    5000000, 500000, 100000, 100000, 0, 'draft'
  )
  on conflict (id) do nothing;

  insert into public.product_boms (id, company_id, product_id, material_id, quantity, uom)
  values (v_bom_id, v_company_id, v_product_id, v_material_id, 0.5, 'm')
  on conflict (id) do nothing;

  insert into public.shipments (
    id, company_id, sales_order_id, expedition_id, shipment_number,
    tracking_number, status, notes
  )
  values (
    v_shipment_id, v_company_id, v_order_id, v_expedition_id, 'DUMMY-SHIP-001',
    'RESI-DUMMY-001', 'draft', 'Pengiriman dummy.'
  )
  on conflict (id) do nothing;

  insert into public.shipment_items (
    id, company_id, shipment_id, product_id, quantity, package_count, gross_weight, notes
  )
  values (
    v_shipment_item_id, v_company_id, v_shipment_id, v_product_id,
    100, 2, 15.5, 'Packing list dummy.'
  )
  on conflict (id) do nothing;

  insert into public.chart_of_accounts (id, company_id, code, name, account_type)
  values
    (v_cash_account_id, v_company_id, 'DUMMY-1001', 'Kas Uji', 'asset'),
    (v_expense_account_id, v_company_id, 'DUMMY-5001', 'Beban Uji', 'expense')
  on conflict (id) do nothing;

  insert into public.journal_entries (
    id, company_id, account_id, entry_number, entry_date, description, debit, credit, created_by
  )
  values
    (v_journal_debit_id, v_company_id, v_cash_account_id, 'DUMMY-JE-001', current_date, 'Jurnal dummy - debit', 100000, 0, v_user_id),
    (v_journal_credit_id, v_company_id, v_expense_account_id, 'DUMMY-JE-001', current_date, 'Jurnal dummy - kredit', 0, 100000, v_user_id)
  on conflict (id) do nothing;

  insert into public.documents (
    id, company_id, title, document_type, storage_path, version, status, uploaded_by
  )
  values (
    v_document_id, v_company_id, 'Dokumen Uji (metadata dummy)', 'Dummy',
    v_company_id::text || '/dummy/file-belum-diunggah.pdf', 1, 'active', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.customer_contracts (
    id, company_id, customer_id, contract_number, title, start_date, end_date,
    status, payment_terms, delivery_terms, created_by
  )
  values (
    v_contract_id, v_company_id, v_customer_id, 'DUMMY-CON-001',
    'Kontrak Pelanggan Uji', current_date, current_date + 365,
    'active', 'Pembayaran uji 30 hari', 'Pengiriman uji', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.maintenance_records (
    id, company_id, machine_id, maintenance_type, description, scheduled_at,
    status, cost, technician, created_by
  )
  values (
    v_maintenance_id, v_company_id, v_machine_id, 'Preventive',
    'Jadwal maintenance dummy.', now() + interval '7 days',
    'scheduled', 0, 'Teknisi Uji', v_user_id
  )
  on conflict (id) do nothing;

  insert into public.notifications (id, user_id, title, body, category, is_read)
  values (
    v_notification_id, v_user_id, 'Notifikasi Uji',
    'Ini adalah notifikasi dummy untuk pengujian menu.', 'general', false
  )
  on conflict (id) do nothing;

  insert into public.approvals (
    id, company_id, entity_type, entity_id, status, requested_by, notes
  )
  values (
    v_approval_id, v_company_id, 'sales_order', v_order_id, 'pending',
    v_user_id, 'Persetujuan dummy untuk pengujian.'
  )
  on conflict (id) do nothing;

  update public.sales_orders
  set status = 'pending_approval'
  where id = v_order_id and status = 'draft';
end;
$dummy$;
