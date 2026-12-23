import { AppShell } from "@/components/app-shell";
import { canAccessModule, getAuthenticatedAccess } from "@/lib/erp/access";
import { isValidReportDate, reportDefinitions } from "@/lib/erp/report-config";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ report?: string; start_date?: string; end_date?: string }>;
}) {
  const params = await searchParams;
  let access: Awaited<ReturnType<typeof getAuthenticatedAccess>>;
  try {
    access = await getAuthenticatedAccess();
  } catch (error) {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    return (
      <AppShell>
        <div role="alert" className="mx-auto max-w-[1500px] rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error instanceof Error ? error.message : "Laporan tidak dapat dimuat."}
        </div>
      </AppShell>
    );
  }
  const availableReports = Object.entries(reportDefinitions)
    .filter(([, report]) => canAccessModule(access, report.permission, "read"));
  if (availableReports.length === 0) {
    return (
      <AppShell>
        <div className="mx-auto max-w-[1500px] rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Akun ini tidak memiliki izin untuk melihat laporan.
        </div>
      </AppShell>
    );
  }
  const selectedReport = availableReports.some(([key]) => key === params.report)
    ? params.report!
    : availableReports[0][0];
  const definition = reportDefinitions[selectedReport];
  const startDate = params.start_date ?? "";
  const endDate = params.end_date ?? "";
  let rows: Array<Record<string, unknown>> = [];
  let errorMessage = "";

  if ((startDate && !isValidReportDate(startDate)) || (endDate && !isValidReportDate(endDate))) {
    errorMessage = "Rentang tanggal tidak valid.";
  } else if (startDate && endDate && startDate > endDate) {
    errorMessage = "Tanggal mulai tidak boleh melewati tanggal akhir.";
  } else {
    try {
      let query = access.supabase
        .from(definition.table)
        .select(definition.columns.map((column) => column.name).join(","));
      if (definition.dateColumn && startDate) query = query.gte(definition.dateColumn, startDate);
      if (definition.dateColumn && endDate && definition.timestampColumn) {
        const exclusiveEnd = new Date(`${endDate}T00:00:00.000Z`);
        exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
        query = query.lt(definition.dateColumn, exclusiveEnd.toISOString());
      } else if (definition.dateColumn && endDate) {
        query = query.lte(definition.dateColumn, endDate);
      }
      if (definition.hasDeletedAt !== false) query = query.is("deleted_at", null);
      const { data, error } = await query.order(definition.orderColumn ?? definition.dateColumn ?? "name", { ascending: definition.ascending ?? false }).limit(100).returns<Array<Record<string, unknown>>>();
      if (error) throw new Error(error.message);
      rows = data ?? [];
    } catch (error) {
      if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
      errorMessage = error instanceof Error ? error.message : "Laporan tidak dapat dimuat.";
    }
  }

  function exportHref(format: "csv" | "xlsx" | "pdf") {
    const exportParams = new URLSearchParams({ format });
    if (startDate) exportParams.set("start_date", startDate);
    if (endDate) exportParams.set("end_date", endDate);
    return `/api/reports/${selectedReport}?${exportParams}`;
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">Laporan Operasional</h2>
          <p className="mt-1 text-xs text-slate-500">Pratinjau dan ekspor data aktual sesuai hak akses akun.</p>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {availableReports.map(([key, report]) => (
            <a key={key} href={`/reports?report=${key}`} aria-current={key === selectedReport ? "page" : undefined} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${key === selectedReport ? "border-[#173454] bg-[#173454] text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
              {report.title}
            </a>
          ))}
        </div>
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 p-4">
            <div><h3 className="text-sm font-bold text-slate-800">{definition.title}</h3><p className="mt-1 text-[11px] text-slate-400">{definition.description}</p></div>
            <div className="flex flex-wrap items-end gap-2">
              {definition.dateColumn && <form action="/reports" className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="report" value={selectedReport} />
                <label className="text-[10px] font-semibold text-slate-500">Dari<input type="date" name="start_date" defaultValue={startDate} className="mt-1 block h-9 rounded-lg border border-slate-200 px-2 text-xs" /></label>
                <label className="text-[10px] font-semibold text-slate-500">Sampai<input type="date" name="end_date" defaultValue={endDate} className="mt-1 block h-9 rounded-lg border border-slate-200 px-2 text-xs" /></label>
                <button className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700">Filter</button>
              </form>}
              <a href={exportHref("csv")} className="flex h-9 items-center rounded-lg bg-[#173454] px-3 text-xs font-semibold text-white">CSV</a>
              <a href={exportHref("xlsx")} className="flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700">Excel</a>
              <a href={exportHref("pdf")} className="flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700">PDF</a>
            </div>
          </div>
          {errorMessage && <div role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{errorMessage}</div>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr>{definition.columns.map((column) => <th key={column.name} className="px-4 py-3">{column.label}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, index) => <tr key={`${String(row[definition.columns[0].name] ?? "row")}-${index}`} className="border-t border-slate-100 text-slate-600">
                  {definition.columns.map((column) => <td key={column.name} className="whitespace-nowrap px-4 py-3">{String(row[column.name] ?? "-")}</td>)}
                </tr>)}
              </tbody>
            </table>
          </div>
          {!errorMessage && <div className="border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">Pratinjau menampilkan maksimal 100 baris. Ekspor CSV, Excel, dan PDF memuat hingga 5.000 baris; filter tanggal diterapkan bila tersedia.</div>}
          {!errorMessage && rows.length === 0 && <div className="py-12 text-center text-xs text-slate-400">Tidak ada data untuk filter ini.</div>}
        </section>
      </div>
    </AppShell>
  );
}
