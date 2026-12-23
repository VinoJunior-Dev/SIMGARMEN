"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import type { ErpActionState } from "@/lib/erp/actions";

const shipmentItemSchema = z.object({
  shipment_id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity: z.coerce.number().int().positive(),
  package_count: z.coerce.number().int().positive(),
  gross_weight: z.coerce.number().finite().nonnegative(),
  notes: z.string().trim().max(500).optional(),
});

export async function addShipmentItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase, profile } = await requireModuleAccess("shipping", "update");
    const input = shipmentItemSchema.safeParse(Object.fromEntries(formData));
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const { data: shipment, error: shipmentError } = await supabase
      .from("shipments")
      .select("id,status")
      .eq("id", input.data.shipment_id)
      .single();
    if (shipmentError) throw new Error(shipmentError.message);
    if (shipment.status !== "draft") throw new Error("Packing list hanya dapat diubah saat pengiriman berstatus draft");

    const { error } = await supabase.from("shipment_items").insert({
      company_id: profile.company_id,
      shipment_id: shipment.id,
      product_id: input.data.product_id,
      quantity: input.data.quantity,
      package_count: input.data.package_count,
      gross_weight: input.data.gross_weight,
      notes: input.data.notes || null,
    });
    if (error) throw new Error(error.message);
    revalidatePath(`/shipping/${shipment.id}`);
    return { success: "Item packing list berhasil ditambahkan." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}

export async function removeShipmentItem(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("shipping", "update");
    const input = z.object({
      shipment_id: z.string().uuid(),
      item_id: z.string().uuid(),
    }).safeParse(Object.fromEntries(formData));
    if (!input.success) throw new Error(input.error.issues.map((issue) => issue.message).join(". "));
    const { data: shipment, error: shipmentError } = await supabase
      .from("shipments")
      .select("status")
      .eq("id", input.data.shipment_id)
      .single();
    if (shipmentError) throw new Error(shipmentError.message);
    if (shipment.status !== "draft") throw new Error("Packing list terkunci setelah pengiriman disiapkan");
    const { error } = await supabase.from("shipment_items")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", input.data.item_id)
      .eq("shipment_id", input.data.shipment_id);
    if (error) throw new Error(error.message);
    revalidatePath(`/shipping/${input.data.shipment_id}`);
    return { success: "Item packing list dihapus." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
