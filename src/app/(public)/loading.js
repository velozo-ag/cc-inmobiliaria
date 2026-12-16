export default function PublicLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando contenido"
      className="flex-1 min-h-[65dvh] bg-[#F4F1EA] flex items-center justify-center px-4"
    >
      <p className="opacity-0 animate-[pageFade_280ms_260ms_ease-out_forwards] text-xs uppercase tracking-[0.16em] text-[#5A5852]">
        Cargando contenido...
      </p>
    </div>
  );
}
