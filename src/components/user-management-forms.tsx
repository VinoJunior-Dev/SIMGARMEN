"use client";

import { useActionState } from "react";
import { inviteCompanyUser, saveRolePermissions, setCompanyUserActive } from "@/lib/erp/user-actions";
import { submitRecordForApproval } from "@/lib/erp/actions";
import type { ErpActionState } from "@/lib/erp/actions";

const roles = [
  "super_admin", "director", "factory_manager", "production_manager", "production_supervisor",
  "warehouse_staff", "purchasing_staff", "qc_staff", "hr_staff", "finance_staff", "shipping_staff", "operator",
];

export function InviteUserForm({ branches }: { branches: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(inviteCompanyUser, {} satisfies ErpActionState);
  return (
    <form action={action} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-5">
      <label className="text-[11px] font-semibold text-slate-600">Nama<input name="full_name" required minLength={2} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Email<input name="email" type="email" required className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" /></label>
      <label className="text-[11px] font-semibold text-slate-600">Role<select name="role" required defaultValue="operator" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs">{roles.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-600">Cabang<select name="branch_id" defaultValue="" className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="">Tanpa cabang</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
      <button disabled={pending} className="h-9 self-end rounded-lg bg-[#173454] px-4 text-xs font-bold text-white disabled:opacity-50">{pending ? "Mengirim..." : "Undang Pengguna"}</button>
      {state.error && <p role="alert" className="text-xs text-red-700 md:col-span-5">{state.error}</p>}
      {state.success && <p role="status" className="text-xs text-emerald-700 md:col-span-5">{state.success}</p>}
    </form>
  );
}

export function UserActiveForm({ userId, active }: { userId: string; active: boolean }) {
  const [state, action, pending] = useActionState(setCompanyUserActive, {} satisfies ErpActionState);
  return (
    <form action={action}>
      <input type="hidden" name="user_id" value={userId} />
      <input type="hidden" name="is_active" value={String(!active)} />
      <button disabled={pending} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold disabled:opacity-50 ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
        {state.error ?? state.success ?? (pending ? "..." : active ? "Aktif · Nonaktifkan" : "Nonaktif · Aktifkan")}
      </button>
    </form>
  );
}

export function RolePermissionsForm({
  role,
  permissions,
  selected,
}: {
  role: string;
  permissions: Array<{ id: string; module: string; action: string }>;
  selected: string[];
}) {
  const [state, action, pending] = useActionState(saveRolePermissions, {} satisfies ErpActionState);
  const groups = new Map<string, typeof permissions>();
  for (const permission of permissions) {
    groups.set(permission.module, [...(groups.get(permission.module) ?? []), permission]);
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="role" value={role} />
      {[...groups.entries()].map(([module, entries]) => (
        <fieldset key={module} className="rounded-lg border border-slate-200 p-3">
          <legend className="px-1 text-xs font-bold capitalize text-slate-700">{module}</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {entries.map((permission) => (
              <label key={permission.id} className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" name="permission_ids" value={permission.id} defaultChecked={selected.includes(permission.id)} />
                <span className="capitalize">{permission.action}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{state.success}</p>}
      <button disabled={pending} className="h-10 rounded-lg bg-[#173454] px-5 text-xs font-bold text-white disabled:opacity-50">{pending ? "Menyimpan..." : "Simpan Hak Akses"}</button>
    </form>
  );
}

export function ApprovalRequestForm({ module, id }: { module: string; id: string }) {
  const [state, action, pending] = useActionState(submitRecordForApproval, {} satisfies ErpActionState);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="module" value={module} /><input type="hidden" name="id" value={id} />
      <label className="min-w-48 flex-1 text-[10px] font-semibold text-slate-500">Catatan approval<input name="notes" className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs" placeholder="Opsional" /></label>
      <button disabled={pending} className="h-9 rounded-lg bg-amber-600 px-4 text-xs font-bold text-white disabled:opacity-50">{pending ? "Mengirim..." : "Ajukan Persetujuan"}</button>
      {(state.error || state.success) && <span role={state.error ? "alert" : "status"} className={`text-xs ${state.error ? "text-red-700" : "text-emerald-700"}`}>{state.error ?? state.success}</span>}
    </form>
  );
}
