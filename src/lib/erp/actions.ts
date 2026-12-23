"use server";

import { revalidatePath } from "next/cache";
import { erpModules } from "@/lib/erp/module-registry";
import { requireModuleAccess } from "@/lib/erp/access";
import { z } from "zod";

export type ErpActionState = { error?: string; success?: string };

function getValidatedRecord(moduleName: string, formData: FormData) {
  const config = erpModules[moduleName];
  if (!config) throw new Error("Modul tidak valid");
  const shape: Record<string, z.ZodType> = {};
  for (const field of config.fields) {
    let valueSchema: z.ZodType = field.type === "boolean"
      ? z.union([z.literal("true"), z.literal("false")]).transform((value) => value === "true")
      : field.type === "number"
      ? (() => {
        const numberSchema = field.integer
          ? z.coerce.number().finite().nonnegative().int(`${field.label} harus berupa bilangan bulat`)
          : z.coerce.number().finite().nonnegative();
        return field.required
          ? numberSchema
          : z.preprocess(
            (value) => value === "" || value === undefined ? undefined : value,
            numberSchema.optional(),
          );
      })()
      : field.required
        ? z.string().trim().min(1, `${field.label} wajib diisi`)
        : z.union([z.string().trim(), z.undefined()]);
    if (field.name === "email") {
      valueSchema = field.required
        ? z.string().trim().email("Format email tidak valid")
        : z.union([z.string().trim().email("Format email tidak valid"), z.literal(""), z.undefined()]);
    }
    shape[field.name] = valueSchema;
  }
  const schema = z.object(shape).strict();
  const input: Record<string, unknown> = {};
  for (const field of config.fields) {
    const value = formData.get(field.name);
    input[field.name] = value === null || String(value).trim() === ""
      ? field.defaultValue
      : String(value);
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join(". "));
  }
  return parsed.data as Record<string, unknown>;
}

async function reportActionError(operation: () => Promise<void>): Promise<ErpActionState> {
  try {
    await operation();
    return { success: "Perubahan berhasil disimpan." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function createErpRecord(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  return reportActionError(async () => {
    const moduleName = String(formData.get("module") ?? "");
    const { supabase, user, profile, moduleConfig } = await requireModuleAccess(moduleName, "create");
    if (moduleConfig.readOnly || moduleConfig.noCreate) throw new Error("Pembuatan data untuk modul ini dilakukan melalui alur khusus");
    const record = getValidatedRecord(moduleName, formData);
    if (moduleConfig.companyScoped !== false) record.company_id = profile.company_id;
    if (moduleName === "notifications") record.user_id = user.id;
    if (moduleName === "movements") record.created_by = user.id;
    if (moduleName === "quality") record.inspector_id = user.id;
    if (moduleName === "approvals") record.requested_by = user.id;
    if (moduleName === "maintenance_history") record.created_by = user.id;
    if (moduleName === "contracts") record.created_by = user.id;
    const { error } = await supabase.from(moduleConfig.table).insert(record).select("id").single();
    if (error) throw new Error(error.message);
    revalidatePath(`/${moduleName}`);
  });
}

export async function softDeleteErpRecord(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  return reportActionError(async () => {
    const moduleName = String(formData.get("module") ?? "");
    const id = String(formData.get("id") ?? "");
    if (!id) throw new Error("ID data tidak valid");
    const { supabase, moduleConfig } = await requireModuleAccess(moduleName, "delete");
    if (moduleConfig.immutable || moduleConfig.readOnly || moduleConfig.hasDeletedAt === false) {
      throw new Error("Data pada modul ini tidak mendukung soft delete");
    }
    const { error } = await supabase
      .from(moduleConfig.table)
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    revalidatePath(`/${moduleName}`);
  });
}

export async function submitRecordForApproval(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  return reportActionError(async () => {
    const moduleName = String(formData.get("module") ?? "");
    const id = z.string().uuid().parse(formData.get("id"));
    const mapping: Record<string, { permission: string; entityType: string }> = {
      orders: { permission: "orders", entityType: "sales_order" },
      procurement: { permission: "procurement", entityType: "purchase_order" },
      payroll: { permission: "payroll", entityType: "payroll_record" },
    };
    const target = mapping[moduleName];
    if (!target) throw new Error("Jenis dokumen tidak mendukung approval");
    const { supabase } = await requireModuleAccess(target.permission, "update");
    const { error } = await supabase.rpc("submit_for_approval", {
      entity_type: target.entityType,
      entity_id: id,
      notes: String(formData.get("notes") ?? "").trim() || null,
    });
    if (error) throw new Error(error.message);
    revalidatePath(`/${moduleName}`);
    revalidatePath(`/${moduleName}/${id}`);
    revalidatePath("/approvals");
  });
}

export async function updateErpRecord(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  return reportActionError(async () => {
    const moduleName = String(formData.get("module") ?? "");
    const id = String(formData.get("id") ?? "");
    if (!id) throw new Error("ID data tidak valid");
    const { supabase, moduleConfig } = await requireModuleAccess(moduleName, "update");
    if (moduleConfig.immutable || moduleConfig.readOnly) throw new Error("Data pada modul ini tidak dapat diubah");
    if (moduleConfig.hasDeletedAt === false && formData.has("deleted_at")) {
      throw new Error("Data tidak valid");
    }
    const updates = getValidatedRecord(moduleName, formData);
    if (moduleName === "approvals") {
      const decision = String(updates.status);
      if (!["approved", "rejected"].includes(decision)) {
        throw new Error("Pilih keputusan approved atau rejected untuk menyelesaikan approval");
      }
      const { data: approval, error: approvalError } = await supabase
        .from("approvals")
        .select("entity_type,entity_id")
        .eq("id", id)
        .single();
      if (approvalError) throw new Error(approvalError.message);
      const { error } = await supabase.rpc("resolve_approval", {
        target_approval: id,
        decision,
        resolution_notes: String(updates.notes ?? "") || null,
      });
      if (error) throw new Error(error.message);
      const routeByEntity: Record<string, string> = {
        sales_order: "orders", purchase_order: "procurement", payroll_record: "payroll",
      };
      const linkedRoute = routeByEntity[approval.entity_type];
      if (linkedRoute) revalidatePath(`/${linkedRoute}/${approval.entity_id}`);
      revalidatePath("/approvals");
      revalidatePath(`/${moduleName}/${id}`);
      return;
    }
    const { error } = await supabase.from(moduleConfig.table).update(updates).eq("id", id).select("id").single();
    if (error) throw new Error(error.message);
    revalidatePath(`/${moduleName}`);
    revalidatePath(`/${moduleName}/${id}`);
    if (moduleName === "shipping") {
      revalidatePath("/orders");
      revalidatePath("/");
    }
  });
}
