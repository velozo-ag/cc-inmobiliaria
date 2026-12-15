export default function MapLoading() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <div className="h-20 border-b border-[#D5D0C5]" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:py-10 space-y-6">
        <div className="space-y-2 animate-pulse">
          <div className="h-3 w-36 bg-[#ECE8DF]" />
          <div className="h-9 w-80 bg-[#ECE8DF]" />
        </div>
        <div className="h-[520px] sm:h-[620px] border border-[#D5D0C5] bg-[#ECE8DF] animate-pulse" />
      </main>
    </div>
  );
}
