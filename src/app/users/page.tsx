import { AppShell } from "@/components/app-shell";
import { InviteUserForm, UserActiveForm } from "@/components/user-management-forms";
import { requireModuleAccess } from "@/lib/erp/access";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const access = await requireModuleAccess("users", "read").catch((error: unknown) => {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    throw error;
  });
  const { data: users, error } = await access.supabase
    .from("user_profiles")
    .select("id,full_name,role,is_active,branch_id,created_at")
    .is("deleted_at", null)
    .order("full_name");
  if (error) throw new Error(`Gagal memuat pengguna: ${error.message}`);

  const { data: branches, error: branchesError } = await access.supabase
    .from("branches")
    .select("id,name")
    .is("deleted_at", null)
    .order("name");
  if (branchesError) throw new Error(`Gagal memuat cabang: ${branchesError.message}`);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-900">Pengguna & RBAC</h2><p className="mt-1 text-xs text-slate-500">Undang pengguna perusahaan dan kelola status akses akun.</p></div>{access.profile.role === "super_admin" && <Link href="/users/roles" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Atur Permission</Link>}</div>
        {access.profile.role === "super_admin" && <InviteUserForm branches={branches ?? []} />}
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="border-b border-slate-100 p-4"><h3 className="text-sm font-bold text-slate-800">Pengguna perusahaan</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Dibuat</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody>{(users ?? []).map((user) => <tr key={user.id} className="border-t border-slate-100 text-slate-600"><td className="px-4 py-3 font-medium text-slate-800">{user.full_name}</td><td className="px-4 py-3">{user.role}</td><td className="px-4 py-3">{new Date(user.created_at).toLocaleDateString("id-ID")}</td><td className="px-4 py-3">{access.profile.role === "super_admin" ? <UserActiveForm userId={user.id} active={user.is_active} /> : <span>{user.is_active ? "Aktif" : "Nonaktif"}</span>}</td></tr>)}</tbody>
            </table>
          </div>
          {users?.length === 0 && <div className="py-12 text-center text-xs text-slate-400">Belum ada profil pengguna.</div>}
        </section>
      </div>
    </AppShell>
  );
}
