"use client";

import { useActionState, useState } from "react";
import { Download, UploadCloud } from "lucide-react";
import { getErpDocumentUrl, uploadErpDocument } from "@/lib/erp/document-actions";
import type { ErpActionState } from "@/lib/erp/actions";

export function DocumentUploadForm() {
  const [state, action, pending] = useActionState(uploadErpDocument, {} satisfies ErpActionState);
  return (
    <form action={action} encType="multipart/form-data" className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-4">
      <label className="text-[11px] font-semibold text-slate-600">Judul<input name="title" minLength={2} required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Jenis Dokumen<input name="document_type" required placeholder="Invoice, technical pack..." className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /><span className="mt-1 block text-[10px] font-normal text-slate-400">Judul dan jenis yang sama akan menjadi versi berikutnya.</span></label>
      <label className="text-[11px] font-semibold text-slate-600">File (maks. 10 MB)<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx" required className="mt-1 block w-full text-[10px]" /></label>
      <button disabled={pending} className="flex h-9 items-center justify-center gap-2 self-end rounded-lg bg-[#173454] px-4 text-xs font-bold text-white disabled:opacity-50"><UploadCloud size={14} />{pending ? "Mengunggah..." : "Unggah"}</button>
      {(state.error || state.success) && <p role={state.error ? "alert" : "status"} className={`text-xs md:col-span-4 ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</p>}
    </form>
  );
}

export function DocumentDownloadButton({ id }: { id: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function download() {
    setPending(true);
    setError("");
    const result = await getErpDocumentUrl(id);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.url) window.open(result.url, "_blank", "noopener,noreferrer");
  }
  return (
    <div>
      <button onClick={() => void download()} disabled={pending} className="flex items-center gap-1 text-xs font-semibold text-blue-700 disabled:opacity-50"><Download size={14} />{pending ? "Menyiapkan..." : "Unduh"}</button>
      {error && <span role="alert" className="text-[10px] text-red-600">{error}</span>}
    </div>
  );
}
