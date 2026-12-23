export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="min-h-screen bg-[#f4f7fb]">
      <span className="sr-only">Memuat halaman...</span>
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] bg-[#10213d] p-5 lg:block">
        <div className="mb-9 h-10 w-36 animate-pulse rounded-lg bg-white/10" />
        <div className="space-y-3">
          {Array.from({ length: 10 }, (_, index) => <div key={index} className="h-9 animate-pulse rounded-lg bg-white/10" />)}
        </div>
      </aside>
      <div className="lg:pl-[248px]">
        <header className="flex h-[72px] items-center border-b border-slate-200/80 bg-white px-7">
          <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        </header>
        <main className="space-y-5 p-4 lg:p-7">
          <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-5 h-10 animate-pulse rounded bg-slate-100" />
            <div className="space-y-3">
              {Array.from({ length: 7 }, (_, index) => <div key={index} className="h-9 animate-pulse rounded bg-slate-50" />)}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
