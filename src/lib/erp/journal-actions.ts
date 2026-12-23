"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModuleAccess } from "@/lib/erp/access";
import type { ErpActionState } from "@/lib/erp/actions";

const journalLineSchema = z.object({
  account_id: z.string().uuid("Pilih akun yang valid"),
  debit: z.preprocess((value) => value === "" ? "0" : value, z.string().regex(/^\d{1,14}(?:\.\d{1,4})?$/, "Nilai debit maksimal 14 digit dan 4 desimal")),
  credit: z.preprocess((value) => value === "" ? "0" : value, z.string().regex(/^\d{1,14}(?:\.\d{1,4})?$/, "Nilai kredit maksimal 14 digit dan 4 desimal")),
});

function scaledAmount(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return `${whole}${fraction.padEnd(4, "0")}`.replace(/^0+(?=\d)/, "");
}

function sumScaledAmounts(amounts: string[]) {
  const reversedAmounts = amounts.map((amount) => amount.split("").reverse());
  const width = Math.max(1, ...reversedAmounts.map((amount) => amount.length));
  let carry = 0;
  let total = "";
  for (let index = 0; index < width; index += 1) {
    let digit = carry;
    for (const amount of reversedAmounts) digit += Number(amount[index] ?? "0");
    total = String(digit % 10) + total;
    carry = Math.floor(digit / 10);
  }
  while (carry > 0) {
    total = String(carry % 10) + total;
    carry = Math.floor(carry / 10);
  }
  return total.replace(/^0+(?=\d)/, "");
}

export async function createBalancedJournalEntry(_previousState: ErpActionState, formData: FormData): Promise<ErpActionState> {
  try {
    const { supabase } = await requireModuleAccess("journals", "create");
    const header = z.object({
      entry_number: z.string().trim().min(2, "Nomor jurnal minimal 2 karakter").max(80),
      entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal jurnal tidak valid"),
      description: z.string().trim().max(500).optional(),
      lines: z.string().min(1, "Tambahkan baris jurnal"),
    }).safeParse(Object.fromEntries(formData));
    if (!header.success) throw new Error(header.error.issues.map((issue) => issue.message).join(". "));

    let parsedLines: unknown;
    try {
      parsedLines = JSON.parse(header.data.lines);
    } catch {
      throw new Error("Format baris jurnal tidak valid");
    }
    const linesResult = z.array(journalLineSchema).min(2).max(30).safeParse(parsedLines);
    if (!linesResult.success) throw new Error("Jurnal harus memiliki 2 sampai 30 baris akun yang valid");
    const lines = linesResult.data;
    if (lines.some((line) => (scaledAmount(line.debit) === "0") === (scaledAmount(line.credit) === "0"))) {
      throw new Error("Setiap baris harus berisi nilai debit atau kredit, tetapi tidak keduanya");
    }
    const debitTotal = sumScaledAmounts(lines.map((line) => scaledAmount(line.debit)));
    const creditTotal = sumScaledAmounts(lines.map((line) => scaledAmount(line.credit)));
    if (debitTotal !== creditTotal) {
      throw new Error("Total debit harus sama dengan total kredit");
    }

    const { error } = await supabase.rpc("create_balanced_journal_entry", {
      target_entry_number: header.data.entry_number,
      target_entry_date: header.data.entry_date,
      target_description: header.data.description || null,
      target_lines: lines,
    });
    if (error) throw new Error(error.message);
    revalidatePath("/journals");
    revalidatePath("/reports");
    return { success: "Jurnal seimbang berhasil dicatat." };
  } catch (error) {
    if (error instanceof Error) return { error: error.message };
    throw error;
  }
}
