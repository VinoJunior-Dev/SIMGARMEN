"use client";

import Link from "next/link";
import { Package, PackageCheck, ShoppingBag, Users } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { csvCell } from "@/lib/erp/csv";

type DashboardProps = {
  counts: { orders: number | null; inProduction: number | null; completed: number | null; employees: number | null };
  productionData: Array<{ name: string; processed: number; completed: number }>;
  stockItems: Array<{ name: string; uom: string; quantity: number; minimum: number }>;
  canReadProduction: boolean;
  canReadInventory: boolean;
  productionFailed: boolean;
  inventoryFailed: boolean;
  errors: string[];
  configured: boolean;
  todayLabel: string;
};

export function Dashboard({ counts, productionData, stockItems, canReadProduction, canReadInventory, productionFailed, inventoryFailed, errors, configured, todayLabel }: DashboardProps) {
  const kpis = [
    { label: "Total Pesanan", value: counts.orders, icon: ShoppingBag, color: "bg-blue-50 text-blue-600" },
    { label: "Dalam Produksi", value: counts.inProduction, icon: Package, color: "bg-violet-50 text-violet-600" },
    { label: "Pesanan Selesai", value: counts.completed, icon: PackageCheck, color: "bg-emerald-50 text-emerald-600" },
    { label: "Karyawan Aktif", value: counts.employees, icon: Users, color: "bg-amber-50 text-amber-600" },
  ];

  function exportDashboard() {
    const csv = [
      ["Indikator", "Nilai"],
      ["Total Pesanan", counts.orders],
      ["Dalam Produksi", counts.inProduction],
      ["Pesanan Selesai", counts.completed],
      ["Karyawan Aktif", counts.employees],
      [],
      ["Bahan", "Stok", "Satuan", "Minimum"],
      ...stockItems.map((item) => [item.name, item.quantity, item.uom, item.minimum]),
    ].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "simgarmen-dashboard.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      {!configured && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">Konfigurasi database belum tersedia. Salin <b>.env.example</b> ke <b>.env.local</b>, lalu jalankan migration Supabase.</div>}
      {errors.length > 0 && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"><b>Beberapa data dashboard gagal dimuat:</b><ul className="mt-1 list-inside list-disc">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-900">Ringkasan Operasional</h2><p className="mt-1 text-xs text-slate-500">{todayLabel}</p></div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">7 hari terakhir</span>
          <button onClick={exportDashboard} className="rounded-lg bg-[#173454] px-3 py-2 text-xs font-semibold text-white">Export CSV</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.03)]">
              <div className="flex items-start justify-between"><div className={`grid h-10 w-10 place-items-center rounded-lg ${item.color}`}><Icon size={19} /></div><span className="text-[11px] font-semibold text-slate-400">Aktual</span></div>
              <div className="mt-4 text-[25px] font-bold text-slate-900">{item.value === null ? "—" : item.value.toLocaleString("id-ID")}</div><div className="mt-1 text-xs text-slate-500">{item.label}</div>
              {item.value === null && <div className="mt-1 text-[10px] text-slate-400">Tidak tersedia untuk akun ini</div>}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.7fr)]">
        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between"><div><h3 className="text-sm font-bold text-slate-900">Aktivitas Produksi</h3><p className="mt-1 text-[11px] text-slate-400">Jumlah diproses dan selesai per hari</p></div><div className="flex gap-4 text-[10px] text-slate-500"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#2875b9]" />Diproses</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#93c5fd]" />Selesai</span></div></div>
          {!canReadProduction ? (
            <div className="grid h-[260px] place-items-center text-xs text-slate-400">Anda tidak memiliki izin untuk melihat data produksi.</div>
          ) : productionFailed ? (
            <div className="grid h-[260px] place-items-center text-xs text-slate-400">Data produksi tidak dapat dimuat.</div>
          ) : productionData.every((point) => point.processed === 0 && point.completed === 0) ? (
            <div className="grid h-[260px] place-items-center text-xs text-slate-400">Belum ada catatan tahapan produksi untuk periode ini.</div>
          ) : (
            <div className="mt-5 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={productionData} margin={{ left: -20, right: 5, top: 5, bottom: 0 }}>
                  <defs><linearGradient id="completed" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#93c5fd" stopOpacity={0.35}/><stop offset="95%" stopColor="#93c5fd" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid stroke="#edf2f7" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Area type="monotone" dataKey="processed" name="Diproses" stroke="#2875b9" fill="transparent" strokeWidth={2} />
                  <Area type="monotone" dataKey="completed" name="Selesai" stroke="#93c5fd" fill="url(#completed)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-start justify-between"><div><h3 className="text-sm font-bold text-slate-900">Stok Bahan Baku</h3><p className="mt-1 text-[11px] text-slate-400">Saldo dari inventory transaction ledger</p></div><Link href="/movements" className="text-[10px] font-semibold text-blue-700">Kartu Stok</Link></div>
          {!canReadInventory ? (
            <div className="py-8 text-center text-xs text-slate-400">Anda tidak memiliki izin untuk melihat saldo stok.</div>
          ) : inventoryFailed ? (
            <div className="py-8 text-center text-xs text-slate-400">Data stok tidak dapat dimuat.</div>
          ) : <div className="mt-5 space-y-4">
            {stockItems.map((item) => {
              const belowMinimum = item.quantity <= item.minimum;
              const ratio = item.minimum > 0 ? Math.min(100, item.quantity / (item.minimum * 2) * 100) : (item.quantity > 0 ? 100 : 0);
              return (
                <div key={item.name}>
                  <div className="mb-2 flex justify-between gap-2 text-xs"><span className="truncate font-medium text-slate-700">{item.name}</span><span className={belowMinimum ? "shrink-0 text-red-600" : "shrink-0 text-slate-400"}>{item.quantity.toLocaleString("id-ID")} {item.uom}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${belowMinimum ? "bg-red-500" : "bg-blue-500"}`} style={{ width: `${ratio}%` }} /></div>
                  {belowMinimum && <div className="mt-1 text-[10px] font-medium text-red-600">Di bawah stok minimum ({item.minimum.toLocaleString("id-ID")} {item.uom})</div>}
                </div>
              );
            })}
            {stockItems.length === 0 && <div className="py-8 text-center text-xs text-slate-400">Belum ada master bahan atau transaksi stok.</div>}
          </div>}
        </section>
      </div>
    </div>
  );
}
