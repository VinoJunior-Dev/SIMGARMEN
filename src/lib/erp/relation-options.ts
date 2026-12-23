import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function getRelationOptions(
  supabase: Supabase,
  table: string,
  labelField: string,
) {
  const options: Array<{ id: string; label: string }> = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .is("deleted_at", null)
      .order(labelField)
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Gagal memuat pilihan ${table}: ${error.message}`);

    const page = data ?? [];
    options.push(...page.map((row) => {
      const record = row as Record<string, unknown>;
      return {
        id: String(record.id),
        label: String(record[labelField] ?? record.id),
      };
    }));
    if (page.length < pageSize) return options;
  }
}
