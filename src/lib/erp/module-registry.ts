export type ModuleField = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "datetime-local" | "select" | "boolean";
  required?: boolean;
  integer?: boolean;
  defaultValue?: string;
  relation?: { table: string; labelField: string };
  options?: string[];
};

export type ErpModule = {
  title: string;
  description: string;
  table: string;
  fields: ModuleField[];
  displayFields?: ModuleField[];
  searchFields: string[];
  hasDeletedAt?: boolean;
  companyScoped?: boolean;
  immutable?: boolean;
  readOnly?: boolean;
  noCreate?: boolean;
  permissionModule?: string;
};

const relation = (table: string, labelField: string) => ({ table, labelField });
const status = (options: string[], defaultValue = "draft") => ({
  name: "status", label: "Status", type: "select" as const, defaultValue, options,
});

export const erpModules: Record<string, ErpModule> = {
  master: {
    title: "Departemen", description: "Kelola struktur departemen perusahaan", table: "departments",
    fields: [{ name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Departemen", required: true }],
    searchFields: ["code", "name"],
  },
  production_stages: {
    title: "Tahapan Produksi", description: "Catat progres, hasil, defect, waktu, dan penanggung jawab tiap tahap", table: "production_stages",
    permissionModule: "production",
    fields: [
      { name: "work_order_id", label: "Work Order", type: "select", required: true, relation: relation("work_orders", "work_order_number") },
      { name: "stage_name", label: "Tahapan", type: "select", required: true, options: ["Fabric Inspection", "Spreading", "Cutting", "Numbering & Bundling", "Sewing", "Finishing", "Quality Control", "Ironing & Packing", "Finished Goods"] },
      { name: "processed_quantity", label: "Jumlah Diproses", type: "number", integer: true },
      { name: "completed_quantity", label: "Jumlah Selesai", type: "number", integer: true },
      { name: "defect_quantity", label: "Jumlah Cacat", type: "number", integer: true },
      { name: "responsible_id", label: "Penanggung Jawab", type: "select", relation: relation("user_profiles", "full_name") },
      status(["pending", "in_progress", "completed", "blocked"], "pending"),
      { name: "notes", label: "Catatan" },
    ],
    searchFields: ["stage_name", "status", "notes"],
  },
  divisions: {
    title: "Divisi", description: "Kelola pembagian divisi dalam departemen", table: "divisions",
    fields: [
      { name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Divisi", required: true },
      { name: "department_id", label: "Departemen", type: "select", relation: relation("departments", "name") },
    ],
    searchFields: ["code", "name"],
  },
  warehouses: {
    title: "Gudang", description: "Kelola gudang dan lokasi penyimpanan", table: "warehouses",
    fields: [
      { name: "code", label: "Kode Gudang", required: true }, { name: "name", label: "Nama Gudang", required: true },
      { name: "branch_id", label: "Cabang", type: "select", relation: relation("branches", "name") }, { name: "address", label: "Alamat" },
    ],
    searchFields: ["code", "name", "address"],
  },
  products: {
    title: "Produk", description: "Master produk, ukuran, warna, kategori, dan satuan", table: "products",
    fields: [
      { name: "sku", label: "SKU", required: true }, { name: "name", label: "Nama Produk", required: true },
      { name: "category", label: "Kategori" }, { name: "uom", label: "Satuan", required: true },
      { name: "size", label: "Ukuran" }, { name: "color", label: "Warna" },
    ],
    searchFields: ["sku", "name", "category", "size", "color"],
  },
  categories: {
    title: "Kategori Produk", description: "Kelola klasifikasi kategori produk", table: "product_categories",
    fields: [{ name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Kategori", required: true }],
    searchFields: ["code", "name"],
  },
  units: {
    title: "Satuan Pengukuran", description: "Kelola satuan barang dan bahan", table: "measurement_units",
    fields: [{ name: "code", label: "Kode Satuan", required: true }, { name: "name", label: "Nama Satuan", required: true }],
    searchFields: ["code", "name"],
  },
  sizes: {
    title: "Ukuran", description: "Kelola varian ukuran produk", table: "product_sizes",
    fields: [{ name: "code", label: "Kode Ukuran", required: true }, { name: "name", label: "Ukuran", required: true },     { name: "sort_order", label: "Urutan", type: "number", integer: true }],
    searchFields: ["code", "name"],
  },
  colors: {
    title: "Warna", description: "Kelola varian warna produk", table: "product_colors",
    fields: [{ name: "code", label: "Kode Warna", required: true }, { name: "name", label: "Nama Warna", required: true }, { name: "hex_code", label: "Kode Hex" }],
    searchFields: ["code", "name", "hex_code"],
  },
  orders: {
    title: "Pesanan Pelanggan", description: "Sales order, persetujuan, produksi, dan pengiriman", table: "sales_orders",
    fields: [
      { name: "order_number", label: "Nomor Pesanan", required: true },
      { name: "customer_id", label: "Pelanggan", type: "select", required: true, relation: relation("customers", "name") },
      status(["draft", "pending_approval", "approved", "waiting_material", "in_production", "quality_control", "completed", "ready_to_ship", "shipped", "cancelled"]),
      { name: "order_date", label: "Tanggal Pesanan", type: "date", required: true },
      { name: "deadline", label: "Deadline", type: "date" },
      { name: "notes", label: "Catatan" },
    ],
    searchFields: ["order_number", "status", "notes"],
  },
  production: {
    title: "Work Order Produksi", description: "Perencanaan, work order, tahap produksi, dan monitoring lini", table: "work_orders",
    fields: [
      { name: "work_order_number", label: "Nomor Work Order", required: true },
      { name: "sales_order_id", label: "Pesanan Pelanggan", type: "select", relation: relation("sales_orders", "order_number") },
      { name: "product_id", label: "Produk", type: "select", required: true, relation: relation("products", "name") },
      { name: "line_name", label: "Lini Produksi" },
      { name: "quantity", label: "Kuantitas", type: "number", required: true, integer: true },
      status(["planned", "in_production", "quality_control", "completed", "cancelled"], "planned"),
      { name: "planned_start", label: "Rencana Mulai", type: "datetime-local" },
      { name: "planned_end", label: "Rencana Selesai", type: "datetime-local" },
    ],
    searchFields: ["work_order_number", "line_name", "status"],
  },
  inventory: {
    title: "Bahan Baku & Inventori", description: "Data bahan baku, stok minimum, dan satuan", table: "materials",
    fields: [
      { name: "code", label: "Kode Bahan", required: true }, { name: "name", label: "Nama Bahan", required: true },
      { name: "category", label: "Kategori" }, { name: "uom", label: "Satuan", required: true },
      { name: "minimum_stock", label: "Stok Minimum", type: "number" },
    ],
    searchFields: ["code", "name", "category"],
  },
  movements: {
    title: "Kartu Stok", description: "Ledger mutasi barang yang tercatat permanen dan tervalidasi", table: "inventory_transactions",
    hasDeletedAt: false, immutable: true,
    fields: [
      { name: "material_id", label: "Bahan Baku", type: "select", required: true, relation: relation("materials", "name") },
      { name: "type", label: "Jenis Transaksi", type: "select", required: true, options: ["in", "out", "adjustment_in", "adjustment_out", "transfer_in", "transfer_out", "production_issue", "production_return"] },
      { name: "quantity", label: "Jumlah", type: "number", required: true },
      { name: "reference_type", label: "Jenis Referensi" }, { name: "reference_id", label: "ID Referensi" }, { name: "note", label: "Catatan" },
    ],
    searchFields: ["type", "reference_type", "note"],
  },
  procurement: {
    title: "Purchase Order", description: "Purchase order, penerimaan, dan evaluasi supplier", table: "purchase_orders",
    fields: [
      { name: "po_number", label: "Nomor PO", required: true },
      { name: "supplier_id", label: "Supplier", type: "select", relation: relation("suppliers", "name"), required: true },
      status(["draft", "pending_approval", "approved", "ordered", "partially_received", "received", "cancelled"]),
      { name: "order_date", label: "Tanggal", type: "date", required: true },
      { name: "expected_date", label: "Estimasi Datang", type: "date" },
      { name: "total_amount", label: "Total", type: "number" },
    ],
    searchFields: ["po_number", "status"],
  },
  quality: {
    title: "Quality Control", description: "Pemeriksaan masuk, inline QC, AQL, defect, rework, dan laporan", table: "qc_inspections",
    hasDeletedAt: false,
    fields: [
      { name: "work_order_id", label: "Work Order", type: "select", relation: relation("work_orders", "work_order_number") },
      { name: "inspection_type", label: "Jenis Pemeriksaan", required: true },
      { name: "stage", label: "Tahap" },
      { name: "quantity_checked", label: "Jumlah Dicek", type: "number", required: true, integer: true },
      { name: "quantity_passed", label: "Lulus", type: "number", integer: true },
      { name: "quantity_defect", label: "Cacat", type: "number", integer: true },
      { name: "result", label: "Hasil", type: "select", required: true, options: ["pass", "fail", "rework"] },
      { name: "notes", label: "Catatan" },
    ],
    searchFields: ["inspection_type", "stage", "result"],
  },
  customers: {
    title: "Pelanggan", description: "Data pelanggan, kontak, kontrak, dan riwayat transaksi", table: "customers",
    fields: [
      { name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Pelanggan", required: true },
      { name: "contact_name", label: "Kontak" }, { name: "email", label: "Email" }, { name: "phone", label: "Telepon" },
      status(["active", "inactive", "on_hold"], "active"), { name: "address", label: "Alamat" },
    ],
    searchFields: ["code", "name", "contact_name", "email"],
  },
  contracts: {
    title: "Kontrak Pelanggan", description: "Kelola masa berlaku, pembayaran, dan ketentuan pengiriman pelanggan", table: "customer_contracts",
    permissionModule: "customers",
    fields: [
      { name: "customer_id", label: "Pelanggan", type: "select", required: true, relation: relation("customers", "name") },
      { name: "contract_number", label: "Nomor Kontrak", required: true },
      { name: "title", label: "Judul Kontrak", required: true },
      { name: "start_date", label: "Tanggal Mulai", type: "date", required: true },
      { name: "end_date", label: "Tanggal Berakhir", type: "date" },
      status(["draft", "active", "expired", "terminated"]),
      { name: "payment_terms", label: "Ketentuan Pembayaran" },
      { name: "delivery_terms", label: "Ketentuan Pengiriman" },
    ],
    searchFields: ["contract_number", "title", "status"],
  },
  hr: {
    title: "Karyawan", description: "Data karyawan, jabatan, departemen, dan status kepegawaian", table: "employees",
    fields: [
      { name: "nik", label: "NIK", required: true }, { name: "full_name", label: "Nama Lengkap", required: true },
      { name: "gender", label: "Jenis Kelamin", type: "select", options: ["male", "female", "other"] },
      { name: "position", label: "Jabatan" }, { name: "department_id", label: "Departemen", type: "select", relation: relation("departments", "name") },
      { name: "phone", label: "Telepon" }, { name: "address", label: "Alamat" }, { name: "join_date", label: "Tanggal Masuk", type: "date" },
      { name: "employment_status", label: "Status", type: "select", defaultValue: "active", options: ["active", "probation", "contract", "resigned", "terminated"] },
    ],
    searchFields: ["nik", "full_name", "position", "employment_status"],
  },
  attendance: {
    title: "Absensi", description: "Catat kehadiran, check-in, check-out, izin, dan cuti", table: "attendances",
    fields: [
      { name: "employee_id", label: "Karyawan", type: "select", required: true, relation: relation("employees", "full_name") },
      { name: "attendance_date", label: "Tanggal", type: "date", required: true },
      { name: "check_in", label: "Check-in", type: "datetime-local" }, { name: "check_out", label: "Check-out", type: "datetime-local" },
      { name: "status", label: "Status", type: "select", required: true, defaultValue: "present", options: ["present", "late", "leave", "sick", "absent"] },
      { name: "notes", label: "Catatan" },
    ],
    searchFields: ["status", "notes"],
  },
  payroll_periods: {
    title: "Periode Penggajian", description: "Atur rentang periode dan status pemrosesan gaji", table: "payroll_periods",
    permissionModule: "payroll",
    fields: [
      { name: "period_name", label: "Nama Periode", required: true },
      { name: "start_date", label: "Tanggal Mulai", type: "date", required: true },
      { name: "end_date", label: "Tanggal Selesai", type: "date", required: true },
      status(["draft", "open", "closed"], "draft"),
    ],
    searchFields: ["period_name", "status"],
  },
  payroll: {
    title: "Penggajian", description: "Periode gaji, tunjangan, lembur, potongan, dan bonus", table: "payroll_records",
    fields: [
      { name: "employee_id", label: "Karyawan", type: "select", required: true, relation: relation("employees", "full_name") },
      { name: "payroll_period_id", label: "Periode Gaji", type: "select", required: true, relation: relation("payroll_periods", "period_name") },
      { name: "base_salary", label: "Gaji Pokok", type: "number", required: true }, { name: "allowances", label: "Tunjangan", type: "number" },
      { name: "overtime", label: "Lembur", type: "number" }, { name: "deductions", label: "Potongan", type: "number" },
      { name: "bonus", label: "Bonus", type: "number" },
      status(["draft", "pending_approval", "approved", "paid", "rejected"]),
    ],
    displayFields: [{ name: "net_salary", label: "Gaji Bersih" }],
    searchFields: ["status"],
  },
  shipping: {
    title: "Pengiriman", description: "Packing list, delivery order, ekspedisi, resi, dan konfirmasi", table: "shipments",
    fields: [
      { name: "shipment_number", label: "Nomor Pengiriman", required: true },
      { name: "sales_order_id", label: "Pesanan", type: "select", relation: relation("sales_orders", "order_number") },
      { name: "expedition_id", label: "Ekspedisi", type: "select", relation: relation("expeditions", "name") },
      { name: "tracking_number", label: "Nomor Resi" },
      status(["draft", "ready", "shipped", "delivered", "returned"]),
      { name: "shipped_at", label: "Tanggal Kirim", type: "datetime-local" }, { name: "delivered_at", label: "Tanggal Terima", type: "datetime-local" },
    ],
    searchFields: ["shipment_number", "tracking_number", "status"],
  },
  finance: {
    title: "Bagan Akun", description: "Bagan akun sebagai dasar pencatatan akuntansi", table: "chart_of_accounts",
    fields: [
      { name: "code", label: "Kode Akun", required: true }, { name: "name", label: "Nama Akun", required: true },
      { name: "account_type", label: "Jenis Akun", type: "select", required: true, options: ["asset", "liability", "equity", "revenue", "expense"] },
    ],
    searchFields: ["code", "name", "account_type"],
  },
  journals: {
    title: "Jurnal Umum", description: "Catat transaksi debit dan kredit", table: "journal_entries",
    noCreate: true, immutable: true, readOnly: true,
    fields: [
      { name: "entry_number", label: "Nomor Jurnal", required: true },
      { name: "account_id", label: "Akun", type: "select", required: true, relation: relation("chart_of_accounts", "name") },
      { name: "entry_date", label: "Tanggal", type: "date", required: true }, { name: "description", label: "Deskripsi" },
      { name: "debit", label: "Debit", type: "number" }, { name: "credit", label: "Kredit", type: "number" },
    ],
    searchFields: ["entry_number", "description"],
  },
  documents: {
    title: "Dokumen", description: "Indeks dokumen operasional tersimpan di Supabase Storage", table: "documents",
    readOnly: true,
    fields: [
      { name: "title", label: "Judul", required: true }, { name: "document_type", label: "Jenis Dokumen", required: true },
      { name: "storage_path", label: "Lokasi File di Storage", required: true }, { name: "version", label: "Versi", type: "number" },
      status(["active", "archived"], "active"),
    ],
    searchFields: ["title", "document_type", "status"],
  },
  maintenance: {
    title: "Mesin & Maintenance", description: "Data mesin, lokasi, status, dan jadwal pemeliharaan", table: "machines",
    fields: [
      { name: "code", label: "Kode Mesin", required: true }, { name: "name", label: "Nama Mesin", required: true },
      { name: "machine_type", label: "Jenis" }, { name: "location", label: "Lokasi" },
      status(["operational", "maintenance", "broken", "retired"], "operational"),
      { name: "last_maintenance_at", label: "Maintenance Terakhir", type: "datetime-local" },
    ],
    searchFields: ["code", "name", "machine_type", "location", "status"],
  },
  maintenance_history: {
    title: "Riwayat Maintenance", description: "Jadwal, pelaksanaan, teknisi, dan biaya pemeliharaan mesin", table: "maintenance_records",
    permissionModule: "maintenance",
    fields: [
      { name: "machine_id", label: "Mesin", type: "select", required: true, relation: relation("machines", "name") },
      { name: "maintenance_type", label: "Jenis Maintenance", required: true },
      { name: "description", label: "Deskripsi" },
      { name: "scheduled_at", label: "Jadwal", type: "datetime-local" },
      { name: "completed_at", label: "Selesai Pada", type: "datetime-local" },
      status(["scheduled", "in_progress", "completed", "cancelled"], "scheduled"),
      { name: "cost", label: "Biaya", type: "number" },
      { name: "technician", label: "Teknisi" },
    ],
    searchFields: ["maintenance_type", "description", "status", "technician"],
  },
  users: {
    title: "Pengguna & RBAC", description: "Daftar profil pengguna dan role akses aplikasi", table: "user_profiles",
    fields: [
      { name: "full_name", label: "Nama Lengkap", required: true },
      { name: "role", label: "Role", type: "select", required: true, options: ["super_admin", "director", "factory_manager", "production_manager", "production_supervisor", "warehouse_staff", "purchasing_staff", "qc_staff", "hr_staff", "finance_staff", "shipping_staff", "operator"] },
    ],
    searchFields: ["full_name"], immutable: true, readOnly: true,
  },
  notifications: {
    title: "Notifikasi", description: "Notifikasi operasional untuk akun Anda", table: "notifications",
    hasDeletedAt: false, companyScoped: false,
    fields: [
      { name: "title", label: "Judul", required: true }, { name: "body", label: "Pesan" },
      { name: "category", label: "Kategori", required: true },
      { name: "is_read", label: "Dibaca", type: "boolean", options: ["true", "false"] },
    ],
    searchFields: ["title", "body", "category"],
  },
  requisitions: {
    title: "Permintaan Pembelian", description: "Permintaan pembelian dan kebutuhan barang", table: "purchase_requisitions",
    fields: [
      { name: "requisition_number", label: "Nomor Permintaan", required: true },
      status(["draft", "pending_approval", "approved", "rejected", "converted"]),
      { name: "requested_date", label: "Tanggal Permintaan", type: "date", required: true },
      { name: "required_date", label: "Tanggal Dibutuhkan", type: "date" }, { name: "notes", label: "Catatan" },
    ],
    searchFields: ["requisition_number", "status", "notes"],
  },
  bom: {
    title: "Bill of Materials", description: "Komposisi kebutuhan bahan baku per produk", table: "product_boms",
    fields: [
      { name: "product_id", label: "Produk", type: "select", required: true, relation: relation("products", "name") },
      { name: "material_id", label: "Bahan Baku", type: "select", required: true, relation: relation("materials", "name") },
      { name: "quantity", label: "Jumlah per Produk", type: "number", required: true }, { name: "uom", label: "Satuan", required: true },
    ],
    searchFields: ["uom"],
  },
  approvals: {
    title: "Persetujuan", description: "Pantau dan putuskan permintaan persetujuan operasional", table: "approvals",
    noCreate: true, hasDeletedAt: false,
    fields: [
      { name: "entity_type", label: "Jenis Dokumen", required: true }, { name: "entity_id", label: "ID Dokumen", required: true },
      status(["pending", "approved", "rejected"], "pending"), { name: "notes", label: "Catatan" },
    ],
    searchFields: ["entity_type", "status", "notes"],
  },
  suppliers: {
    title: "Supplier", description: "Data pemasok, kontak, status, dan transaksi pembelian", table: "suppliers",
    fields: [
      { name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Supplier", required: true },
      { name: "contact_name", label: "Kontak" }, { name: "email", label: "Email" }, { name: "phone", label: "Telepon" },
      status(["active", "inactive", "on_hold"]), { name: "address", label: "Alamat" },
    ],
    searchFields: ["code", "name", "contact_name", "email"],
  },
  expeditions: {
    title: "Ekspedisi", description: "Data layanan ekspedisi untuk pengiriman pelanggan", table: "expeditions",
    fields: [
      { name: "code", label: "Kode", required: true }, { name: "name", label: "Nama Ekspedisi", required: true },
      { name: "phone", label: "Telepon" }, { name: "email", label: "Email" }, status(["active", "inactive"], "active"),
    ],
    searchFields: ["code", "name", "phone"],
  },
};
