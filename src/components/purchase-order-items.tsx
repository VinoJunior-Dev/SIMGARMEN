"use client";

import { useActionState } from "react";
import { addPurchaseOrderItem, deletePurchaseOrderItem, receivePurchaseOrderItem } from "@/lib/erp/purchase-order-actions";
import type { ErpActionState } from "@/lib/erp/actions";

type PurchaseItem = {
  id: string;
  material_id: string;
  material: string;
  quantity: number;
  received_quantity: number;
  unit_price: number;
};

function AddPurchaseItem({ orderId, materials }: { orderId: string; materials: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(addPurchaseOrderItem, {} satisfies ErpActionState);
  return (
    <form action={action} className="grid gap-3 border-t border-slate-100 p-4 md:grid-cols-4">
      <input type="hidden" name="purchase_order_id" value={orderId} />
      <label className="text-[11px] font-semibold text-slate-600">Bahan<select name="material_id" required defaultValue="" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="" disabled>Pilih bahan</option>{materials.map((material) => <option key={material.id} value={material.id}>{material.name}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-600">Kuantitas<input name="quantity" type="number" min="0.0001" step="0.0001" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Harga Satuan<input name="unit_price" type="number" min="0" step="0.01" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <button disabled={pending || materials.length === 0} className="h-9 self-end rounded-lg bg-[#173454] px-3 text-xs font-bold text-white disabled:opacity-50">{pending ? "Menyimpan..." : "Tambah Item"}</button>
      {(state.error || state.success) && <p role={state.error ? "alert" : "status"} className={`text-xs md:col-span-4 ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>}
    </form>
  );
}

function ReceiveItem({ orderId, item }: { orderId: string; item: PurchaseItem }) {
  const [state, action, pending] = useActionState(receivePurchaseOrderItem, {} satisfies ErpActionState);
  const remaining = item.quantity - item.received_quantity;
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="purchase_order_id" value={orderId} /><input type="hidden" name="item_id" value={item.id} />
      <input name="quantity" type="number" min="0.0001" max={remaining} step="0.0001" required className="h-8 w-24 rounded border border-slate-200 px-2 text-[10px]" aria-label="Jumlah diterima" />
      <button disabled={pending || remaining <= 0} className="text-[10px] font-semibold text-blue-700 disabled:text-slate-400">{pending ? "..." : "Terima"}</button>
      {(state.error || state.success) && <span role={state.error ? "alert" : "status"} className={`text-[10px] ${state.error ? "text-red-600" : "text-emerald-700"}`}>{state.error ?? state.success}</span>}
    </form>
  );
}

function DeletePurchaseItem({ orderId, itemId }: { orderId: string; itemId: string }) {
  const [state, action, pending] = useActionState(deletePurchaseOrderItem, {} satisfies ErpActionState);
  return (
    <form action={action}>
      <input type="hidden" name="purchase_order_id" value={orderId} /><input type="hidden" name="item_id" value={itemId} />
      <button disabled={pending} className="text-[10px] font-semibold text-red-600 disabled:opacity-50">{state.error ?? state.success ?? (pending ? "..." : "Hapus")}</button>
    </form>
  );
}

export function PurchaseOrderItems({
  orderId, status, items, materials, canAdd, canDelete, canReceive,
}: {
  orderId: string; status: string; items: PurchaseItem[]; materials: Array<{ id: string; name: string }>;
  canAdd: boolean; canDelete: boolean; canReceive: boolean;
}) {
  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between p-4"><div><h3 className="text-sm font-bold text-slate-900">Item Purchase Order</h3><p className="mt-1 text-[11px] text-slate-400">{items.length} bahan tercatat</p></div><div className="text-right text-xs font-bold text-slate-800">Total: {total.toLocaleString("id-ID", { style: "currency", currency: "IDR" })}</div></div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-400"><tr><th className="px-4 py-3">Bahan</th><th className="px-4 py-3">Dipesan</th><th className="px-4 py-3">Diterima</th><th className="px-4 py-3">Harga</th><th className="px-4 py-3">Subtotal</th><th className="px-4 py-3">Aksi</th></tr></thead>
          <tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100 text-slate-600"><td className="px-4 py-3 font-medium text-slate-800">{item.material}</td><td className="px-4 py-3">{item.quantity}</td><td className="px-4 py-3">{item.received_quantity}</td><td className="px-4 py-3">{item.unit_price.toLocaleString("id-ID")}</td><td className="px-4 py-3">{(item.quantity * item.unit_price).toLocaleString("id-ID")}</td><td className="px-4 py-3">{status === "draft" && canDelete ? <DeletePurchaseItem orderId={orderId} itemId={item.id} /> : canReceive && ["approved", "ordered", "partially_received"].includes(status) ? <ReceiveItem orderId={orderId} item={item} /> : "-"}</td></tr>)}</tbody>
        </table>
      </div>
      {items.length === 0 && <div className="py-8 text-center text-xs text-slate-400">Belum ada baris pembelian.</div>}
      {status === "draft" && canAdd && <AddPurchaseItem orderId={orderId} materials={materials} />}
    </section>
  );
}
