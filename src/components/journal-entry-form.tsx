"use client";

import { useActionState, useState } from "react";
import { createBalancedJournalEntry } from "@/lib/erp/journal-actions";
import type { ErpActionState } from "@/lib/erp/actions";

type JournalLine = { account_id: string; debit: string; credit: string };

export function JournalEntryForm({
  accounts,
  today,
}: {
  accounts: Array<{ id: string; label: string }>;
  today: string;
}) {
  const [lines, setLines] = useState<JournalLine[]>([
    { account_id: "", debit: "", credit: "" },
    { account_id: "", debit: "", credit: "" },
  ]);
  const [state, action, pending] = useActionState(createBalancedJournalEntry, {} satisfies ErpActionState);
  const debitTotal = lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0);
  const creditTotal = lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0);
  const balanced = debitTotal > 0 && Math.round(debitTotal * 10000) === Math.round(creditTotal * 10000);

  function updateLine(index: number, field: keyof JournalLine, value: string) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, [field]: value } : line));
  }

  return (
    <form action={action} className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="grid gap-3 md:grid-cols-3">
        <label className="text-[10px] font-semibold text-slate-500">Nomor Jurnal<input name="entry_number" required maxLength={80} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
        <label className="text-[10px] font-semibold text-slate-500">Tanggal<input name="entry_date" type="date" required defaultValue={today} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
        <label className="text-[10px] font-semibold text-slate-500">Deskripsi<input name="description" maxLength={500} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
      </div>
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <div className="space-y-2">
        {lines.map((line, index) => (
          <div key={index} className="grid gap-2 rounded-lg border border-slate-100 p-2 sm:grid-cols-[minmax(160px,1fr)_140px_140px_auto]">
            <label className="text-[10px] font-semibold text-slate-500">Akun<select value={line.account_id} required onChange={(event) => updateLine(index, "account_id", event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="" disabled>Pilih akun</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}</select></label>
            <label className="text-[10px] font-semibold text-slate-500">Debit<input type="number" min="0" step="0.0001" value={line.debit} onChange={(event) => updateLine(index, "debit", event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
            <label className="text-[10px] font-semibold text-slate-500">Kredit<input type="number" min="0" step="0.0001" value={line.credit} onChange={(event) => updateLine(index, "credit", event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" /></label>
            <button type="button" disabled={lines.length <= 2} onClick={() => setLines((current) => current.filter((_, lineIndex) => lineIndex !== index))} className="self-end rounded border border-slate-200 px-3 py-2 text-[10px] font-semibold text-red-600 disabled:opacity-40">Hapus</button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" disabled={lines.length >= 30} onClick={() => setLines((current) => [...current, { account_id: "", debit: "", credit: "" }])} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40">Tambah Baris</button>
        <div className="text-right text-xs"><span className="text-slate-500">Debit {debitTotal.toLocaleString("id-ID")} · Kredit {creditTotal.toLocaleString("id-ID")}</span><span className={`ml-2 font-semibold ${balanced ? "text-emerald-700" : "text-amber-700"}`}>{balanced ? "Seimbang" : "Belum seimbang"}</span></div>
        <button disabled={pending || !balanced || accounts.length === 0} className="h-9 rounded-lg bg-[#173454] px-4 text-xs font-bold text-white disabled:opacity-50">{pending ? "Menyimpan..." : "Catat Jurnal"}</button>
      </div>
      {accounts.length === 0 && <p className="text-xs text-amber-700">Buat akun aktif di Bagan Akun sebelum mencatat jurnal.</p>}
      {(state.error || state.success) && <p role={state.error ? "alert" : "status"} className={`text-xs ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>}
    </form>
  );
}
