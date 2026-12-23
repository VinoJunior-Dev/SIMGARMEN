import { createClient } from "@/lib/supabase/server";
import { erpModules } from "@/lib/erp/module-registry";
import type { User } from "@supabase/supabase-js";

export type ModuleAction = "read" | "create" | "update" | "delete";
type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export type AuthenticatedAccess = {
  supabase: ServerSupabase;
  user: User;
  profile: { company_id: string; role: string; is_active: boolean };
  permissionCodes: ReadonlySet<string>;
};

export async function getAuthenticatedAccess(): Promise<AuthenticatedAccess> {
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

  const permissionCodes = new Set<string>();
  if (profile.role !== "super_admin") {
    const { data: grants, error: grantsError } = await supabase
      .from("role_permissions")
      .select("permissions!inner(code)")
      .eq("role", profile.role);
    if (grantsError) throw new Error(`Gagal memeriksa hak akses: ${grantsError.message}`);
    for (const grant of grants ?? []) {
      const permissions = grant.permissions as { code: string } | { code: string }[] | null;
      if (Array.isArray(permissions)) {
        for (const permission of permissions) permissionCodes.add(permission.code);
      } else if (permissions) {
        permissionCodes.add(permissions.code);
      }
    }
  }

  return { supabase, user, profile, permissionCodes };
}

export function canAccessModule(
  access: AuthenticatedAccess,
  moduleName: string,
  action: ModuleAction,
) {
  const moduleConfig = erpModules[moduleName];
  if (!moduleConfig) throw new Error("Modul tidak valid");
  if (access.profile.role === "super_admin") return true;
  return access.permissionCodes.has(`${moduleConfig.permissionModule ?? moduleName}:${action}`);
}

export async function requireModuleAccess(moduleName: string, action: ModuleAction) {
  const moduleConfig = erpModules[moduleName];
  if (!moduleConfig) throw new Error("Modul tidak valid");

  const access = await getAuthenticatedAccess();
  if (!canAccessModule(access, moduleName, action)) {
    throw new Error("Role Anda tidak memiliki izin untuk tindakan ini");
  }
  return { ...access, moduleConfig };
}
