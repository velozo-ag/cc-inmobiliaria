import ValuationLanding from "@/components/valuation/ValuationLanding";

export const metadata = {
  title: "Tasaciones y Venta de Propiedades MP 20 en Corrientes Capital",
  description:
    "Tasación profesional en 24 horas en Corrientes Capital basada en cierres reales en USD, auditoría documental y estrategia de lanzamiento.",
  alternates: {
    canonical: "/tasacion",
  },
  openGraph: {
    title: "Tasaciones y Venta de Propiedades MP 20 en Corrientes Capital",
    description:
      "Tasación profesional en 24 horas en Corrientes Capital basada en cierres reales en USD, auditoría documental y estrategia de lanzamiento.",
    url: "/tasacion",
    locale: "es_AR",
    type: "website",
  },
};

export default function SellPage() {
  return <ValuationLanding />;
}
