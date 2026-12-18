import { redirect } from "next/navigation";
import { adminDestination } from "@/lib/adminRoutes";
import { adminPageSession } from "@/lib/adminPageSession";
import AdminLogin from "@/components/admin/AdminLogin";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Acceso al panel",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }) {
  const { seccion, motivo } = await searchParams;
  const destination = adminDestination(seccion);
  if (await adminPageSession()) redirect(destination);
  return <AdminLogin destination={destination} expired={motivo === "sesion"} />;
}
