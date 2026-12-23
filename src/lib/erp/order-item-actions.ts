"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import type { ErpActionState } from "@/lib/erp/actions";

export async function addSalesOrderItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("orders", "update");
    const input = z.object({
      order_id: z.string().uuid(),
      product_id: z.string().uuid(),
      quantity: z.coerce.number().int().positive(),
      unit_price: z.coerce.number().finite().nonnegative(),
      size: z.string().trim().optional(),
      color: z.string().trim().optional(),
    }).safeParse({
      order_id: formData.get("order_id"),
      product_id: formData.get("product_id"),
      quantity: formData.get("quantity"),
      unit_price: formData.get("unit_price"),
      size: formData.get("size") ?? "",
      color: formData.get("color") ?? "",
    });
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));

    const { data: order, error: orderError } = await supabase
      .from("sales_orders")
      .select("id,status")
      .eq("id", input.data.order_id)
      .single();
    if (orderError) throw new Error(orderError.message);
    if (order.status !== "draft") throw new Error("Item hanya dapat ditambahkan saat pesanan berstatus draft");

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id")
      .eq("id", input.data.product_id)
      .single();
    if (productError) throw new Error(productError.message);

    const { error } = await supabase.from("sales_order_items").insert({
      order_id: order.id,
      product_id: product.id,
      quantity: input.data.quantity,
      unit_price: input.data.unit_price,
      size: input.data.size || null,
      color: input.data.color || null,
    });
    if (error) throw new Error(error.message);

    revalidatePath("/orders");
    revalidatePath(`/orders/${order.id}`);
    return { success: "Item pesanan berhasil ditambahkan." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function deleteSalesOrderItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("orders", "delete");
    const id = z.string().uuid().parse(formData.get("id"));
    const orderId = z.string().uuid().parse(formData.get("order_id"));
    const { data: order, error: orderError } = await supabase
      .from("sales_orders")
      .select("status")
      .eq("id", orderId)
      .single();
    if (orderError) throw new Error(orderError.message);
    if (order.status !== "draft") throw new Error("Item hanya dapat dihapus saat pesanan berstatus draft");

    const { error } = await supabase.from("sales_order_items").delete().eq("id", id).eq("order_id", orderId);
    if (error) throw new Error(error.message);
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    return { success: "Item pesanan berhasil dihapus." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

