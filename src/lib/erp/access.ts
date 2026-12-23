import { createClient } from "@/lib/supabase/server";
import { erpModules } from "@/lib/erp/module-registry";
import type { User } from "@supabase/supabase-js";

export type ModuleAction = "read" | "create" | "update" | "delete";

export async function requireModuleAccess(moduleName: string, action: ModuleAction) {
  const moduleConfig = erpModules[moduleName];
  if (!moduleConfig) throw new Error("Modul tidak valid");

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Sesi pengguna tidak ditemukan atau sudah berakhir");

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("company_id,role,is_active")
    .eq("id", user.id)
    .single();
  if (profileError || !profile?.company_id || !profile.is_active) {
    throw new Error("Profil perusahaan aktif tidak ditemukan");
  }

  const permissionCode = `${moduleConfig.permissionModule ?? moduleName}:${action}`;
  if (profile.role !== "super_admin") {
    const { data: grants, error: grantsError } = await supabase
      .from("role_permissions")
      .select("permissions!inner(code)")
      .eq("role", profile.role);
    if (grantsError) throw new Error(`Gagal memeriksa hak akses: ${grantsError.message}`);
    const permitted = (grants ?? []).some((grant) => {
      const permissions = grant.permissions as { code: string } | { code: string }[] | null;
      return Array.isArray(permissions)
        ? permissions.some((permission) => permission.code === permissionCode)
        : permissions?.code === permissionCode;
    });
    if (!permitted) throw new Error("Role Anda tidak memiliki izin untuk tindakan ini");
  }

  return { supabase, user: user as User, profile, moduleConfig };
}
