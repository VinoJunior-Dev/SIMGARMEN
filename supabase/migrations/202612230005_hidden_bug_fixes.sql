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
