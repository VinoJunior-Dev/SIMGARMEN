import { AppShell } from "@/components/app-shell";
import Link from "next/link";
import { erpModules } from "@/lib/erp/module-registry";
import { ErpRecordForm } from "@/components/erp-record-form";
import { ErpDeleteButton } from "@/components/erp-delete-button";
import { requireModuleAccess } from "@/lib/erp/access";
import { JournalEntryForm } from "@/components/journal-entry-form";
import { Plus, Search } from "lucide-react";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return Object.keys(erpModules).map((module) => ({ module }));
}

type ModuleRow = Record<string, unknown>;

export default async function ModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { module } = await params;
  const { q = "", page: pageParam = "1" } = await searchParams;
  const requestedPage = Number(pageParam);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 1_000_000) : 1;
  const pageSize = 50;
  const data = erpModules[module];
  if (!data) notFound();

  let rows: ModuleRow[] = [];
  let totalCount = 0;
  const relationOptions: Record<string, Array<{ id: string; label: string }>> = {};
  let errorMessage = "";
  let canCreateJournal = false;
  const normalizedQuery = q.trim().toLowerCase();
  let accessContext: Awaited<ReturnType<typeof requireModuleAccess>> | undefined;

  try {
    accessContext = await requireModuleAccess(module, "read");
    let query = accessContext.supabase
      .from(data.table)
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });
    if (data.hasDeletedAt !== false) query = query.is("deleted_at", null);
    if (normalizedQuery && data.searchFields.length > 0) {
      const safeQuery = normalizedQuery.replace(/[(),\\]/g, " ").trim();
      if (safeQuery) query = query.or(data.searchFields.map((field) => `${field}.ilike.%${safeQuery}%`).join(","));
    }
    const relationRequests = data.fields
      .filter((field) => field.relation)
      .map(async (field) => {
        const relation = field.relation!;
        const { data: options, error } = await accessContext!.supabase
          .from(relation.table)
          .select("*")
          .is("deleted_at", null)
          .order(relation.labelField)
          .limit(200);
        if (error) throw error;
        return [field.name, (options ?? []).map((option) => ({
          id: String(option.id),
          label: String(option[relation.labelField] ?? option.id),
        }))] as const;
      });
    const [relatedOptions, { data: records, error, count }] = await Promise.all([
      Promise.all(relationRequests),
      query.range((page - 1) * pageSize, page * pageSize - 1),
    ]);
    for (const [fieldName, options] of relatedOptions) relationOptions[fieldName] = options;
    if (error) throw error;
    rows = (records as ModuleRow[] | null) ?? [];
    totalCount = count ?? rows.length;
    if (module === "journals") {
      try {
        await requireModuleAccess("journals", "create");
        canCreateJournal = true;
      } catch (accessError) {
        if (!(accessError instanceof Error) || !accessError.message.includes("tidak memiliki izin")) throw accessError;
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    errorMessage = error instanceof Error ? error.message : "Data tidak dapat dimuat";
  }

  const columns = [...data.fields, ...(data.displayFields ?? [])]
    .filter((field) => field.name !== "company_id")
    .slice(0, 7);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-bold text-slate-900">{data.title}</h2><p className="mt-1 text-xs text-slate-500">{data.description}</p></div>
          {!data.readOnly && !data.noCreate && <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg bg-[#173454] px-4 py-2.5 text-xs font-semibold text-white"><Plus size={15} />Tambah Data</summary>
            <div className="absolute right-0 z-20 mt-2 w-[min(360px,calc(100vw-32px))] rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
              <ErpRecordForm module={module} fields={data.fields} relations={relationOptions} mode="create" />
            </div>
          </details>}
        </div>

        {module === "journals" && canCreateJournal && <JournalEntryForm accounts={relationOptions.account_id ?? []} today={new Date().toISOString().slice(0, 10)} />}
        {errorMessage && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{errorMessage}</div>}

        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <form className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <Search size={14} className="text-slate-400" />
              <input name="q" defaultValue={q} className="w-56 border-0 text-xs outline-none" placeholder={`Cari ${data.title.toLowerCase()}...`} />
            </form>
            <span className="text-xs text-slate-400">{totalCount.toLocaleString("id-ID")} data</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>{columns.map((field) => <th key={field.name} className="px-4 py-3">{field.label}</th>)}<th className="px-4 py-3">Aksi</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={String(row.id)} className="border-t border-slate-100 text-xs text-slate-600">
                    {columns.map((field) => {
                      const value = row[field.name];
                      const related = field.relation
                        ? relationOptions[field.name]?.find((option) => option.id === String(value))?.label
                        : undefined;
                      return <td key={field.name} className="px-4 py-4">{String(related ?? value ?? "-")}</td>;
                    })}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        {!data.immutable && <Link href={`/${module}/${String(row.id)}`} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-[10px] font-bold text-slate-500" title="Detail">ID</Link>}
                        {data.hasDeletedAt !== false && !data.immutable && <ErpDeleteButton module={module} id={String(row.id)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && <div className="py-16 text-center"><div className="text-sm font-semibold text-slate-700">{errorMessage ? "Data gagal dimuat" : "Belum ada data"}</div><p className="mt-1 text-xs text-slate-400">{errorMessage ? "Periksa akses database atau policy RLS." : "Gunakan tombol Tambah Data untuk membuat entri baru."}</p></div>}
          {totalCount > pageSize && <div className="flex items-center justify-between border-t border-slate-100 p-4 text-xs text-slate-500"><span>Halaman {page} dari {Math.ceil(totalCount / pageSize)}</span><div className="flex gap-2"><Link aria-disabled={page <= 1} href={`?${new URLSearchParams({ ...(q ? { q } : {}), page: String(Math.max(1, page - 1)) })}`} className={`rounded border px-3 py-1.5 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-slate-50"}`}>Sebelumnya</Link><Link aria-disabled={page >= Math.ceil(totalCount / pageSize)} href={`?${new URLSearchParams({ ...(q ? { q } : {}), page: String(Math.min(Math.ceil(totalCount / pageSize), page + 1)) })}`} className={`rounded border px-3 py-1.5 ${page >= Math.ceil(totalCount / pageSize) ? "pointer-events-none opacity-40" : "hover:bg-slate-50"}`}>Berikutnya</Link></div></div>}
        </section>
      </div>
    </AppShell>
  );
}
