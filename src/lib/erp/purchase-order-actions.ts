"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import type { ErpActionState } from "@/lib/erp/actions";

const lineSchema = z.object({
  purchase_order_id: z.string().uuid(),
  material_id: z.string().uuid(),
  quantity: z.coerce.number().finite().positive(),
  unit_price: z.coerce.number().finite().nonnegative(),
});

export async function addPurchaseOrderItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase, profile } = await requireModuleAccess("procurement", "update");
    const input = lineSchema.safeParse(Object.fromEntries(formData));
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const { data: purchaseOrder, error: orderError } = await supabase
      .from("purchase_orders")
      .select("id,status")
      .eq("id", input.data.purchase_order_id)
      .single();
    if (orderError) throw new Error(orderError.message);
    if (purchaseOrder.status !== "draft") throw new Error("Item hanya dapat diubah saat purchase order berstatus draft");

    const { error } = await supabase.from("purchase_order_items").insert({
      company_id: profile.company_id,
      purchase_order_id: purchaseOrder.id,
      material_id: input.data.material_id,
      quantity: input.data.quantity,
      unit_price: input.data.unit_price,
    });
    if (error) throw new Error(error.message);
    revalidatePath("/procurement");
    revalidatePath(`/procurement/${purchaseOrder.id}`);
    return { success: "Item purchase order berhasil ditambahkan." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function deletePurchaseOrderItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("procurement", "update");
    const itemId = z.string().uuid().parse(formData.get("item_id"));
    const orderId = z.string().uuid().parse(formData.get("purchase_order_id"));
    const { data: order, error: orderError } = await supabase
      .from("purchase_orders")
      .select("status")
      .eq("id", orderId)
      .single();
    if (orderError) throw new Error(orderError.message);
    if (order.status !== "draft") throw new Error("Item hanya dapat dihapus saat purchase order berstatus draft");
    const { error } = await supabase.from("purchase_order_items").update({ deleted_at: new Date().toISOString() }).eq("id", itemId).eq("purchase_order_id", orderId);
    if (error) throw new Error(error.message);
    revalidatePath("/procurement");
    revalidatePath(`/procurement/${orderId}`);
    return { success: "Item purchase order berhasil dihapus." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function receivePurchaseOrderItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("movements", "create");
    const input = z.object({
      purchase_order_id: z.string().uuid(),
      item_id: z.string().uuid(),
      quantity: z.coerce.number().finite().positive(),
    }).safeParse(Object.fromEntries(formData));
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const { error } = await supabase.rpc("receive_purchase_order", {
      target_purchase_order: input.data.purchase_order_id,
      receipt_items: [{ item_id: input.data.item_id, quantity: input.data.quantity }],
    });
    if (error) throw new Error(error.message);
    revalidatePath("/procurement");
    revalidatePath("/inventory");
    revalidatePath("/movements");
    revalidatePath(`/procurement/${input.data.purchase_order_id}`);
    return { success: "Penerimaan dicatat dan saldo bahan baku diperbarui." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
