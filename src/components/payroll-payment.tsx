"use client";

import { useActionState } from "react";
import { recordPayrollPayment } from "@/lib/erp/payroll-actions";
import type { ErpActionState } from "@/lib/erp/actions";

export type PayrollPaymentRecord = {
  amount: number;
  payment_method: string;
  reference: string | null;
  paid_at: string;
};

export function PayrollPaymentForm({ payrollRecordId }: { payrollRecordId: string }) {
  const [state, action, pending] = useActionState(recordPayrollPayment, {} satisfies ErpActionState);
  return (
    <form action={action} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
      <input type="hidden" name="payroll_record_id" value={payrollRecordId} />
      <label className="text-[10px] font-semibold text-slate-500">Metode<select name="payment_method" required defaultValue="bank_transfer" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="bank_transfer">Transfer Bank</option><option value="cash">Tunai</option><option value="other">Lainnya</option></select></label>
      <label className="text-[10px] font-semibold text-slate-500">Tanggal Bayar<input name="paid_at" type="date" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <label className="text-[10px] font-semibold text-slate-500">Referensi<input name="reference" maxLength={200} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
      <button disabled={pending} className="h-9 self-end rounded-lg bg-emerald-700 px-4 text-xs font-bold text-white disabled:opacity-50">{pending ? "Mencatat..." : "Catat Pembayaran"}</button>
      {(state.error || state.success) && <p role={state.error ? "alert" : "status"} className={`text-xs md:col-span-4 ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>}
    </form>
  );
}

export function PayrollPaymentDetails({ payment }: { payment: PayrollPaymentRecord }) {
  return (
    <div className="grid gap-3 text-xs text-slate-600 sm:grid-cols-2">
      <div><span className="text-slate-400">Jumlah dibayar</span><p className="mt-1 font-bold text-slate-800">{payment.amount.toLocaleString("id-ID", { style: "currency", currency: "IDR" })}</p></div>
      <div><span className="text-slate-400">Metode</span><p className="mt-1 font-semibold text-slate-800">{payment.payment_method}</p></div>
      <div><span className="text-slate-400">Tanggal</span><p className="mt-1 font-semibold text-slate-800">{new Date(payment.paid_at).toLocaleDateString("id-ID")}</p></div>
      <div><span className="text-slate-400">Referensi</span><p className="mt-1 font-semibold text-slate-800">{payment.reference || "-"}</p></div>
    </div>
  );
}
