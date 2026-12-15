export default function CatalogLoading() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <div className="h-44 sm:h-52 bg-[#1D1E1C] border-b border-[#D5D0C5]" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-8 pb-24 space-y-10">
        <div className="h-24 bg-[#ECE8DF] border border-[#D5D0C5] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="space-y-4 animate-pulse">
              <div className="aspect-[16/10] bg-[#ECE8DF]" />
              <div className="h-4 w-2/3 bg-[#ECE8DF]" />
              <div className="h-3 w-1/2 bg-[#ECE8DF]" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
