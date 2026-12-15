export default function TasacionLoading() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <div className="h-20 border-b border-[#D5D0C5]" />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-12 space-y-8 animate-pulse">
        <div className="h-12 w-2/3 bg-[#ECE8DF]" />
        <div className="h-72 bg-[#ECE8DF] border border-[#D5D0C5]" />
      </main>
    </div>
  );
}
