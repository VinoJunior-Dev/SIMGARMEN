"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, Boxes, ClipboardCheck, Factory, FileText, HandCoins, ChartNoAxesCombined,
  LayoutDashboard, Menu, PackageCheck, Search, Settings, ShoppingCart,
  Truck, Users, Wrench, X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const nav = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Departemen", href: "/master", icon: Boxes },
  { name: "Divisi", href: "/divisions", icon: Boxes },
  { name: "Gudang", href: "/warehouses", icon: Boxes },
  { name: "Produk", href: "/products", icon: PackageCheck },
  { name: "Kategori Produk", href: "/categories", icon: Boxes },
  { name: "Ukuran", href: "/sizes", icon: Boxes },
  { name: "Warna", href: "/colors", icon: Boxes },
  { name: "Satuan", href: "/units", icon: Boxes },
  { name: "Pesanan", href: "/orders", icon: ShoppingCart },
  { name: "Produksi", href: "/production", icon: Factory },
  { name: "Tahapan Produksi", href: "/production_stages", icon: Factory },
  { name: "Inventori", href: "/inventory", icon: Boxes },
  { name: "Kartu Stok", href: "/movements", icon: Boxes },
  { name: "Pengadaan", href: "/procurement", icon: PackageCheck },
  { name: "Quality Control", href: "/quality", icon: ClipboardCheck },
  { name: "Pelanggan", href: "/customers", icon: Users },
  { name: "Kontrak", href: "/contracts", icon: FileText },
  { name: "Karyawan", href: "/hr", icon: Users },
  { name: "Absensi", href: "/attendance", icon: Users },
  { name: "Periode Penggajian", href: "/payroll_periods", icon: HandCoins },
  { name: "Penggajian", href: "/payroll", icon: HandCoins },
  { name: "Supplier", href: "/suppliers", icon: PackageCheck },
  { name: "Permintaan Pembelian", href: "/requisitions", icon: ShoppingCart },
  { name: "Bill of Materials", href: "/bom", icon: Boxes },
  { name: "Pengiriman", href: "/shipping", icon: Truck },
  { name: "Keuangan", href: "/finance", icon: HandCoins },
  { name: "Jurnal Umum", href: "/journals", icon: FileText },
  { name: "Laporan", href: "/reports", icon: ChartNoAxesCombined },
  { name: "Persetujuan", href: "/approvals", icon: ClipboardCheck },
  { name: "Ekspedisi", href: "/expeditions", icon: Truck },
  { name: "Notifikasi", href: "/notifications", icon: Bell },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [identity, setIdentity] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return;
    const supabase = createBrowserSupabase();
    let active = true;
    const loadIdentity = async (user: { id: string; email?: string } | null) => {
      if (!user || !active) {
        setIdentity(null);
        return;
      }
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("full_name,role")
        .eq("id", user.id)
        .maybeSingle();
      if (active) {
        setIdentity(profile
          ? { name: profile.full_name, role: profile.role }
          : { name: user.email ?? "Pengguna", role: "Profil belum diatur" });
      }
    };
    void supabase.auth.getUser().then(({ data: { user } }) => loadIdentity(user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setIdentity(null);
      else queueMicrotask(() => void loadIdentity(session.user));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      {open && <button aria-label="Tutup menu" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col bg-[#10213d] text-white transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[72px] items-center gap-3 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#2f72b7] text-sm font-bold">SG</div>
          <div>
            <div className="text-[15px] font-bold tracking-wide">SIMGARMEN</div>
            <div className="mt-0.5 text-[10px] tracking-[0.18em] text-slate-400">GARMENT ERP</div>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup"><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          <div className="mb-2 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-500">MENU UTAMA</div>
          {nav.map((item) => {
            const active = item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link key={item.name} href={item.href} onClick={() => setOpen(false)} className={`mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition ${active ? "bg-[#2875b9] text-white shadow-sm" : "text-slate-300 hover:bg-white/7 hover:text-white"}`}>
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.name}</span>
              </Link>
            );
          })}
          <div className="mb-2 mt-5 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-500">LAINNYA</div>
          <Link href="/documents" className="mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-300 hover:bg-white/7"><FileText size={17} />Dokumen</Link>
          <Link href="/maintenance" className="mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-300 hover:bg-white/7"><Wrench size={17} />Maintenance</Link>
          <Link href="/maintenance_history" className="mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-300 hover:bg-white/7"><Wrench size={17} />Riwayat Maintenance</Link>
          <Link href="/users" className="mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-300 hover:bg-white/7"><Settings size={17} />Pengguna & RBAC</Link>
          <Link href="/users/roles" className="mb-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-slate-300 hover:bg-white/7"><Settings size={17} />Role & Permission</Link>
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dce8f5] text-xs font-bold text-[#173454]">{identity?.name.slice(0, 2).toUpperCase() ?? "SG"}</div>
            <div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold">{identity?.name ?? "Belum masuk"}</div><div className="mt-1 truncate text-[10px] text-slate-400">{identity?.role ?? "Akun SIMGARMEN"}</div></div>
            {identity ? <button type="button" onClick={() => void signOut()} title="Keluar" className="rounded p-1 text-slate-400 hover:text-red-500"><span className="text-[10px]">Keluar</span></button> : <Link href="/login" className="text-[10px] text-slate-300">Masuk</Link>}
          </div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-slate-200/80 bg-white px-4 lg:px-7">
          <button className="mr-3 rounded-lg border border-slate-200 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu"><Menu size={19} /></button>
          <div className="hidden sm:block"><div className="text-[10px] text-slate-400">ERP / <span className="text-slate-600">Dashboard</span></div><h1 className="mt-1 text-lg font-bold text-slate-900">Dashboard Operasional</h1></div>
          <div className="ml-auto flex items-center gap-2">
            <form action="/orders" className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={15} className="text-slate-400" />
              <input name="q" className="w-44 border-0 bg-transparent text-xs outline-none" placeholder="Cari pesanan..." />
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-400">⌘ K</kbd>
            </form>
            <Link href="/notifications" className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500" aria-label="Notifikasi"><Bell size={17} /></Link>
          </div>
        </header>
        <main className="p-4 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
