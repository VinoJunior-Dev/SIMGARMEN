"use client";

import { useActionState } from "react";
import { addSalesOrderItem, deleteSalesOrderItem } from "@/lib/erp/order-item-actions";
import type { ErpActionState } from "@/lib/erp/actions";

type Props = {
  orderId: string;
  status: string;
  items: Array<{ id: string; product: string; quantity: number; size: string | null; color: string | null; unit_price: number }>;
  products: Array<{ id: string; name: string }>;
  canAdd: boolean;
  canDelete: boolean;
};

function AddItemForm({ orderId, products }: Pick<Props, "orderId" | "products">) {
  const [state, action, pending] = useActionState(addSalesOrderItem, {} satisfies ErpActionState);
  return (
    <form action={action} className="grid gap-3 border-t border-slate-100 p-4 md:grid-cols-6">
      <input type="hidden" name="order_id" value={orderId} />
      <label className="text-[11px] font-semibold text-slate-600 md:col-span-2">Produk
        <select name="product_id" required defaultValue="" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs">
          <option value="" disabled>Pilih produk</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
      </label>
      <label className="text-[11px] font-semibold text-slate-600">Jumlah<input name="quantity" type="number" min="1" step="1" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Harga Satuan<input name="unit_price" type="number" min="0" step="0.01" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Ukuran<input name="size" className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Warna<input name="color" className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      {state.error && <p role="alert" className="text-xs text-red-700 md:col-span-5">{state.error}</p>}
      {state.success && <p role="status" className="text-xs text-emerald-700 md:col-span-5">{state.success}</p>}
      <button disabled={pending || products.length === 0} className="h-9 self-end rounded-lg bg-[#173454] px-3 text-xs font-bold text-white disabled:opacity-50">{pending ? "Menyimpan..." : "Tambah Item"}</button>
    </form>
  );
}

function DeleteItemForm({ orderId, id }: { orderId: string; id: string }) {
  const [state, action, pending] = useActionState(deleteSalesOrderItem, {} satisfies ErpActionState);
  return (
    <form action={action}>
      <input type="hidden" name="order_id" value={orderId} /><input type="hidden" name="id" value={id} />
      <button disabled={pending} className="text-[10px] font-semibold text-red-600 disabled:opacity-50">{state.error ?? (pending ? "..." : "Hapus")}</button>
    </form>
  );
}

export function SalesOrderItems({ orderId, status, items, products, canAdd, canDelete }: Props) {
  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between p-4"><div><h3 className="text-sm font-bold text-slate-900">Item Pesanan</h3><p className="mt-1 text-[11px] text-slate-400">{items.length} produk terdaftar</p></div><div className="text-right text-xs font-bold text-slate-800">Total: {total.toLocaleString("id-ID", { style: "currency", currency: "IDR" })}</div></div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-400"><tr><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Ukuran / Warna</th><th className="px-4 py-3">Jumlah</th><th className="px-4 py-3">Harga</th><th className="px-4 py-3">Subtotal</th><th className="px-4 py-3">Aksi</th></tr></thead>
          <tbody>{items.map((item) => <tr key={item.id} className="border-t border-slate-100 text-slate-600"><td className="px-4 py-3 font-medium text-slate-800">{item.product}</td><td className="px-4 py-3">{[item.size, item.color].filter(Boolean).join(" / ") || "-"}</td><td className="px-4 py-3">{item.quantity}</td><td className="px-4 py-3">{item.unit_price.toLocaleString("id-ID")}</td><td className="px-4 py-3">{(item.quantity * item.unit_price).toLocaleString("id-ID")}</td><td className="px-4 py-3">{status === "draft" && canDelete && <DeleteItemForm orderId={orderId} id={item.id} />}</td></tr>)}</tbody>
        </table>
      </div>
      {items.length === 0 && <div className="py-8 text-center text-xs text-slate-400">Belum ada item. Tambahkan produk untuk menyelesaikan pesanan.</div>}
      {status === "draft" && canAdd && <AddItemForm orderId={orderId} products={products} />}
    </section>
  );
}

