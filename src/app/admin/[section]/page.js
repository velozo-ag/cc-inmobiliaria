import { notFound, redirect } from "next/navigation";
import { ADMIN_SECTIONS } from "@/lib/adminRoutes";
import { adminPageSession } from "@/lib/adminPageSession";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { section } = await params;
  return {
    title: Object.hasOwn(ADMIN_SECTIONS, section) ? ADMIN_SECTIONS[section] : "Administración",
    robots: { index: false, follow: false },
  };
}

export default async function AdminSection({ params }) {
  const { section } = await params;
  if (!Object.hasOwn(ADMIN_SECTIONS, section)) notFound();
  const session = await adminPageSession();
  if (!session) redirect(`/login?seccion=${section}`);
  return <AdminDashboard key={section} activeTab={section} session={session} />;
}
