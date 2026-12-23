import { AppShell } from "@/components/app-shell";
import { RolePermissionsForm } from "@/components/user-management-forms";
import { requireModuleAccess } from "@/lib/erp/access";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const roles = [
  "director", "factory_manager", "production_manager", "production_supervisor",
  "warehouse_staff", "purchasing_staff", "qc_staff", "hr_staff", "finance_staff",
  "shipping_staff", "operator",
];

export default async function RolePermissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role = "operator" } = await searchParams;
  if (!roles.includes(role)) notFound();

  const access = await requireModuleAccess("users", "read").catch((error: unknown) => {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    throw error;
  });
  if (access.profile.role !== "super_admin") notFound();

  const [{ data: permissions, error: permissionsError }, { data: grants, error: grantsError }] = await Promise.all([
    access.supabase.from("permissions").select("id,module,action").order("module").order("action"),
    access.supabase.from("role_permissions").select("permission_id").eq("role", role),
  ]);
  if (permissionsError) throw new Error(`Gagal memuat permission: ${permissionsError.message}`);
  if (grantsError) throw new Error(`Gagal memuat hak akses: ${grantsError.message}`);
  const selected = (grants ?? []).map((grant) => grant.permission_id);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1100px] space-y-4">
        <div><h2 className="text-xl font-bold text-slate-900">Pengaturan Hak Akses</h2><p className="mt-1 text-xs text-slate-500">Pilih permission per modul untuk role {role}. Perubahan berlaku untuk pengguna dengan role tersebut.</p></div>
        <form action="/users/roles" method="get" className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <label className="flex-1 text-[11px] font-semibold text-slate-600">Role
            <select name="role" defaultValue={role} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs">
              {roles.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <button className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700">Tampilkan</button>
        </form>
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          {permissions?.length ? <RolePermissionsForm role={role} permissions={permissions} selected={selected} /> : <p className="text-xs text-amber-700">Katalog permission kosong. Jalankan seed migration terlebih dahulu.</p>}
        </section>
      </div>
    </AppShell>
  );
}
