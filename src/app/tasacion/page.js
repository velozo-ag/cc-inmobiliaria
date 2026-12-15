import ValuationLanding from "@/components/valuation/ValuationLanding";

export const metadata = {
  title: "Tasaciones de Propiedades MP 20 en Corrientes Capital",
  description:
    "Tasación profesional en 24 horas en Corrientes Capital basada en valores reales de mercado, auditoría documental y estrategia de comercialización.",
  alternates: {
    canonical: "/tasacion",
  },
  openGraph: {
    title: "Tasaciones de Propiedades MP 20 en Corrientes Capital",
    description:
      "Tasación profesional en 24 horas en Corrientes Capital basada en valores reales de mercado, auditoría documental y estrategia de comercialización.",
    url: "/tasacion",
    locale: "es_AR",
    type: "website",
  },
};

export default function TasacionPage() {
  return <ValuationLanding />;
}
