"use client";

import { useActionState } from "react";
import { addShipmentItem, removeShipmentItem } from "@/lib/erp/shipment-actions";
import type { ErpActionState } from "@/lib/erp/actions";

type ShipmentItem = {
  id: string;
  product: string;
  quantity: number;
  package_count: number;
  gross_weight: number;
  notes: string | null;
};

function AddShipmentItem({ shipmentId, products }: { shipmentId: string; products: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(addShipmentItem, {} satisfies ErpActionState);
  return (
    <form action={action} className="grid gap-3 border-t border-slate-100 p-4 md:grid-cols-5">
      <input type="hidden" name="shipment_id" value={shipmentId} />
      <label className="text-[10px] font-semibold text-slate-500">Produk<select name="product_id" required defaultValue="" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="" disabled>Pilih produk</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
      <label className="text-[10px] font-semibold text-slate-500">Kuantitas<input name="quantity" type="number" min="1" step="1" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[10px] font-semibold text-slate-500">Jumlah Paket<input name="package_count" type="number" min="1" step="1" defaultValue="1" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[10px] font-semibold text-slate-500">Berat Kotor (kg)<input name="gross_weight" type="number" min="0" step="0.01" defaultValue="0" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <button disabled={pending || products.length === 0} className="h-9 self-end rounded-lg bg-[#173454] px-3 text-xs font-bold text-white disabled:opacity-50">{pending ? "Menyimpan..." : "Tambah"}</button>
      {(state.error || state.success) && <p role={state.error ? "alert" : "status"} className={`text-xs md:col-span-5 ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>}
    </form>
  );
}

function RemoveShipmentItem({ shipmentId, itemId }: { shipmentId: string; itemId: string }) {
  const [state, action, pending] = useActionState(removeShipmentItem, {} satisfies ErpActionState);
  return (
    <form action={action}>
      <input type="hidden" name="shipment_id" value={shipmentId} /><input type="hidden" name="item_id" value={itemId} />
      <button disabled={pending} className="text-[10px] font-semibold text-red-600 disabled:opacity-50">{state.error ?? state.success ?? (pending ? "..." : "Hapus")}</button>
    </form>
  );
}

export function ShipmentItems({
  shipmentId, status, items, products, canUpdate,
}: {
  shipmentId: string;
  status: string;
  items: ShipmentItem[];
  products: Array<{ id: string; name: string }>;
  canUpdate: boolean;
}) {
  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="p-4"><h3 className="text-sm font-bold text-slate-900">Packing List</h3><p className="mt-1 text-[11px] text-slate-400">{items.length} baris produk · {items.reduce((sum, item) => sum + item.package_count, 0)} paket</p></div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-400"><tr><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Kuantitas</th><th className="px-4 py-3">Paket</th><th className="px-4 py-3">Berat (kg)</th><th className="px-4 py-3">Catatan</th><th className="px-4 py-3">Aksi</th></tr></thead>
          <tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100 text-slate-600"><td className="px-4 py-3 font-medium text-slate-800">{item.product}</td><td className="px-4 py-3">{item.quantity}</td><td className="px-4 py-3">{item.package_count}</td><td className="px-4 py-3">{item.gross_weight.toLocaleString("id-ID")}</td><td className="px-4 py-3">{item.notes || "-"}</td><td className="px-4 py-3">{status === "draft" && canUpdate ? <RemoveShipmentItem shipmentId={shipmentId} itemId={item.id} /> : "-"}</td></tr>)}</tbody>
        </table>
      </div>
      {items.length === 0 && <div className="py-8 text-center text-xs text-slate-400">Packing list masih kosong. Tambahkan produk sebelum pengiriman disiapkan.</div>}
      {status === "draft" && canUpdate && <AddShipmentItem shipmentId={shipmentId} products={products} />}
    </section>
  );
}
