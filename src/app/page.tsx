import { AppShell } from "@/components/app-shell";
import { Dashboard } from "@/components/dashboard";
import { canAccessModule, getAuthenticatedAccess } from "@/lib/erp/access";
import { redirect } from "next/navigation";

type ProductionPoint = { name: string; processed: number; completed: number };
type StockItem = { name: string; uom: string; quantity: number; minimum: number };

export default async function Home() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const today = new Date();
  const todayLabel = new Intl.DateTimeFormat("id-ID", { dateStyle: "full" }).format(today);
  const emptyCounts = { orders: null, inProduction: null, completed: null, employees: null };
  if (!configured) {
    return (
      <AppShell>
        <Dashboard
          counts={emptyCounts}
          productionData={[]}
          stockItems={[]}
          canReadProduction={false}
          canReadInventory={false}
          productionFailed={false}
          inventoryFailed={false}
          errors={[]}
          configured={false}
          todayLabel={todayLabel}
        />
      </AppShell>
    );
  }

  let access: Awaited<ReturnType<typeof getAuthenticatedAccess>>;
  try {
    access = await getAuthenticatedAccess();
  } catch (error) {
    if (error instanceof Error && error.message.includes("Sesi pengguna")) redirect("/login");
    return (
      <AppShell>
        <Dashboard
          counts={emptyCounts}
          productionData={[]}
          stockItems={[]}
          canReadProduction={false}
          canReadInventory={false}
          productionFailed={false}
          inventoryFailed={false}
          errors={[error instanceof Error ? error.message : "Data dashboard tidak dapat dimuat"]}
          configured
          todayLabel={todayLabel}
        />
      </AppShell>
    );
  }

  const errors: string[] = [];
  const canReadOrders = canAccessModule(access, "orders", "read");
  const canReadProduction = canAccessModule(access, "production", "read");
  const canReadEmployees = canAccessModule(access, "hr", "read");
  const canReadInventory = canAccessModule(access, "inventory", "read")
    && canAccessModule(access, "movements", "read");
  const todayKey = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    .toISOString()
    .slice(0, 10);
  const startDate = new Date(`${todayKey}T00:00:00.000Z`);
  startDate.setUTCDate(startDate.getUTCDate() - 6);
  const startKey = startDate.toISOString().slice(0, 10);
  const [orders, production, completed, employees, stages, stock] = await Promise.all([
    canReadOrders
      ? access.supabase.from("sales_orders").select("id", { count: "exact", head: true }).is("deleted_at", null)
      : Promise.resolve(null),
    canReadProduction
      ? access.supabase.from("work_orders").select("id", { count: "exact", head: true }).eq("status", "in_production").is("deleted_at", null)
      : Promise.resolve(null),
    canReadOrders
      ? access.supabase.from("sales_orders").select("id", { count: "exact", head: true }).eq("status", "completed").is("deleted_at", null)
      : Promise.resolve(null),
    canReadEmployees
      ? access.supabase.from("employees").select("id", { count: "exact", head: true }).eq("employment_status", "active").is("deleted_at", null)
      : Promise.resolve(null),
    canReadProduction
      ? access.supabase.from("production_daily_totals").select("activity_date,processed,completed").gte("activity_date", startKey).lte("activity_date", todayKey).order("activity_date")
      : Promise.resolve(null),
    canReadInventory
      ? access.supabase.from("inventory_stock_balances").select("name,uom,quantity_on_hand,minimum_stock").order("quantity_on_hand").limit(4)
      : Promise.resolve(null),
  ]);
  for (const [label, result] of [
    ["pesanan", orders], ["work order", production], ["pesanan selesai", completed],
    ["karyawan", employees], ["produksi", stages], ["stok bahan", stock],
  ] as const) {
    if (result?.error) errors.push(`${label}: ${result.error.message}`);
  }

  const productionByDay = new Map<string, { processed: number; completed: number }>();
  for (const stage of stages?.data ?? []) {
    productionByDay.set(String(stage.activity_date), {
      processed: Number(stage.processed ?? 0),
      completed: Number(stage.completed ?? 0),
    });
  }
  const productionData: ProductionPoint[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    const dateKey = date.toISOString().slice(0, 10);
    const point = productionByDay.get(dateKey);
    return {
      name: date.toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" }),
      processed: point?.processed ?? 0,
      completed: point?.completed ?? 0,
    };
  });
  const stockItems: StockItem[] = (stock?.data ?? []).map((item) => ({
    name: item.name,
    uom: item.uom,
    quantity: Number(item.quantity_on_hand),
    minimum: Number(item.minimum_stock),
  }));
  const counts = {
    orders: orders?.error ? null : orders?.count ?? null,
    inProduction: production?.error ? null : production?.count ?? null,
    completed: completed?.error ? null : completed?.count ?? null,
    employees: employees?.error ? null : employees?.count ?? null,
  };
  return (
    <AppShell>
      <Dashboard
        counts={counts}
        productionData={productionData}
        stockItems={stockItems}
        canReadProduction={canReadProduction}
        canReadInventory={canReadInventory}
        productionFailed={Boolean(stages?.error)}
        inventoryFailed={Boolean(stock?.error)}
        errors={errors}
        configured
        todayLabel={todayLabel}
      />
    </AppShell>
  );
}
