import { AppShell } from "@/components/app-shell";
import Link from "next/link";
import { erpModules } from "@/lib/erp/module-registry";
import { ErpRecordForm } from "@/components/erp-record-form";
import { canAccessModule, requireModuleAccess } from "@/lib/erp/access";
import { getRelationOptions } from "@/lib/erp/relation-options";
import { SalesOrderItems } from "@/components/sales-order-items";
import { PurchaseOrderItems } from "@/components/purchase-order-items";
import { ApprovalRequestForm } from "@/components/user-management-forms";
import { PayrollPaymentDetails, PayrollPaymentForm } from "@/components/payroll-payment";
import { ShipmentItems } from "@/components/shipment-items";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DetailPage({
  params,
}: {
  params: Promise<{ module: string; id: string }>;
}) {
  const { module, id } = await params;
  const data = erpModules[module];
  if (!data || data.immutable || data.readOnly) notFound();

  const access = await requireModuleAccess(module, "read").catch((accessError: unknown) => {
    if (accessError instanceof Error && accessError.message.includes("Sesi pengguna")) redirect("/login");
    throw accessError;
  });
  const supabase = access.supabase;
  const canUpdate = canAccessModule(access, module, "update");
  const canDelete = canAccessModule(access, module, "delete");
  const canReceive = canAccessModule(access, "movements", "create");
  let recordQuery = supabase.from(data.table).select("*").eq("id", id);
  if (data.hasDeletedAt !== false) recordQuery = recordQuery.is("deleted_at", null);
  const { data: record, error } = await recordQuery.single();
  if (error?.code === "PGRST116") notFound();
  if (error) throw new Error(`Gagal memuat detail: ${error.message}`);
  if (!record) notFound();
  const relationOptions: Record<string, Array<{ id: string; label: string }>> = {};
  for (const field of data.fields) {
    if (field.relation) {
      relationOptions[field.name] = await getRelationOptions(
        supabase,
        field.relation.table,
        field.relation.labelField,
      );
    }
  }

  const row = record as Record<string, unknown>;
  let orderItems: Array<{ id: string; product: string; quantity: number; size: string | null; color: string | null; unit_price: number }> = [];
  let products: Array<{ id: string; name: string }> = [];
  let purchaseItems: Array<{ id: string; material_id: string; material: string; quantity: number; received_quantity: number; unit_price: number }> = [];
  let materials: Array<{ id: string; name: string }> = [];
  let shipmentItems: Array<{ id: string; product: string; quantity: number; package_count: number; gross_weight: number; notes: string | null }> = [];
  let shippingProducts: Array<{ id: string; name: string }> = [];
  let payrollPayment: { amount: number; payment_method: string; reference: string | null; paid_at: string } | null = null;
  if (module === "orders") {
    const { data: itemRecords, error: itemError } = await supabase
      .from("sales_order_items")
      .select("id,product_id,quantity,size,color,unit_price")
      .eq("order_id", id)
      .order("created_at");
    if (itemError) throw new Error(`Gagal memuat item pesanan: ${itemError.message}`);
    const productIds = [...new Set((itemRecords ?? []).map((item) => item.product_id))];
    if (productIds.length > 0) {
      const { data: productRecords, error: productError } = await supabase
        .from("products")
        .select("id,name")
        .in("id", productIds);
      if (productError) throw new Error(`Gagal memuat daftar produk: ${productError.message}`);
      products = productRecords ?? [];
    }
    const productNames = new Map(products.map((product) => [product.id, product.name]));
    orderItems = (itemRecords ?? []).map((item) => ({
      id: item.id,
      product: productNames.get(item.product_id) ?? "Produk tidak tersedia",
      quantity: item.quantity,
      size: item.size,
      color: item.color,
      unit_price: Number(item.unit_price),
    }));

    products = (await getRelationOptions(supabase, "products", "name"))
      .map(({ id: productId, label }) => ({ id: productId, name: label }));
  }
  if (module === "procurement") {
    const { data: itemRecords, error: itemError } = await supabase
      .from("purchase_order_items")
      .select("id,material_id,quantity,received_quantity,unit_price")
      .eq("purchase_order_id", id)
      .is("deleted_at", null)
      .order("created_at");
    if (itemError) throw new Error(`Gagal memuat baris pembelian: ${itemError.message}`);
    const materialIds = [...new Set((itemRecords ?? []).map((item) => item.material_id))];
    if (materialIds.length > 0) {
      const { data: materialRecords, error: materialError } = await supabase
        .from("materials")
        .select("id,name")
        .in("id", materialIds);
      if (materialError) throw new Error(`Gagal memuat nama bahan: ${materialError.message}`);
      materials = materialRecords ?? [];
    }
    const materialNames = new Map(materials.map((material) => [material.id, material.name]));
    purchaseItems = (itemRecords ?? []).map((item) => ({
      id: item.id,
      material_id: item.material_id,
      material: materialNames.get(item.material_id) ?? "Bahan tidak tersedia",
      quantity: Number(item.quantity),
      received_quantity: Number(item.received_quantity),
      unit_price: Number(item.unit_price),
    }));
    materials = (await getRelationOptions(supabase, "materials", "name"))
      .map(({ id: materialId, label }) => ({ id: materialId, name: label }));
  }
  if (module === "payroll") {
    const { data: payment, error: paymentError } = await supabase
      .from("payroll_payments")
      .select("amount,payment_method,reference,paid_at")
      .eq("payroll_record_id", id)
      .maybeSingle();
    if (paymentError) throw new Error(`Gagal memuat pembayaran payroll: ${paymentError.message}`);
    if (payment) {
      payrollPayment = { ...payment, amount: Number(payment.amount) };
    }
  }
  if (module === "shipping") {
    const { data: itemRecords, error: itemError } = await supabase
      .from("shipment_items")
      .select("id,product_id,quantity,package_count,gross_weight,notes")
      .eq("shipment_id", id)
      .is("deleted_at", null)
      .order("created_at");
    if (itemError) throw new Error(`Gagal memuat packing list: ${itemError.message}`);
    const productIds = [...new Set((itemRecords ?? []).map((item) => item.product_id))];
    if (productIds.length > 0) {
      const { data: productRecords, error: productError } = await supabase
        .from("products")
        .select("id,name")
        .in("id", productIds);
      if (productError) throw new Error(`Gagal memuat produk packing list: ${productError.message}`);
      shippingProducts = productRecords ?? [];
    }
    const productNames = new Map(shippingProducts.map((product) => [product.id, product.name]));
    shipmentItems = (itemRecords ?? []).map((item) => ({
      id: item.id,
      product: productNames.get(item.product_id) ?? "Produk tidak tersedia",
      quantity: item.quantity,
      package_count: item.package_count,
      gross_weight: Number(item.gross_weight),
      notes: item.notes,
    }));
    shippingProducts = (await getRelationOptions(supabase, "products", "name"))
      .map(({ id: productId, label }) => ({ id: productId, name: label }));
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-5"><h2 className="text-xl font-bold text-slate-900">Detail {data.title}</h2><p className="mt-1 text-xs text-slate-500">Ubah data {data.title.toLowerCase()}</p></div>
        {module === "orders" && <SalesOrderItems orderId={id} status={String(row.status)} items={orderItems} products={products} canAdd={canUpdate} canDelete={canDelete} />}
        {module === "procurement" && <PurchaseOrderItems orderId={id} status={String(row.status)} items={purchaseItems} materials={materials} canAdd={canUpdate} canDelete={canUpdate} canReceive={canReceive} />}
        {module === "shipping" && <ShipmentItems shipmentId={id} status={String(row.status)} items={shipmentItems} products={shippingProducts} canUpdate={canUpdate} />}
        {canUpdate && ["orders", "procurement", "payroll"].includes(module) && row.status === "draft" && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4"><ApprovalRequestForm module={module} id={id} /></div>}
        {canUpdate && module === "payroll" && row.status === "approved" && !payrollPayment && <section className="mb-5 rounded-xl border border-emerald-200 bg-white p-4"><h3 className="mb-3 text-sm font-bold text-slate-800">Pembayaran Payroll</h3><PayrollPaymentForm payrollRecordId={id} /></section>}
        {module === "payroll" && payrollPayment && <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-sm font-bold text-slate-800">Bukti Pembayaran</h3><PayrollPaymentDetails payment={payrollPayment} /></section>}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          {canUpdate ? (
            <ErpRecordForm module={module} fields={data.fields} relations={relationOptions} mode="update" id={id} values={row} />
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              {data.fields.map((field) => {
                const value = row[field.name];
                const related = field.relation
                  ? relationOptions[field.name]?.find((option) => option.id === String(value))?.label
                  : undefined;
                return (
                  <div key={field.name}>
                    <dt className="text-[11px] font-semibold text-slate-500">{field.label}</dt>
                    <dd className="mt-1 break-words text-sm text-slate-800">{String(related ?? value ?? "-")}</dd>
                  </div>
                );
              })}
            </dl>
          )}
          <div className="flex items-end gap-2 md:col-span-2">
            <Link href={`/${module}`} className="grid h-10 place-items-center rounded-lg border border-slate-200 px-5 text-xs font-semibold text-slate-600">Kembali</Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
