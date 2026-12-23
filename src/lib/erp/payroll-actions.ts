"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import type { ErpActionState } from "@/lib/erp/actions";

const paymentSchema = z.object({
  payroll_record_id: z.string().uuid(),
  payment_method: z.enum(["bank_transfer", "cash", "other"]),
  reference: z.string().trim().max(200).optional(),
  paid_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pembayaran tidak valid"),
});

export async function recordPayrollPayment(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("payroll", "update");
    const input = paymentSchema.safeParse(Object.fromEntries(formData));
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const paidAt = new Date(`${input.data.paid_at}T12:00:00.000Z`);
    if (!Number.isFinite(paidAt.getTime()) || paidAt.toISOString().slice(0, 10) !== input.data.paid_at) {
      throw new Error("Tanggal pembayaran tidak valid");
    }
    const { error } = await supabase.rpc("record_payroll_payment", {
      target_payroll_record: input.data.payroll_record_id,
      target_payment_method: input.data.payment_method,
      target_reference: input.data.reference || null,
      target_paid_at: paidAt.toISOString(),
    });
    if (error) throw new Error(error.message);
    revalidatePath("/payroll");
    revalidatePath(`/payroll/${input.data.payroll_record_id}`);
    return { success: "Pembayaran dicatat dan status payroll diperbarui." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
