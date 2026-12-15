export default function PropertyLoading() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <div className="h-20 border-b border-[#D5D0C5]" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-6 sm:pt-10 pb-20 space-y-8">
        <div className="h-4 w-56 bg-[#ECE8DF] animate-pulse" />
        <div className="space-y-3 animate-pulse">
          <div className="h-10 w-3/4 bg-[#ECE8DF]" />
          <div className="h-4 w-1/3 bg-[#ECE8DF]" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 animate-pulse">
          <div className="lg:col-span-8 aspect-[16/10] bg-[#ECE8DF]" />
          <div className="lg:col-span-4 aspect-[16/10] lg:aspect-auto bg-[#ECE8DF]" />
        </div>
      </main>
    </div>
  );
}
