import { AppShell } from "@/components/app-shell";
import { Dashboard } from "@/components/dashboard";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type ProductionPoint = { name: string; processed: number; completed: number };
type StockItem = { name: string; uom: string; quantity: number; minimum: number };

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const errors: string[] = [];
  const [orders, production, completed, employees, stages, stock] = await Promise.all([
    supabase.from("sales_orders").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("work_orders").select("id", { count: "exact", head: true }).eq("status", "in_production").is("deleted_at", null),
    supabase.from("sales_orders").select("id", { count: "exact", head: true }).eq("status", "completed").is("deleted_at", null),
    supabase.from("employees").select("id", { count: "exact", head: true }).eq("employment_status", "active").is("deleted_at", null),
    supabase.from("production_stages").select("created_at,processed_quantity,completed_quantity").is("deleted_at", null).order("created_at", { ascending: false }).limit(500),
    supabase.from("inventory_stock_balances").select("name,uom,quantity_on_hand,minimum_stock").order("quantity_on_hand").limit(4),
  ]);
  for (const [label, result] of [
    ["pesanan", orders], ["work order", production], ["pesanan selesai", completed],
    ["karyawan", employees], ["produksi", stages], ["stok bahan", stock],
  ] as const) {
    if (result.error) errors.push(`${label}: ${result.error.message}`);
  }

  const productionByDay = new Map<string, ProductionPoint>();
  for (const stage of stages.data ?? []) {
    const date = new Date(stage.created_at);
    const dateKey = String(stage.created_at).slice(0, 10);
    const point = productionByDay.get(dateKey) ?? {
      name: date.toLocaleDateString("id-ID", { weekday: "short" }),
      processed: 0,
      completed: 0,
    };
    point.processed += stage.processed_quantity ?? 0;
    point.completed += stage.completed_quantity ?? 0;
    productionByDay.set(dateKey, point);
  }
  const productionData = [...productionByDay.values()].reverse().slice(-7);
  const stockItems: StockItem[] = (stock.data ?? []).map((item) => ({
    name: item.name,
    uom: item.uom,
    quantity: Number(item.quantity_on_hand),
    minimum: Number(item.minimum_stock),
  }));
  const counts = {
    orders: orders.count ?? 0,
    inProduction: production.count ?? 0,
    completed: completed.count ?? 0,
    employees: employees.count ?? 0,
  };
  return (
    <AppShell>
      <Dashboard
        counts={counts}
        productionData={productionData}
        stockItems={stockItems}
        errors={errors}
        configured={Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)}
        todayLabel={new Intl.DateTimeFormat("id-ID", { dateStyle: "full" }).format(new Date())}
      />
    </AppShell>
  );
}
