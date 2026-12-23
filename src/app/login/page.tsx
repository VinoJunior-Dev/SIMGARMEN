"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const supabase = createBrowserSupabase();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    router.replace("/");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef3f8] px-4">
      <div className="w-full max-w-[390px] rounded-2xl border border-slate-200 bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,.08)]">
        <div className="mb-8 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#173454] text-sm font-bold text-white">SG</div><div><div className="font-bold text-slate-900">SIMGARMEN</div><div className="mt-1 text-[10px] tracking-[0.16em] text-slate-400">GARMENT ERP</div></div></div>
        <h1 className="text-xl font-bold text-slate-900">Masuk ke sistem</h1><p className="mt-2 text-xs text-slate-500">Gunakan akun perusahaan yang telah didaftarkan.</p>
        <form onSubmit={signIn} className="mt-6 space-y-4">
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Email</span><div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3"><Mail size={15} className="text-slate-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full text-sm outline-none" placeholder="nama@perusahaan.com" /></div></label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Password</span><div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3"><LockKeyhole size={15} className="text-slate-400" /><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 w-full text-sm outline-none" placeholder="Masukkan password" /></div></label>
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          <button disabled={loading} className="h-11 w-full rounded-lg bg-[#173454] text-xs font-bold text-white disabled:opacity-60">{loading ? "Memproses..." : "Masuk"}</button>
        </form>
      </div>
    </main>
  );
}
