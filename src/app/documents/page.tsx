import { AppShell } from "@/components/app-shell";
import { DocumentDownloadButton, DocumentUploadForm } from "@/components/document-tools";
import { canAccessModule, requireModuleAccess } from "@/lib/erp/access";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const access = await requireModuleAccess("documents", "read").catch((error: unknown) => {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    throw error;
  });
  const canCreate = canAccessModule(access, "documents", "create");
  const { data: documents, error } = await access.supabase
    .from("documents")
    .select("id,title,document_type,storage_path,version,status,created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Gagal memuat dokumen: ${error.message}`);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div><h2 className="text-xl font-bold text-slate-900">Manajemen Dokumen</h2><p className="mt-1 text-xs text-slate-500">File disimpan privat dan hanya dibagikan menggunakan signed URL sementara.</p></div>
        {canCreate && <DocumentUploadForm />}
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="border-b border-slate-100 p-4 text-sm font-bold text-slate-800">Arsip dokumen</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-4 py-3">Judul</th><th className="px-4 py-3">Jenis</th><th className="px-4 py-3">Versi</th><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Aksi</th></tr></thead>
              <tbody>{(documents ?? []).map((document) => <tr key={document.id} className="border-t border-slate-100 text-slate-600"><td className="px-4 py-3 font-medium text-slate-800">{document.title}</td><td className="px-4 py-3">{document.document_type}</td><td className="px-4 py-3">v{document.version}</td><td className="px-4 py-3">{new Date(document.created_at).toLocaleDateString("id-ID")}</td><td className="px-4 py-3"><DocumentDownloadButton id={document.id} /></td></tr>)}</tbody>
            </table>
          </div>
          {documents?.length === 0 && <div className="py-12 text-center text-xs text-slate-400">Belum ada dokumen.</div>}
        </section>
      </div>
    </AppShell>
  );
}
