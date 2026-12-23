"use client";

import { useActionState } from "react";
import {
  createErpRecord,
  updateErpRecord,
  type ErpActionState,
} from "@/lib/erp/actions";
import type { ModuleField } from "@/lib/erp/module-registry";

type Props = {
  module: string;
  fields: ModuleField[];
  relations: Record<string, Array<{ id: string; label: string }>>;
  mode: "create" | "update";
  id?: string;
  values?: Record<string, unknown>;
};

function inputValue(value: unknown, type: ModuleField["type"]) {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  return type === "datetime-local" ? stringValue.slice(0, 16) : stringValue;
}

export function ErpRecordForm({ module, fields, relations, mode, id, values }: Props) {
  const initialState: ErpActionState = {};
  const selectedAction = mode === "create" ? createErpRecord : updateErpRecord;
  const [state, formAction, pending] = useActionState(selectedAction, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="module" value={module} />
      {id && <input type="hidden" name="id" value={id} />}
      {fields.map((field) => (
        <label key={field.name} className="block">
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">{field.label}</span>
          {field.type === "select" || field.type === "boolean" ? (
            <select
              name={field.name}
              required={field.required}
              defaultValue={inputValue(values?.[field.name] ?? field.defaultValue, field.type)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-400"
            >
              <option value="" disabled>Pilih {field.label.toLowerCase()}</option>
              {field.options
                ?.filter((option) => !(
                  field.name === "status" &&
                  values?.status === "pending_approval" &&
                  ["orders", "procurement"].includes(module) &&
                  option === "cancelled"
                ))
                .map((option) => <option key={option} value={option}>{option}</option>)}
              {relations[field.name]?.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          ) : (
            <input
              name={field.name}
              type={field.type ?? "text"}
              required={field.required}
              min={field.type === "number" ? "0" : undefined}
              step={field.type === "number" ? (field.integer ? "1" : "0.01") : undefined}
              defaultValue={inputValue(values?.[field.name] ?? field.defaultValue, field.type)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-400"
            />
          )}
          {field.relation && !relations[field.name]?.length && (
            <span className="mt-1 block text-[10px] text-amber-700">Data {field.label.toLowerCase()} belum tersedia; buat data referensinya terlebih dahulu.</span>
          )}
        </label>
      ))}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{state.success}</p>}
      <button disabled={pending} className="h-9 w-full rounded-lg bg-[#173454] text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60">
        {pending ? "Menyimpan..." : mode === "create" ? "Simpan" : "Simpan Perubahan"}
      </button>
    </form>
  );
}
