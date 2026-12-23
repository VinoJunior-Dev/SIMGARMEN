"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ErpActionState } from "@/lib/erp/actions";

const userRoles = [
  "super_admin", "director", "factory_manager", "production_manager", "production_supervisor",
  "warehouse_staff", "purchasing_staff", "qc_staff", "hr_staff", "finance_staff", "shipping_staff", "operator",
] as const;

export async function inviteCompanyUser(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  let createdUserId: string | null = null;
  try {
    const { profile } = await requireModuleAccess("users", "create");
    if (profile.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengundang pengguna");
    const input = z.object({
      email: z.string().trim().email("Format email tidak valid"),
      full_name: z.string().trim().min(2, "Nama minimal 2 karakter"),
      role: z.enum(userRoles),
      branch_id: z.string().uuid().optional().or(z.literal("")),
    }).safeParse({
      email: formData.get("email"),
      full_name: formData.get("full_name"),
      role: formData.get("role"),
      branch_id: formData.get("branch_id") || "",
    });
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));

    const admin = createAdminClient();
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(input.data.email, {
      data: { full_name: input.data.full_name },
      redirectTo: process.env.NEXT_PUBLIC_SITE_URL,
    });
    if (inviteError) throw new Error(`Undangan tidak terkirim: ${inviteError.message}`);
    if (!invited.user) throw new Error("Supabase tidak mengembalikan akun yang diundang");
    createdUserId = invited.user.id;

    if (input.data.branch_id) {
      const { data: branch, error: branchError } = await admin
        .from("branches")
        .select("id")
        .eq("id", input.data.branch_id)
        .eq("company_id", profile.company_id)
        .single();
      if (branchError || !branch) throw new Error("Cabang tidak ditemukan pada perusahaan Anda");
    }

    const { error: profileError } = await admin.from("user_profiles").insert({
      id: invited.user.id,
      company_id: profile.company_id,
      branch_id: input.data.branch_id || null,
      full_name: input.data.full_name,
      role: input.data.role,
    });
    if (profileError) throw new Error(`Akun diundang tetapi profil gagal dibuat: ${profileError.message}`);

    revalidatePath("/users");
    return { success: `Undangan dikirim ke ${input.data.email}.` };
  } catch (error) {
    if (createdUserId) {
      const cleanup = createAdminClient();
      const { error: cleanupError } = await cleanup.auth.admin.deleteUser(createdUserId);
      if (cleanupError) {
        return { error: `${error instanceof Error ? error.message : "Gagal membuat profil"}; pembersihan akun juga gagal: ${cleanupError.message}` };
      }
    }
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function setCompanyUserActive(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { user, profile } = await requireModuleAccess("users", "update");
    if (profile.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengubah status pengguna");
    const userId = z.string().uuid().parse(formData.get("user_id"));
    if (userId === user.id) throw new Error("Akun yang sedang digunakan tidak dapat dinonaktifkan");
    const active = z.enum(["true", "false"]).parse(formData.get("is_active")) === "true";
    const admin = createAdminClient();
    const { error } = await admin
      .from("user_profiles")
      .update({ is_active: active })
      .eq("id", userId)
      .eq("company_id", profile.company_id)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    revalidatePath("/users");
    return { success: `Akun berhasil ${active ? "diaktifkan" : "dinonaktifkan"}.` };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function saveRolePermissions(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase, profile } = await requireModuleAccess("users", "update");
    if (profile.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengatur permission");
    const input = z.object({
      role: z.enum(userRoles).refine((role) => role !== "super_admin", "Role Super Admin tidak dapat diubah"),
      permission_ids: z.array(z.string().uuid()),
    }).safeParse({
      role: formData.get("role"),
      permission_ids: formData.getAll("permission_ids"),
    });
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));

    const { error } = await supabase.rpc("replace_role_permissions", {
      target_role: input.data.role,
      permission_ids: input.data.permission_ids,
    });
    if (error) throw new Error(error.message);
    revalidatePath("/users/roles");
    return { success: `Permission untuk role ${input.data.role} berhasil disimpan.` };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
