"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import { softDeleteErpRecord, type ErpActionState } from "@/lib/erp/actions";

export function ErpDeleteButton({ module, id }: { module: string; id: string }) {
  const [state, formAction, pending] = useActionState(softDeleteErpRecord, {} satisfies ErpActionState);
  return (
    <form action={formAction}>
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id} />
      {state.error && <span role="alert" className="mr-2 text-[10px] text-red-600">{state.error}</span>}
      {state.success && <span role="status" className="mr-2 text-[10px] text-emerald-700">{state.success}</span>}
      <button disabled={pending} title="Hapus" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:text-red-600 disabled:opacity-50"><Trash2 size={14} /></button>
    </form>
  );
}
