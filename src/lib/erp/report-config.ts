export type ReportDefinition = {
  title: string;
  description: string;
  permission: string;
  table: string;
  dateColumn?: string;
  orderColumn?: string;
  ascending?: boolean;
  timestampColumn?: boolean;
  hasDeletedAt?: boolean;
  columns: Array<{ name: string; label: string }>;
};

export const reportDefinitions: Record<string, ReportDefinition> = {
  sales: {
    title: "Laporan Pesanan",
    description: "Daftar pesanan pelanggan dan nilai transaksi.",
    permission: "orders",
    table: "sales_orders",
    dateColumn: "order_date",
    columns: [
      { name: "order_number", label: "Nomor Pesanan" },
      { name: "status", label: "Status" },
      { name: "order_date", label: "Tanggal Pesanan" },
      { name: "deadline", label: "Deadline" },
      { name: "total_amount", label: "Total" },
    ],
  },
  procurement: {
    title: "Laporan Pengadaan",
    description: "Daftar purchase order, status, dan nilai pembelian.",
    permission: "procurement",
    table: "purchase_orders",
    dateColumn: "order_date",
    columns: [
      { name: "po_number", label: "Nomor PO" },
      { name: "status", label: "Status" },
      { name: "order_date", label: "Tanggal PO" },
      { name: "expected_date", label: "Estimasi Datang" },
      { name: "total_amount", label: "Total" },
    ],
  },
  inventory: {
    title: "Laporan Saldo Stok",
    description: "Saldo stok dihitung dari ledger inventori.",
    permission: "movements",
    table: "inventory_stock_balances",
    hasDeletedAt: false,
    columns: [
      { name: "code", label: "Kode Bahan" },
      { name: "name", label: "Nama Bahan" },
      { name: "uom", label: "Satuan" },
      { name: "quantity_on_hand", label: "Saldo" },
      { name: "minimum_stock", label: "Stok Minimum" },
    ],
  },
  payroll: {
    title: "Laporan Payroll",
    description: "Ringkasan penggajian berdasarkan tanggal pencatatan.",
    permission: "payroll",
    table: "payroll_records",
    dateColumn: "created_at",
    timestampColumn: true,
    columns: [
      { name: "employee_id", label: "ID Karyawan" },
      { name: "payroll_period_id", label: "ID Periode" },
      { name: "status", label: "Status" },
      { name: "net_salary", label: "Gaji Bersih" },
      { name: "created_at", label: "Dibuat Pada" },
    ],
  },
  trial_balance: {
    title: "Neraca Saldo",
    description: "Saldo debit dan kredit per akun berdasarkan seluruh jurnal aktif.",
    permission: "journals",
    table: "trial_balance",
    orderColumn: "account_code",
    ascending: true,
    hasDeletedAt: false,
    columns: [
      { name: "account_code", label: "Kode Akun" },
      { name: "account_name", label: "Nama Akun" },
      { name: "account_type", label: "Jenis Akun" },
      { name: "debit_total", label: "Total Debit" },
      { name: "credit_total", label: "Total Kredit" },
      { name: "debit_balance", label: "Saldo Debit" },
      { name: "credit_balance", label: "Saldo Kredit" },
    ],
  },
};

export function isValidReportDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

